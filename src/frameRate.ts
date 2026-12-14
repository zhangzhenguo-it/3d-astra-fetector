// Count intervals between rendered frames, using the unscaled animation
// timestamp. A pause or seek breaks the sample even if the clock keeps ticking.
export function frameRateDisplay(value:HTMLElement){
  let start:number|undefined,frames=0
  return (now?:number)=>{
    if(now===undefined||start===undefined){
      if(start!==undefined)value.textContent='—'
      start=now
      frames=0
      return
    }
    frames++
    const elapsed=now-start
    if(elapsed<500)return
    const fps=String(Math.round(frames*1000/elapsed))
    if(value.textContent!==fps)value.textContent=fps
    start=now
    frames=0
  }
}

// The presentation clock is capped by the display. A healthy 60 Hz
// screen never produces a sustained run of sub-14 ms frames.
export class AdaptiveResolution {
  scale=1
  private frames:number[]=[]
  private warmUntil=0
  private raisedAt=-Infinity
  private previous=1
  private retryAfter=0
  private hold=0
  resized(now:number){
    this.frames.length=0
    this.warmUntil=now+1700
  }
  sample(now:number,delta:number,effective:number){
    if(now<this.warmUntil||delta<=0||delta>.18)return false
    this.frames.push(delta)
    if(this.frames.length<65)return false
    this.frames.sort((a,b)=>a-b)
    const median=this.frames[32],p90=this.frames[58]
    this.frames.length=0
    if(median>.025&&effective>.69&&this.scale>.49){
      if(now-this.raisedAt<5500){
        // If an increase was too ambitious, return to the last stable
        // size and space out further probes instead of pulsing forever.
        this.scale=this.previous
        this.hold=Math.min(30000,Math.max(7000,2*this.hold))
        this.retryAfter=now+this.hold
      }else{
        this.scale=Math.max(.49,this.scale*.85)
        this.hold=this.retryAfter=0
      }
      this.raisedAt=-Infinity
    }else if(this.scale<1&&now>=this.retryAfter&&median<.0179&&p90<.0205){
      if(now-this.raisedAt>5500&&this.raisedAt!==-Infinity)this.hold=0
      this.previous=this.scale
      this.raisedAt=now
      this.scale=Math.min(1,this.scale+.08)
    }else return false
    this.resized(now)
    return true
  }
}
