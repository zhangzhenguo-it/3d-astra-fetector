// Hold the camera, spacecraft, sunlight, exposure and grain fixed. Measure
// the actual rendered angular motion of clouds in elliptical annuli. No
// screenshots or movie files are written by this test.
import assert from 'node:assert/strict'
import {redSpot} from '../src/jovianWind.ts'
import {registration,flattening} from '../src/jovianPass.ts'
import {screenTime} from '../src/voyage.ts'

export async function testJupiter(page){
  const result=await page.evaluate(async({spot,reg,flat,s})=>{
    await astra.frame(s)
    const c=stage.cinema,j=stage.journey.cache.get('jupiter')
    stage.craft.root.visible=false
    stage.journey.cache.get('io').group.visible=false
    j.u.shadowR.value=0
    const gl=c.renderer.getContext(),{x:w,y:h}=c.resolution
    const frame=t=>{
      j.weather.evolve(c.renderer,t)
      c.draw(s)
      const bytes=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback')
      return bytes
    }
    const point=j.mesh.position.clone()
    const rad=Math.PI/180
    function pixel(a,r,angle){
      const l=rad*(spot.lon+spot.a*Math.cos(angle)*r-360*reg)
      const b=Math.atan(Math.tan(rad*(spot.lat+spot.b*Math.sin(angle)*r))/flat)
      point.set(-Math.cos(l)*Math.cos(b),Math.sin(b),Math.sin(l)*Math.cos(b))
      point.applyMatrix4(j.mesh.matrixWorld).project(c.camera)
      const x=Math.round(w*(1+point.x)*.5),y=Math.round(h*(1+point.y)*.5)
      const i=4*(y*w+x)
      return (a[i]+2*a[i+1]+a[i+2])*.25
    }
    // Compare angular shifts by normalised cross-correlation, independent
    // of the large DC difference between the red interior and white rim.
    const base=frame(239.8),next=frame(240.8)
    const compare=(r0,r1)=>{
      let best=-2,angle=0,still=0,contrast=0,change=0
      for(let step=-12;step<=42;step++){
        let a=0,b=0,aa=0,bb=0,ab=0,n=0,v=0
        for(let r=r0;r<=r1;r+=.013){
          for(let k=0;k<432;k++){
            let t=k*Math.PI/216
            const i=pixel(base,r,t),j=pixel(next,r,t+step*.01)
            if(!Number.isFinite(i+j))continue
            a+=i;b+=j;aa+=i*i;bb+=j*j;ab+=i*j;v+=Math.abs(i-j);n++
          }
        }
        const corr=(n*ab-a*b)/Math.sqrt((n*aa-a*a)*(n*bb-b*b))
        if(step===0){still=corr;contrast=Math.sqrt(aa/n-(a/n)**2);change=v/n}
        if(corr>best){best=corr;angle=step*.01}
      }
      return [r0,...[angle*180/Math.PI,still,best,contrast,change].map(n=>+n.toFixed(3))]
    }
    const annuli=[[.12,.3],[.34,.53],[.61,.77],[.78,.96],[.97,1.12],[1.17,1.37]].map(v=>compare(...v))
    frame(244.87)
    const again=frame(239.8)
    let max=0
    for(let i=0;i<base.length;i++)max=Math.max(max,Math.abs(base[i]-again[i]))
    await astra.frame(s)
    return {annuli,max}
   },{s:screenTime(240.8),spot:redSpot,reg:registration,flat:flattening})
  const {annuli,max}=result
  const core=annuli[0][1],collar=annuli[3][1]
  assert.ok(max<=2,'Jupiter changed after seeking back to the same time')
  assert.ok(core>1&&collar>9&&collar<17&&collar>core*1.6,JSON.stringify(annuli))
  for(const [,angle,stationary,corr,contrast,change] of annuli.slice(0,4)){
    assert.ok(angle>0&&corr>.49&&corr>stationary+.042&&contrast>6&&change>5,JSON.stringify(annuli))
  }
  console.log('Locked-camera Jupiter, 1 film second. Core',core,'degrees, collar',collar,'degrees, replay error',max)
}
