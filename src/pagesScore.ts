import {asset} from './files'
import {duration} from './voyage'

type Index={bytes:number,first:number,chunk:number,parts:string[]}

// Pages need not support HTTP Range. Give the same HTMLAudioElement a
// byte-addressable view of the *original* MP3, with no audio joins or re-encoding.
export class PagesScore {
  private readonly index:Index=import.meta.env.ASTRA_SCORE
  private readonly track=new URL(asset('media/score.mp3'),location.href).href
  private readonly blocks=new Map<number,Promise<ArrayBuffer>>()
  private readonly ready:Promise<void>
  private fallback?:Promise<string>
  private streaming=false
  private target?:number
  private serial=0
  private pending=false

  constructor(private audio:HTMLAudioElement,private fail:(error:unknown)=>void){
    // Just the opening seconds on the title screen, in parallel with the scene.
    void this.block(0).catch(()=>{})
    this.ready=this.connect().catch(()=>{}) // restricted browsers use the Blob path on play
    // A network failure after play() has resolved only fires a media event.
    audio.addEventListener('error',()=>{if(audio.error)this.interrupted(audio.error)})
  }

  private async connect(){
    const sw=navigator.serviceWorker
    if(!sw)return
    const url=new URL('./score-worker.js',location.href).href
    if(sw.controller&&sw.controller.scriptURL!==url)return
    sw.addEventListener('message',event=>{
      if(event.data?.track!==this.track||event.source!==sw.controller||!event.ports[0])return
      void this.respond(event.data.range,event.ports[0])
    })
    // First visits must work immediately without a reload or an existing controller.
    const registered=sw.register(url)
    if(!sw.controller)await new Promise<void>(resolve=>{
      const finish=()=>{
        clearTimeout(timer)
        sw.removeEventListener('controllerchange',finish)
        resolve()
      }
      const timer=setTimeout(finish,4000)
      sw.addEventListener('controllerchange',finish)
      void registered.catch(finish)
    })
    else void registered.catch(()=>{})
    if(sw.controller?.scriptURL===url){
      this.streaming=true
      this.audio.src=this.track
    }
  }

  private start(i:number){return i===0?0:this.index.first+(i-1)*this.index.chunk}
  private partAt(offset:number){
    const {first,chunk}=this.index
    return offset<first?0:1+Math.floor((offset-first)/chunk)
  }

  // Overlap a chapter's texture loads with its likely block. This is just a
  // hint for the constant-bitrate master. The decoder chooses the exact range.
  prime(t:number){
    if(!this.streaming||!t||this.audio.muted)return
    const offset=Math.min(this.index.bytes-1,t/duration*this.index.bytes)
    void this.block(this.partAt(offset)).catch(()=>{})
  }

