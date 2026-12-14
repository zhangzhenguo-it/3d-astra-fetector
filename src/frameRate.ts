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
