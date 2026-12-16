import assert from 'node:assert/strict'
import {arcturus,giantRadius} from '../src/arcturus.ts'
import {giantViews,giantFraming} from '../src/arcturusView.ts'
import {AU,betelgeuseLegLY,betelgeuseLY,betelgeusePosition,cygnusLegLY,lightYear} from '../src/astrometry.ts'
import {betelgeuse,burstPeak,minimumLight,redActivity,redDiameter,redFlux,redRadius} from '../src/betelgeuse.ts'
import {redViews,redAxes,redFraming,redWide} from '../src/betelgeuseView.ts'
import {stellarLegs,stellarTimeAtRange,stellarTransit,stops} from '../src/centauri.ts'
import {halfH,rad,screen,V} from '../src/math.ts'
import {testSurveyLayout} from './test-survey-layout.mjs'
import {stellarCharts} from '../src/stellarChart.ts'

const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const sizes=[[320,568],[390,844],[360,900],[568,320],[844,390],[768,1024],[1024,600],
  [800,800],[1366,768],[1920,1080],[2560,1318],[3840,1080]]
export const testRedLayout=page=>testSurveyLayout(page,'betelgeuse',sizes)
export function testRedGeometry(){
  close(betelgeusePosition.length(),betelgeuseLY)
  close(betelgeuseLegLY,718.93549,.00001)
  close(cygnusLegLY,6889.06106,.00001)
  close(redRadius/AU,4.5725,.0001)
  close(betelgeuse.radius/arcturus.radius,redRadius/giantRadius)
  close(betelgeuse.luminosity*3.828e26,4*Math.PI*(redRadius*1e3)**2*5.670374419e-8*3650**4,1e17)
  const i=stellarLegs.findIndex(l=>l.to==='betelgeuse')
  const leg=stellarLegs[i]
  assert.equal(leg.from,'arcturus')
  close(leg.length/lightYear,betelgeuseLegLY)
  close(stellarCharts[i].bar/lightYear,100)
  const entry=stellarTimeAtRange('betelgeuse',50*AU)
  const start=stops.betelgeuseFlight,a=stops.betelgeuse
  close(a-stops.toBetelgeuse,73)
  close(stops.toCygnus-a,240)
  assert.ok(entry>a-8&&entry<a-7)
  close(stellarTransit(entry).toKm/AU,50,1e-8)
  assert.equal(redActivity(burstPeak).hot,1)
  assert.equal(redActivity(minimumLight).eclipse,1)
  assert.equal(redActivity(230).eclipse,0)
  for(const [w,h] of sizes){
    const ar=w/h,axes=redAxes(ar)
    const view=sec=>redViews(sec,ar,axes,h)
    const old=giantViews(start,ar,axes.previous,h)
    let prev=view(start),speed=0
    close(prev.sky.distanceTo(old.sky),0)
    close(prev.q.angleTo(old.q),0)
    close(prev.old.x,old.star.x)
    close(prev.old.y,old.star.y)
    const ship=giantFraming(start,ar,h),next=redFraming(start,ar,h)
    for(const key in ship)close(ship[key],next[key])
    const sight=view(a+minimumLight)
    const direction=sight.observer.clone().normalize().applyQuaternion(axes.frame)
    close(direction.angleTo(axes.target.clone().negate()),0)
    close(view(entry).r*redRadius/AU,50,1e-8)
    close(view(a).star.d/view(a).zoom,redDiameter)
    let held=0
    for(let i=1;i<=(stops.cygnusFlight-start)*60;i++){
      const sec=start+i/60,v=view(sec),{t,r,star,zoom,observer,q}=v
      const {x,y,z}=redFraming(sec,ar,h)
      const turn=q.angleTo(prev.q)/rad*60
      assert.ok(turn<22&&(!speed||Math.abs(speed-turn)<.57),'Pan at '+sec+' on '+w+'×'+h+' '+speed+' to '+turn)
      assert.ok(Math.abs(x)<.42&&Math.abs(y)<.42)
      assert.ok(r>1.10+.044*redActivity(t).hot,'Camera entered rising gas at '+sec)
      assert.ok(Math.abs(Math.log(r/prev.r))<.027,'Range jump at '+sec)
      close(observer.length()/r,1)
      if(sec<=a){
        const {toKm}=stellarTransit(sec)
        close(r*redRadius/toKm,1)
        close(v.sky.distanceTo(axes.target)*lightYear/toKm,1,1e-8)
        assert.ok(r<prev.r)
        const flux=redFlux(star.d/zoom),last=redFlux(prev.star.d/prev.zoom)
        assert.ok(flux.flux>=last.flux&&Math.abs(flux.glare-last.glare)<.015,'Stellar flare at '+sec)
        if(t>=-99&&t< -52){
          assert.ok(redWide(sec)>.9999&&z>=1270&&turn<.64&&star.d<.00001,'Distant hold at '+t)
          held++
        }
        if(sec>=entry){
          assert.ok(star.visible&&Math.abs(star.x)+star.d/(2*ar)<.49)
          assert.ok(screen(x,y,z,ar).angleTo(v.sight)>Math.asin(6.05/z)+Math.atan(halfH*star.d),'Probe over star at '+t)
        }
      }
      if(t>96&&t<126){
        const foot=V(0,0,1).sub(observer).applyQuaternion(v.camera.clone().invert())
        const sx=-foot.x*zoom/(2*halfH*foot.z*ar),sy=-foot.y*zoom/(2*halfH*foot.z)
        assert.ok(Math.abs(sx)<.32&&Math.abs(sy)<.32,'Eruption out of view at '+t)
      }
      speed=turn
      prev=v
    }
    close(held/60,18.5)
    const route=stellarTransit(stops.cygnusFlight)
    close(prev.sky.distanceTo(axes.target.clone().addScaledVector(axes.outbound,cygnusLegLY)),route.toKm/lightYear)
  }
  console.log('Betelgeuse. Two turns, 18.5 s hold, eruption framing and line of sight at minimum light across',sizes.length,'viewports.')
}