  private async download(i:number){
    const {parts,bytes}=this.index
    const url='./assets/score/'+parts[i]+'.bin'
    const size=Math.min(bytes,this.start(i+1))-this.start(i)
    for(let attempt=0;;attempt++){
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),12000)
      try{
        const response=await fetch(url,{cache:attempt?'reload':'default',signal:controller.signal})
        if(!response.ok||response.headers.get('Content-Type')?.includes('text/html'))
          throw Error('Audio unavailable: '+response.status)
        const data=await response.arrayBuffer()
        if(data.byteLength!==size)throw Error('Incomplete audio block')
        if(crypto.subtle){
          const hash=await crypto.subtle.digest('SHA-256',data)
          const id=Array.from(new Uint8Array(hash,0,8),n=>n.toString(16).padStart(2,'0')).join('')
          if(id!==parts[i])throw Error('Damaged audio block')
        }
        return data
      }catch(error){
        if(attempt)throw error
        await new Promise(resolve=>setTimeout(resolve,200))
      }
      finally{clearTimeout(timer)}
    }
  }

  private block(i:number){
    const pending=this.blocks.get(i)??this.download(i).catch(error=>{
      if(this.blocks.get(i)===pending)this.blocks.delete(i)
      throw error
    })
    // Shared probes and overlapping range requests reuse the same download.
    this.blocks.delete(i)
    this.blocks.set(i,pending)
    if(this.blocks.size>10)this.blocks.delete(this.blocks.keys().next().value!)
    return pending
  }

  private async respond(range:string|null,port:MessagePort){
    const {bytes:total}=this.index
    const request=this.serial
    try{
      if(!range){
        const data=await (await this.whole()).arrayBuffer()
        port.postMessage({data,offset:0,total},[data])
        return
      }
      const match=/^bytes=(\d*)-(\d*)$/i.exec(range)
      const offset=match?.[1]?Number(match[1]):Math.max(0,total-Number(match?.[2]))
      const end=match?.[1]&&match[2]?Math.min(total,Number(match[2])+1):total
      if(!match||!(offset<end)){port.postMessage({total});return}
      const i=this.partAt(offset)
      const base=this.start(i)
      // A 206 may supply a subset of the requested range (RFC 9110 §15.3.7).
      // Cap open-ended reads at one block. The decoder requests the next byte.
      if(offset===base&&i>0)await this.pace(offset)
      const data=(await this.block(i)).slice(offset-base,end-base)
      port.postMessage({data,offset,total},[data])
    }catch(error){
      // A decoder can retry a broken range indefinitely without firing error.
      // Detach it before answering. Never abort a newer seek on a stale failure.
      if(request===this.serial&&this.audio.src===this.track){
        if(this.target!==undefined)this.fail(error)
        this.audio.removeAttribute('src')
        this.audio.load()
      }
      port.postMessage(null)
    }
    finally{port.close()}
  }

  // Some decoders read to EOF even while paused. Pace only speculative reads.
  // Time estimates affect prefetch, never which bytes play or where seeks land.
  private async pace(offset:number){
    const a=this.audio
    const position=a.seeking&&this.target!==undefined?this.target:a.currentTime
    const ahead=offset/this.index.bytes*a.duration-position
    if(!(ahead>Math.max(45,15*a.playbackRate))||a.readyState<3&&!a.seeking)return
    await new Promise<void>(resolve=>{
      const events=['seeking','ratechange','waiting','emptied']
      const resume=()=>{
        clearTimeout(timer)
        for(const event of events)a.removeEventListener(event,resume)
        resolve()
      }
      const reserve=Math.max(32,10*a.playbackRate)
      const timer=setTimeout(resume,Math.min(16000,1000*(ahead-reserve)/a.playbackRate))
      for(const event of events)a.addEventListener(event,resume)
    })
  }

  private async whole(){
    const parts:ArrayBuffer[]=[]
    for(let i=0;i<this.index.parts.length;i+=4){
      const group=this.index.parts.slice(i,i+4)
      parts.push(...await Promise.all(group.map((_,k)=>this.block(i+k))))
    }
    return new Blob(parts,{type:'audio/mpeg'})
  }

  get buffering(){
    const a=this.audio
    return !a.muted&&!a.ended&&(this.pending||a.seeking||a.readyState<3)
  }

  cancel(){++this.serial;this.pending=false;this.target=undefined}

  private interrupted(error:unknown){
    const a=this.audio
    if(this.target===undefined)return
    if(this.streaming&&a.error&&!a.readyState){
      // Some embedded browsers register workers but bypass them for media.
      this.streaming=false
      void this.play(this.target)
    }else this.fail(error)
  }

  async play(t:number){
    const id=++this.serial,a=this.audio
    this.target=t
    this.pending=true
    try{
      if(!a.src)await this.ready
      if(id!==this.serial)return
      if(!this.streaming&&(!a.src||a.src===this.track||a.error)){
        this.fallback??=this.whole().then(blob=>URL.createObjectURL(blob)).catch(error=>{
          this.fallback=undefined
          throw error
        })
        const url=await this.fallback
        if(id!==this.serial)return
        a.defaultPlaybackRate=a.playbackRate
        a.src=url
      }else if(!a.src||a.error){
        a.defaultPlaybackRate=a.playbackRate
        a.src=this.track
      }
      a.currentTime=t
      await a.play()
      if(id===this.serial)this.pending=false
    }catch(error){
      if(id===this.serial)this.interrupted(error)
    }
  }
}
