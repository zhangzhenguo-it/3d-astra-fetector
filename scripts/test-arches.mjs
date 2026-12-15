// The transfer, the young cluster and the much smaller F2 orbit share
// one playback clock. Keep validation local to the WR 104 handover onward.
import assert from 'node:assert/strict'
import {HalfFloatType} from 'three'
import {archesClassicStart,skipInvitation,skipCrossing} from '../src/approach.ts'
import {archesCentreLY,archesFrontLY,archesLegLY,archesLY,archesPosition,wrPosition,AU,lightYear} from '../src/astrometry.ts'
import {f2A,f2B,f2At,f2E,f2Light,f2Period,f2Semi,orbitStart,orbitDuration,radiusA,radiusB} from '../src/arches.ts'
import {sightlines,f2Centre} from '../src/archesCatalogue.ts'
import {archesAxes,archesViews,archesFraming,archesWide} from '../src/archesView.ts'
import {flightEnd,stellarTransit,stellarLegs,stops} from '../src/centauri.ts'
import {halfH,rad} from '../src/math.ts'
import {chapters,titleTracks,chapterAt} from '../src/mission.ts'
import {observationAt} from '../src/observations.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {wrFraming,wrViews} from '../src/wr104View.ts'
import {testSurveyLayout} from './test-survey-layout.mjs'

const near=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' vs '+b)
const sizes=[[320,568],[390,844],[430,932],[568,320],[844,390],[768,1024],[1024,768],[1280,720],[1920,1080],[2560,1080],[2560,1318]]
const arrival=stops.arches,begin=stops.toArches
export const testArchesLayout=page=>testSurveyLayout(page,'arches',sizes)

export function testArchesGeometry(){
  near(archesLY,25000)
  near(archesPosition.angleTo(wrPosition)/rad,6.34236,.00001)
  near(archesCentreLY,16662.618,.001)
  near(archesLegLY,archesCentreLY-archesFrontLY)
  assert.equal(arrival-begin,162)
  const index=stellarLegs.findIndex(l=>l.to==='arches'),leg=stellarLegs[index],chart=stellarCharts[index]
  assert.deepEqual([leg.from,leg.start,leg.end],['wr104',begin+18,arrival])
  near(Math.hypot(chart.a[0]-chart.b[0],chart.a[1]-chart.b[1])/chart.scale/lightYear,archesLegLY)
  near(archesClassicStart,arrival-10)
  near(stellarTransit(archesClassicStart).toKm/AU,50)
  for(const t of [begin,leg.start,arrival-45]){
    assert.equal(skipInvitation(t,false)?.landing,archesClassicStart)
    assert.equal(skipInvitation(t,true),undefined)
    assert.equal(skipCrossing(t),archesClassicStart)
  }
  for(let t=begin+41;t<=begin+84;t+=.5)near(archesWide(t),1)
  assert.ok(archesWide(begin+40)<1&&archesWide(begin+85)<1)
  assert.equal(sightlines.length,108)
  assert.equal(new Set(sightlines.map(([id])=>id)).size,108)
  assert.equal(sightlines.filter(s=>s[4]===3).length,13)
  assert.ok(f2Centre.x>1&&f2Centre.x<1.3)
  const survey=chapters.filter(c=>c.id.startsWith('arches'))
  assert.equal(survey.length,12)
  for(const {id,start} of survey){
    assert.equal(observationAt(start+2)?.id,id)
    const lines=titleTracks[chapterAt(start)].cues
    assert.ok(lines.length>=4&&lines.every(([a,b,zh,en])=>a<b&&b<=chapters[chapterAt(start)+1].start&&zh&&en))
  }
  near(stops.interstellar-arrival,706)
  near(flightEnd-stops.interstellar,24)
  assert.equal(orbitDuration,72)
  const dips=[]
  for(let i=0;i<=720;i++){
    const at=orbitStart+i/10,s=f2At(at)
    near(s.turns,i/720)
    near(s.a.clone().multiplyScalar(f2A.solarMass).addScaledVector(s.b,f2B.solarMass).length(),0)
    assert.ok(s.separation>=f2Semi*(1-f2E)-1e-10&&s.separation<=f2Semi*(1+f2E)+1e-10)
    assert.ok(s.gap>0&&s.shock.distanceTo(s.a)>radiusA&&s.shock.distanceTo(s.b)>radiusB)
    const flux=f2Light(at)
    if(flux<f2Light(at-.1)&&flux<f2Light(at+.1))dips.push([i/10,s.b.y>s.a.y,flux])
  }
  assert.equal(dips.length,2)
  near(dips[0][0],8,.4)
  near(dips[1][0],46.5,.4)
  assert.ok(dips[0][1]&&!dips[1][1]&&dips[0][2]<dips[1][2]&&dips[1][2]<.9)
  for(const [w,h] of sizes){
    const ar=w/h,a=archesAxes(ar),v0=archesViews(begin,ar,a,h),prior=wrViews(begin,ar,a.previous,h)
    near(v0.q.angleTo(prior.q),0)
    near(v0.sky.distanceTo(prior.sky),0)
    near(v0.zoom,prior.zoom)
    assert.deepEqual(archesFraming(begin,ar,h),wrFraming(begin,ar,h))
    const rate=w===1920?30:5
    let last=v0
    for(let i=1;i<=(flightEnd-begin)*rate;i++){
      const sec=begin+i/rate,t=sec-arrival,v=archesViews(sec,ar,a,h)
      const check=(ok,label)=>{if(!ok)throw Error(w+'×'+h+' '+label+' at '+sec)}
      check(v.q.angleTo(last.q)*rate<5*rad,'camera turn')
      check(Math.abs(Math.log(v.zoom/last.zoom))*rate<.16,'zoom')
      check(v.dA>2&&v.dB>2,'stellar clearance')
      if(sec>=leg.start&&sec<=arrival){
        const range=stellarTransit(sec).toKm/lightYear+archesFrontLY
        near(v.eye.length(),range)
        near(v.sky.distanceTo(a.target),range)
        check(v.eye.length()<last.eye.length(),'receding target')
      }
      if(sec>=archesClassicStart)assert.equal(skipInvitation(sec,false),undefined)
      if(t>131)check(v.observer.distanceTo(last.observer)*rate<v.observer.length()*.29,'F2 approach')
      const both=(t>=218&&t<=228)||(t>=340&&t<=416)
      for(const primary of [true,false]){
        if(!both&&!(primary?t>=298&&t<=321:t>=240&&t<=267))continue
        const p=primary?v.primary:v.secondary,d=primary?v.dA:v.dB
        const size=v.zoom/(2*halfH*Math.sqrt(d*d-1))
        check(p.visible&&Math.abs(p.x)+size/ar<.47&&Math.abs(p.y)+size<.47,'clipped photosphere')
        const ship=archesFraming(sec,ar,h)
        check(Math.hypot((ship.x-p.x)*ar,ship.y-p.y)>size+5.8/(ship.z*halfH),'solar array over star')
      }
      if(t>orbitStart&&t<=orbitStart+orbitDuration)near(v.q.angleTo(last.q),0,1e-5)
      last=v
    }
  }
  console.log('Arches. 162 s transfer, 43 s wide hold, 50 AU entry, 108 sightlines, F2 eclipses and framing on '+sizes.length+' viewports.')
}