// Sample the live HDR pipeline in place. The burst must have both bulk
// emission and finer moving strands, while the cloud must *remove* light
// preferentially from the southern face. No captures are stored.
export async function testRed(page){
  const report=await page.evaluate(async ({start,a,peak,minimum,next})=>{
    const {journey,cinema}=stage,gl=cinema.renderer.getContext()
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const read=age=>{
      cinema.draw(a+age)
      const data=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.getError()||gl.isContextLost())throw Error('Failed Betelgeuse draw')
      return data
    }
    const change=(a,b)=>{
      let sum=0,peak=0,count=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        if(d>4)count++
        sum+=d
        peak=Math.max(peak,d)
      }
      return {mean:sum/(w*h),count,peak}
    }
    // The two scene handovers happen during the turns. A continuous
    // trajectory alone does not catch a flash on the bus or in the dust.
    const lighting=async t=>{
      await astra.frame(t)
      const direction=stage.sun.position.clone().sub(stage.craft.root.position).normalize()
      return [...direction.toArray(),stage.sun.intensity,cinema.exposure,
        journey.dust.u.level.value,cinema.flares.reduce((sum,f)=>sum+f.z,0)]
    }
    for(const t of [start,next]){
      const before=await lighting(t-.0001),after=await lighting(t)
      if(!before.every((x,i)=>Math.abs(x-after[i])<.001))throw Error('Lighting pop at '+t)
    }
    for(const t of [start+22,next+25]){
      await astra.frame(t)
      if(!(journey.dust.u.level.value>0))throw Error('Missing parallax at '+t)
    }
    const layers=[]
    for(const [t,name] of [[16,'face'],[29,'emission'],[62,'stream'],[peak,'burst'],[peak+13,'ejecta']]){
      await astra.frame(a+t)
      const main=journey.betelgeuse
      if(!main.root.visible||journey.arcturus?.root.visible||journey.cygnus?.root.visible)throw Error('Stellar overlap')
      const full=read(t)
      main[name].visible=false
      layers.push([name,change(full,read(t))])
      main[name].visible=true
    }
    await astra.frame(a+peak)
    const crest=read(peak)
    await astra.frame(a+peak+.67)
    const motion=change(crest,read(peak+.67))
    await astra.frame(a+minimum)
    const clouded=read(minimum)
    const scene=journey.betelgeuse
    // Locate the optical centre in exactly the renderer's camera basis.
    const u=scene.u,eye=u.eye.value.clone().applyMatrix3(u.sensor.value.clone().transpose())
    const cx=(1-eye.x/eye.z/u.gate.value.x)*w*.5,cy=(1-eye.y/eye.z/u.gate.value.y)*h*.5
    const radius=h*.5/(Math.sqrt(eye.lengthSq()-1)*u.gate.value.y)
    scene.ejecta.visible=false
    const bare=read(minimum)
    function darkening(sign){
      let total=0,behind=0
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const off=y-cy
        if(off*sign<radius*.16||(x-cx)**2+off*off>(radius*.86)**2)continue
        const idx=4*(x+y*w)
        total+=clouded[idx]+clouded[idx+1]
        behind+=bare[idx]+bare[idx+1]
      }
      return total/behind
    }
    await astra.frame(next+1)
    if(scene.root.visible||!journey.cygnus.root.visible)throw Error('Failed to leave Betelgeuse')
    await astra.frame(a+peak)
    const replay=change(crest,read(peak))
    return {layers,motion,replay,south:darkening(-1),north:darkening(1)}
  },{start:stops.betelgeuseFlight,a:stops.betelgeuse,peak:burstPeak,minimum:minimumLight,next:stops.cygnusFlight})
  for(const [name,d] of report.layers)assert.ok(d.peak>12&&d.count>80,'Missing '+name+' '+JSON.stringify(d))
  assert.ok(report.motion.mean>1&&report.replay.mean<.25,JSON.stringify(report))
  assert.ok(report.south<.65&&report.north>.8&&report.north-report.south>.23,JSON.stringify(report))
  console.log('Betelgeuse. Convective relief, wind, eruption, selective southern extinction and replay verified.')
}
