import {asset} from './files'
import {PagesScore} from './pagesScore'
import {duration} from './voyage'

// A single, short two-tone return. G and D echo the launch countdown.
// Synthesize once at the output sample rate so speed changes leave it intact.
function observationTone(ctx:AudioContext){
  const rate=ctx.sampleRate
  const buffer=ctx.createBuffer(2,Math.round(rate*.30),rate)
  const strike=(t:number,hz:number,decay:number)=>{
    if(t<=0)return 0
    const envelope=(1-Math.exp(-t/.0028))*Math.exp(-t/decay)
    const phase=Math.PI*2*(hz*t+.075*(1-Math.exp(-t/.006)))
    return envelope*(Math.sin(phase)+.19*Math.exp(-t/.017)*Math.sin(phase*2.013))
  }
  for(let c=0;c<2;c++){
    const samples=buffer.getChannelData(c)
    for(let i=0;i<samples.length;i++){
      const t=i/rate
      const ping=.064*strike(t,783.99,.03)+.074*strike(t-.067,1174.66,.049)
      const echo=.011*strike(t-(c ? .105 : .119),1174.66,.059)
      const fade=Math.min(1,(samples.length-1-i)/(.028*rate))
      samples[i]=((c?1:.91)*ping+echo)*fade*fade
    }
  }
  return buffer
}