// Read back only in-memory statistics. Exercise the actual graphics
// pipeline including the camera, the hot-gas composite and the HDR lens.
export async function testArches(page){
  await testArchesRendering(page)
  await page.evaluate(async start=>{
    await astra.frame(start-.1)
    const j=stage.journey
    if(j.arches.root.visible||!j.wr.root.visible)throw Error('Arches · reverse seek')
  },begin)
}

export async function testArchesRendering(page){
  const result=await page.evaluate(async ({arrival,begin,entry,orbit,days,range,half})=>{
    const j=stage.journey,c=stage.cinema,g=c.renderer.getContext()
    const w=g.drawingBufferWidth,h=g.drawingBufferHeight,n=w*h,bytes=new Uint8Array(n*4)
    const check=(ok,what)=>{if(!ok)throw Error('Arches · '+what)}
    async function at(t){
      const sec=arrival+t
      await astra.frame(sec)
      check(j.ready(sec)&&j.arches.root.visible,'missing layers at '+sec)
      check(!g.isContextLost()&&g.getError()===g.NO_ERROR,'GL error at '+sec)
    }
    // A bad sample at a grazing triangle can flash across the entire
    // bloom pyramid. Check the resolved HDR buffer before tone mapping,
    // where saturated white and invalid samples are still distinguishable.
    const hdr=c.target.texture.type===half?new Uint16Array(n*4):null
    function pixels(t,wind=false){
      const ship=stage.craft.root,show=ship.visible
      ship.visible=false
      try{
        c.draw(arrival+t)
        g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,bytes)
        if(wind&&hdr){
          c.renderer.readRenderTargetPixels(c.target,0,0,w,h,hdr)
          check(g.getError()===g.NO_ERROR,'HDR read at '+t)
          // 0x5400 is 64 in binary16. Larger magnitudes, NaN and
          // infinity are all outside the range of the stellar sources.
          for(let i=0;i<hdr.length;i+=4){
            if((hdr[i]&0x7fff)>0x5400||(hdr[i+1]&0x7fff)>0x5400||(hdr[i+2]&0x7fff)>0x5400)
              throw Error('Arches · unbounded emission at '+t+' pixel '+i/4)
          }
        }
      }finally{ship.visible=show}
      let blue=0,white=0,light=0,peaks=0,warm=0,upper=0,lower=0
      for(let i=0;i<bytes.length;i+=4){
        const r=bytes[i],v=bytes[i+1],b=bytes[i+2],lum=(2*r+7*v+b)/10
        light+=lum
        blue+=b>105&&b>r+40
        if(r>75&&r>b+30){
          warm++
          if(i>n*2.2)upper++
          if(i<n*1.8)lower++
        }
        white+=lum>246
        if(lum>155&&v>bytes[i-3]&&v>=bytes[i+5]&&v>bytes[i-4*w+1]&&v>=bytes[i+4*w+1])peaks++
      }
      check(light>n*3&&white<n*.15,'exposure at '+t)
      return {blue:blue/n,peaks,warm:warm/n,upper:upper/n,lower:lower/n,light:light/n}
    }
    await at(begin-arrival)
    check(j.wr.root.visible,'lost WR 104 departure')
    const {layers:s}=j.arches
    await at(-90)
    check(!j.wr.root.visible&&!s.sky.members.visible&&j.arches.glint.mesh.visible,'unresolved group')
    const space=pixels(-90)
    await at(entry-arrival)
    const near=pixels(entry-arrival)
    check(s.sky.members.visible&&s.sky.members.geometry.drawRange.count>=1000,'near-side field')
    check(near.peaks>space.peaks*1.45,'too few resolved stars')
    check(s.filaments.visible&&near.upper>.003&&near.lower>.003,'missing upper or lower arch')
    await at(94)
    const core=pixels(94),first=bytes.slice()
    check(s.sky.members.geometry.drawRange.count>=100000&&core.peaks>200&&core.blue>near.blue*1.5,'missing hot core')
    await at(94.5)
    pixels(94.5)
    let changed=0
    for(let i=1;i<bytes.length;i+=4)changed+=Math.abs(first[i]-bytes[i])>30
    check(changed>n*.01,'no stellar parallax')
    const panel=document.getElementById('observation')
    for(const t of [253,309]){
      await at(t)
      check(s.discs.visible&&s.front.visible&&s.streams.visible,'missing stellar wind')
      const units=Array.from(panel.querySelectorAll('.reading-numbers dd small'),e=>e.textContent)
      check(units.join(' ')==='kg km W K'&&panel.dataset.object==='star','incorrect units '+units)
      check(pixels(t).light>45,'faint photosphere')
    }
    await at(orbit+36)
    check(panel.querySelector('.f2-days')?.textContent===days&&panel.querySelector('.f2-range')?.textContent===range,'orbit clock')
    const pointer=panel.querySelector('.pulse-head')?.transform.baseVal.consolidate()
    check(pointer&&Math.abs(pointer.matrix.e-80)<.001,'light curve clock '+pointer?.matrix.e)
    const crossing=[]
    for(const t of [269,337,428,438.3,438.7,439.1,448,451,464,478]){
      await at(t)
      const sample=pixels(t,true)
      if(t>=438&&t<440)crossing.push(sample.light)
      if(t===451)check(s.front.visible&&s.u.xray.value===1&&sample.light>50,'wind collision')
    }
    check(Math.max(...crossing)-Math.min(...crossing)<22,'flash through the collision layer')
    await at(537)
    check(s.halo.visible&&!s.front.visible&&pixels(537).blue>.04,'X-ray halo')
    await at(610)
    check(!s.halo.visible&&s.filaments.visible&&pixels(610).warm>.004,'infrared filaments')
    await at(662)
    check(pixels(662).peaks>space.peaks*1.45,'missing cluster in rear view')
    await at(94)
    pixels(94)
    let error=0
    for(let i=0;i<bytes.length;i++)error+=Math.abs(bytes[i]-first[i])
    check(error/bytes.length<.25,'replay changed stellar positions')
    return [space.peaks,near.peaks,core.peaks]
  },{arrival,begin,entry:archesClassicStart,orbit:orbitStart,half:HalfFloatType,days:(f2Period*.5).toFixed(2),range:(f2Semi*(1+f2E)).toFixed(3)})
  console.log('Arches. Peaks in transit, at entry and in the core:',result.join('/'),'. Orbit HUD, winds and replay passed.')
}
