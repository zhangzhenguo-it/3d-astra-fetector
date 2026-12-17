// Installed in Chrome by Playwright. Both exporters expose the same shutter
// samples and paint the telemetry only once, on the exact frame boundary.
export function prepareExposure({width,height,fps,samples}){
  const {stage}=window,{cinema}=stage
  cinema.quality=2
  cinema.resize()
  const canvas=cinema.renderer.domElement
  if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected framebuffer size')
  const image=new OffscreenCanvas(width,height)
  const ctx=image.getContext('2d',{alpha:false,willReadFrequently:false})
  if(!ctx)throw Error('2D compositing unavailable')
  let next=-Infinity,previous=-Infinity
  window.astraExpose=async t=>{
    if(t>=next||t<previous||t-previous>1.5/fps){
      stage.journey.prune(t)
      await stage.journey.prepare(t,2.5)
      next=t+2
    }
    previous=t
    if(!stage.journey.ready(t))throw Error('Scene not ready at '+t)
    for(let j=0;j<samples;j++){
      stage.fly(t+(j+.5)/samples*(.5/fps))
      ctx.globalAlpha=1/(j+1)
      ctx.drawImage(canvas,0,0)
    }
    ctx.globalAlpha=1
    window.astraFilm.paint(ctx,width,height,t)
    return image
  }
}
