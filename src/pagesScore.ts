import {asset} from './files'
import {duration} from './voyage'

type Index={bytes:number,first:number,chunk:number,parts:string[]}

// Pages need not support HTTP Range. Give the same HTMLAudioElement a
// byte-addressable view of the *original* MP3, with no audio joins or re-encoding.
export class PagesScore {
  private readonly index:Index=import.meta.env.ASTRA_SCORE
  private readonly track=new URL(asset('media/earthlight.mp3'),location.href).href
  private readonly blocks=new Map<number,Promise<ArrayBuffer>>()
  private filling?:Promise<void>
  private readonly ready:Promise<void>
  private fallback?:Promise<string>
  private streaming=false
  private target?:number
  private serial=0
  private pending=false

  constructor(private audio:HTMLAudioElement,private fail:(error:unknown)=>void){
    // The page owns the download. Neither a play gesture nor a decoder's
    // decision to suspend buffering should affect progress.
    const preload=()=>void this.fill().catch(()=>{
      // A short outage need not fire an online event. Make one repair pass
      // for missing blocks, without repeatedly polling a broken origin.
      window.setTimeout(()=>void this.fill().catch(()=>{}),3000)
    })
    preload()
    window.addEventListener('online',preload)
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

  private async download(i:number,background:boolean){
    const {parts,bytes}=this.index
    const url='./assets/score/'+parts[i]+'.bin'
    const size=Math.min(bytes,this.start(i+1))-this.start(i)
    for(let attempt=0;;attempt++){
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),20000)
      try{
        const response=await fetch(url,{cache:attempt?'reload':'default',signal:controller.signal,
          priority:background?'low':'high'})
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

  private block(i:number,background=false){
    const existing=this.blocks.get(i)
    if(existing)return existing
    // Retain the original compressed bytes for this tab, even if the HTTP
    // cache is unavailable. Prefetch, seeks and replay share in-flight work.
    const pending=this.download(i,background).catch(error=>{
      if(this.blocks.get(i)===pending)this.blocks.delete(i)
      throw error
    })
    this.blocks.set(i,pending)
    return pending
  }

  private fill(){
    return this.filling??=this.downloadAll().catch(error=>{
      this.filling=undefined
      throw error
    })
  }

  private async downloadAll(){
    const {parts,bytes,first}=this.index
    // Keep the opening playable on slow links before sharing bandwidth.
    const started=performance.now()
    let next=0
    while(next<Math.min(2,parts.length))await this.block(next++)
    const pull=async()=>{
      while(next<parts.length)await this.block(next++,true)
    }
    // If the opening took longer to transfer than the first block plays,
    // keep the whole link on the next block. Never sleep between requests.
    if(performance.now()-started>1000*duration*first/bytes)return pull()
    const results=await Promise.allSettled([pull(),pull(),pull()])
    for(const result of results)if(result.status==='rejected')throw result.reason
  }

  private async respond(range:string|null,port:MessagePort){
    const {bytes:total}=this.index
    const request=this.serial
    try{
      if(!range){
        const parts=await this.whole()
        const data=new ArrayBuffer(total),bytes=new Uint8Array(data)
        parts.forEach((part,i)=>bytes.set(new Uint8Array(part),this.start(i)))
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
      // Transfer a copy of just this range. Reading a Blob for every seek
      // starts a blob: load in WebKit that can fail during a page reload.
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

  private async whole(){
    await this.fill()
    return Promise.all(this.index.parts.map((_,i)=>this.block(i)))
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
      // A scrub or automatic crossing can bypass the chapter button.
      // Fetch the destination in parallel with any earlier block the
      // decoder requests for preroll. In-flight blocks are shared.
      this.prime(t)
      if(!this.streaming&&(!a.src||a.src===this.track||a.error)){
        this.fallback??=this.whole().then(parts=>{
          const url=URL.createObjectURL(new Blob(parts,{type:'audio/mpeg'}))
          // The fallback decoder reuses this single URL for all later
          // seeks. Release the input buffers once the Blob owns a copy.
          this.blocks.clear()
          return url
        }).catch(error=>{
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