export class Soundtrack {
  readonly audio=new Audio()
  private wantsPlay=false
  private touched=false
  private retried=false
  private offset=0
  private readonly cue=navigator.vendor.startsWith('Apple')?window.__astraScoreCue:undefined
  private nextCue=this.cue
  private readonly pages?:PagesScore
  private signal?:{ctx:AudioContext,buffer:AudioBuffer}
  private ringing?:{source:AudioBufferSourceNode,level:GainNode}
  constructor(onError:(error:unknown)=>void){
    this.audio.preload='none'
    this.audio.volume=.72
    this.audio.preservesPitch=true
    if(import.meta.env.MODE==='cloudflare')this.pages=new PagesScore(this.audio,onError)
    else this.audio.addEventListener('ended',()=>{
      // Under memory pressure WebKit can mark the current position of
      // the embedded track as its end. Retry only once per play gesture.
      if(this.wantsPlay&&!this.retried&&this.audio.ended&&this.shortTrack()){
        this.retried=true
        this.startTrack(this.currentTime,this.audio.playbackRate)
      }
    })
    this.audio.addEventListener('volumechange',()=>{
      if(this.audio.muted||!this.audio.volume)this.stopSignal()
      else if(this.ringing){
        const {level}=this.ringing
        level.gain.setTargetAtTime(this.audio.volume,level.context.currentTime,.005)
      }
    })
  }
  // Keep the player on its absolute clock even when the decoder reads
  // only the later part of the embedded score. Allow MP3 preroll on seeks.
  get currentTime(){return this.offset+this.audio.currentTime}
  get requested(){return this.wantsPlay}
  get silent(){return this.audio.muted||this.audio.volume===0}
  private selectTrack(t:number){
    let next=this.cue,cue
    while(next&&t>=next.start+1){cue=next;next=next.next}
    const offset=cue?.start??0
    if(this.touched&&this.offset===offset)return
    const url=asset('media/earthlight.mp3'),head=url.indexOf(',')+1
    // The full score exceeds WebKit's data URL limit. Give its
    // decoder overlapping windows on the same MP3; in offline mode
    // WebKit can refuse even a local blob URL. 1 MiB of base64 adds
    // 39 seconds of overlap for preroll and unusually slow frames.
    this.audio.src=this.cue?url.slice(0,head)+url.slice(head+(cue?.base64??0),
      next?head+next.base64+1048576:undefined):url
    this.nextCue=next
    this.offset=offset
    this.audio.load()
  }
  unlock(destination?:number){
    if(destination!==undefined)this.pages?.prime(destination)
    if(!this.touched){
      if(!this.pages)this.selectTrack(destination??0)
      else if(this.audio.src)this.audio.load()
      this.touched=true
      // Unlock both audio paths within the user's first play gesture.
      try{
        const ctx=new AudioContext({latencyHint:'interactive'})
        this.signal={ctx,buffer:observationTone(ctx)}
      }catch{
        // Keep the score playable even in browsers that deny Web Audio.
      }
    }
    const ctx=this.signal?.ctx
    if(ctx&&ctx.state!=='running')void ctx.resume().catch(()=>{})
  }
  announce(){
    if(!this.signal||!this.wantsPlay||this.audio.muted||!this.audio.volume||document.hidden)return
    const {ctx,buffer}=this.signal
    if(ctx.state!=='running')return
    this.stopSignal()
    const source=ctx.createBufferSource(),level=ctx.createGain()
    source.buffer=buffer
    level.gain.value=this.audio.volume
    source.connect(level).connect(ctx.destination)
    source.onended=()=>{
      source.disconnect()
      level.disconnect()
      if(this.ringing?.source===source)this.ringing=undefined
    }
    this.ringing={source,level}
    source.start()
  }
  stopSignal(){
    if(!this.ringing)return
    const {source,level}=this.ringing,now=level.context.currentTime
    this.ringing=undefined
    // A short release prevents clicks on pause, mute, seek or hide.
    level.gain.cancelScheduledValues(now)
    level.gain.setValueAtTime(level.gain.value,now)
    level.gain.linearRampToValueAtTime(0,now+.006)
    source.stop(now+.008)
  }
  play(t:number,rate:number){
    this.unlock()
    this.wantsPlay=true
    if(this.pages){
      this.audio.playbackRate=rate
      if(!this.audio.muted)void this.pages.play(t)
      return
    }
    this.retried=false
    this.startTrack(t,rate)
  }
  private shortTrack(){
    return this.audio.duration>0&&this.offset+this.audio.duration<(this.nextCue?.start??duration)-1
  }
  private startTrack(t:number,rate:number){
    this.selectTrack(t)
    // Reload before setting currentTime. Seeking on a truncated timeline
    // would clamp to its false end and play() would restart at zero.
    if(this.shortTrack())this.audio.load()
    this.audio.currentTime=t-this.offset
    this.audio.playbackRate=rate
    if(!this.audio.muted)this.audio.play().catch(()=>{})
  }
  pause(){this.wantsPlay=false;this.pages?.cancel();this.stopSignal();this.audio.pause()}
  get buffering(){
    const a=this.audio
    return this.wantsPlay&&(this.pages?this.pages.buffering:
      !a.paused&&!a.muted&&!a.error&&(a.seeking||a.readyState<3))
  }
  // WebKit's overlapping MP3 windows need the same handoff even when the
  // browser has suspended animation frames in a hidden tab.
  private changeWindow(t:number){
    if(!this.nextCue||this.currentTime<this.nextCue.start+1)return
    const now=Math.max(t,this.currentTime)
    this.startTrack(now,this.audio.playbackRate)
    return now
  }
  backgroundTime(t:number){
    const a=this.audio
    if(!this.wantsPlay||this.buffering||a.error||a.seeking)return t
    if(a.ended&&!this.nextCue&&this.currentTime>duration-1)return duration
    return this.changeWindow(t)??Math.max(t,this.currentTime)
  }
  // The media clock keeps running when a costly frame blocks the camera.
  // Recover on the picture side only. Seeking the score here would repeat
  // or cut words in the greetings. Never move the scene backwards either.
  step(t:number,dt:number,rate:number){
    const a=this.audio
    const delta=dt*rate
    if(!this.wantsPlay||a.paused||a.muted||a.readyState<3||a.seeking)return delta
    const handoff=this.changeWindow(t)
    if(handoff!==undefined)return handoff-t
    const ahead=this.currentTime-t
    const drift=ahead-delta
    if(Math.abs(drift)>.12*rate)return Math.max(0,ahead)
    // Ease out small timing differences without tracking decoder jitter.
    return delta+Math.max(-.065*delta,Math.min(.065*delta,drift*dt*2.3))
  }
}
