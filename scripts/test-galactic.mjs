// Final survey only. A seek must reconstruct the stars, volume and lens
// from film time, including when the previous render targets were released.
import assert from 'node:assert/strict'
import {HalfFloatType} from 'three'
import {galacticClassicStart,skipCrossing,skipInvitation} from '../src/approach.ts'
import {archesViews,archesFraming} from '../src/archesView.ts'
import {AU,centreLY,centreOffset,lightYear} from '../src/astrometry.ts'
import {project} from '../src/cassiopeiaView.ts'
import {stops,stellarTransit,stellarLegs,stellarWindows} from '../src/centauri.ts'
import {centreActs,centreShots,centreLegLY,centreDurations,farewell,flarePeak,giantAU,periapsis,rg,rgAU,s301PeriTime,surveyRadius,auPerLy} from '../src/galactic.ts'
import {currents,currentAt,windKnots} from '../src/galacticFlows.ts'
import {s2,s29,s301,stellarOrbits,starAt,orbitYear} from '../src/galacticOrbits.ts'
import {revealTime} from '../src/galacticStory.ts'
import {andromeda,diskRadius,diskToCentre,lastLight,outboundOrbit,periRG} from '../src/outbound.ts'
import {propulsion} from '../src/outboundView.ts'
import {centreAxes,centreView,centreFraming,centreRangeAU,centreWide,flareStrength} from '../src/galacticView.ts'
import {halfH,rad,TAU,V} from '../src/math.ts'
import {chapterAt,chapters,duration,endOf,titleAt,titleTracks} from '../src/mission.ts'
import {observationAt} from '../src/observations.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {testSurveyLayout} from './test-survey-layout.mjs'

const sizes=[
  [320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[667,375],[844,390],
  [768,1024],[1024,768],[1180,820],[1280,720],[1920,1080],[2560,1080]
]
const arrival=stops.galactic,begin=stops.toGalactic
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const panels=stellarWindows.filter(w=>w.start>=arrival)
const acts=Object.keys(centreActs)
export const testGalacticLayout=page=>testSurveyLayout(page,acts,sizes)

function checkSchedule(){
  assert.deepEqual(chapters.slice(chapterAt(begin)).map(c=>c.id),['toGalactic',...acts])
  assert.equal(duration-arrival,1360)
  assert.equal(duration-stops.onward,27)
  assert.equal(farewell.gone+4,duration-arrival)
  assert.equal(chapters[chapterAt(stops.onward)].id,'onward')
  const leg=stellarLegs.at(-1),chart=stellarCharts.at(-1)
  assert.deepEqual([leg.from,leg.to,leg.start,leg.end],['arches','galactic',begin+16,begin+60])
  near(centreLY,27000,10)
  near(centreOffset.length(),88.24,.1)
  near(centreLegLY,61.105,.001)
  near(Math.hypot(chart.a[0]-chart.b[0],chart.a[1]-chart.b[1])/chart.scale/lightYear,centreLegLY)
  near(stellarTransit(galacticClassicStart).toKm/lightYear,30)
  near(centreView(galacticClassicStart,16/9).eye.length(),surveyRadius+30)
  near(centreWide(galacticClassicStart),1)
  near(stellarTransit(arrival-10).toKm/AU,50)
  for(const t of [begin,leg.start,(leg.start+galacticClassicStart)/2,galacticClassicStart-.01]){
    assert.equal(skipInvitation(t,false)?.landing,galacticClassicStart)
    assert.equal(skipInvitation(t,true),undefined)
    assert.equal(skipCrossing(t),galacticClassicStart)
  }
  for(let t=arrival-36;t<=arrival-22;t+=.25)near(centreWide(t),1)
  assert.ok(centreWide(arrival-36.5)<1&&centreWide(arrival-21.5)<1)
  assert.equal(panels.length,25)
  for(const [i,{id,start,end}] of panels.entries()){
    assert.equal(start,arrival+centreShots[id])
    assert.equal(end-start,centreDurations[id])
    assert.ok(end<=(panels[i+1]?.start??duration))
    assert.equal(observationAt(start+.01)?.id,id)
    assert.equal(observationAt(end-.01)?.id,id)
  }
  for(let i=chapterAt(begin);i<chapters.length;i++){
    const track=titleTracks[i]
    let previous=chapters[i].start
    for(const [a,b,zh,en] of track.cues){
      assert.ok(a>=previous&&b>a&&b<=endOf(i)&&zh&&en)
      if(a<revealTime)assert.doesNotMatch(zh+en,/人马座 A\*|Sagittarius A\*/)
      for(const data of [true,false])near(titleAt(i,(a+b)/2,data,false).title,1)
      previous=b
    }
  }
  const finale=chapterAt(revealTime)
  assert.equal(chapters[finale].id,'sStars')
  near(titleAt(finale,revealTime-1,true,false).title,0)
  near(titleAt(finale,revealTime+1,true,false).title,1)
  assert.ok(stops.slingshot-titleTracks[finale].end>=8)
  assert.ok(stops.milkyWay+48>=panels.at(-1).end)
  assert.ok(titleTracks.at(-1).end<arrival+farewell.gone-5)
  for(let sec=stops.slingshot;sec<=duration;sec+=.5){
    assert.equal(skipCrossing(sec),sec)
    assert.equal(skipInvitation(sec,true),undefined)
  }
}
function checkPhysics(){
  near(2*rg,12.7e6,2e4)
  for(const [s,closest,speed] of [[s2,119.54,7752],[s29,101,8621],[s301,12.09,25000]]){
    const close=starAt(s,s.peri),far=starAt(s,s.peri+s.years/2)
    near(close.radius,closest,.01)
    near(close.speed,speed,1)
    assert.ok(close.redshift>far.redshift&&close.speed>far.speed)
    near(close.speed*close.radius,far.speed*far.radius,.001)
  }
  assert.equal(new Set(stellarOrbits.map(s=>s.name)).size,23)
  for(const s of stellarOrbits){
    near(s.u.dot(s.v),0)
    for(let i=0;i<80;i++){
      const v=starAt(s,s.peri+(i/40-1)*s.years)
      near(v.position.length(),v.radius)
      assert.ok(v.radius>=s.a*(1-s.e)-1e-7&&v.radius<=s.a*(1+s.e)+1e-7)
    }
  }
  near(orbitYear(740),s2.peri)
  near(orbitYear(762),s29.peri)
  near(orbitYear(s301PeriTime),s301.peri+s301.years)
  near(orbitYear(772)-orbitYear(708),s2.years)
  const first=starAt(s2,orbitYear(708)),last=starAt(s2,orbitYear(772))
  near(last.angle-first.angle,TAU)
  near(first.position.angleTo(last.position)/rad*60,12.2,.01)
  for(let i=625*60;i<837*60;i++)assert.ok(orbitYear((i+1)/60)>orbitYear(i/60))
  near(flareStrength(flarePeak),1)
  assert.ok(flareStrength(flarePeak-6)===0&&flareStrength(flarePeak+9)<.8&&flareStrength(flarePeak+35)===0)
  assert.equal(windKnots.length,12)
  for(const [i,arm] of currents.entries()){
    near(arm.major.length(),[.99,1.40,1.11][i]*3.26156,.0001)
    near(arm.major.dot(arm.minor),0)
    assert.ok(arm.pole.angleTo(currents[(i+1)%3].pole)>.1)
    for(let k=0;k<=50;k++){
      const {centre,side,tangent,pole}=currentAt(i,k/50)
      near(centre.dot(pole),0)
      near(side.dot(tangent),0)
      assert.ok(centre.length()>.4)
    }
  }
}
function checkEscape(){
  const peri=outboundOrbit(periapsis)
  near(peri.radius*auPerLy/rgAU,periRG)
  near(centreRangeAU(periapsis),periRG*rgAU)
  near(propulsion(periapsis).burn,1)
  near(lastLight(farewell.gone),0)
  assert.ok(propulsion(farewell.burn+1).thrust>1)
  assert.ok(outboundOrbit(1114).axis.angleTo(peri.axis)>1.55)
  assert.ok(outboundOrbit(1175).axis.angleTo(peri.axis)>2.48)
  let r=outboundOrbit(1114).radius
  for(let k=1;k<=30*(farewell.turn-1114);k++){
    const t=1114+k/30,{radius}=outboundOrbit(t)
    assert.ok(t<=periapsis?radius<r:radius>r,'nonmonotone turn at '+t)
    r=radius
  }
  assert.ok(outboundOrbit(1245).radius<diskRadius*.2)
  assert.ok(outboundOrbit(1298).radius>3*diskRadius)
  assert.ok(r>7*diskRadius)
  assert.ok(andromeda.length()>5*r)
}
function framing(w,h){
  const ar=w/h,a=centreAxes(ar),prior=archesViews(begin,ar,a.previous,h)
  let last=centreView(begin,ar,a,h)
  near(last.q.angleTo(prior.q),0)
  near(last.zoom,prior.zoom)
  near(last.sky.distanceTo(prior.sky),0)
  assert.deepEqual(centreFraming(begin,ar,h),archesFraming(begin,ar,h))
  const rate=w===1920?30:4
  for(let i=1;i<=(duration-begin)*rate;i++){
    const sec=begin+i/rate,t=sec-arrival,v=centreView(sec,ar,a,h),ship=centreFraming(sec,ar,h)
    const check=(ok,reason)=>{if(!ok)throw Error(w+'×'+h+' '+reason+' at '+sec)}
    const limit=t>=farewell.turn?12:t>1105&&t<1175?8.2:5
    check(v.q.angleTo(last.q)*rate<limit*rad,'camera turn')
    check(Math.abs(Math.log(v.zoom/last.zoom))*rate<(t>farewell.turn?.17:.09),'zoom')
    check(Math.abs(v.rise-last.rise)*rate<(t>=1330?.05:t>1105?.025:.022),'film shift')
    check(Math.max(Math.abs(ship.x),Math.abs(ship.y))<.45,'probe at screen edge')
    check(v.eye.distanceTo(last.eye)*rate/v.eye.length()<.36,'discontinuous approach')
    check(v.hole>=(t>1105?periRG-.001:18.799)&&v.giantEye.length()>3.6*giantAU,'camera clearance')
    if(sec>=stops.centreFlight&&sec<=arrival){
      const range=surveyRadius+stellarTransit(sec).toKm/lightYear
      near(v.eye.length(),range)
      near(v.sky.distanceTo(a.origin),range)
      check(v.eye.length()<last.eye.length(),'range reversal')
    }
    if(sec>=galacticClassicStart)assert.equal(skipInvitation(sec,false),undefined)
    if(t>=708&&t<=772||t>=793&&t<=804){
      const star=v.group[t<=772?0:4].position
      const p=project(star.clone().sub(v.inner).applyQuaternion(v.camera.clone().invert()),ar,v.zoom)
      p.y+=v.rise
      if(t<=800)check(p.visible&&Math.max(Math.abs(p.x),Math.abs(p.y))<.4,'lost tracked star')
      check(Math.hypot((ship.x-p.x)*ar,ship.y-p.y)>3/(ship.z*halfH),'probe over tracked star')
    }
    if(t>=850&&t<=1175){
      // Critical impact parameter at the finite-radius observer.
      const s=3*Math.sqrt(3)*Math.sqrt(1-2/v.hole)/v.hole
      const radius=1.06*v.zoom*.5/halfH*s/Math.sqrt(1-s*s)
      check(Math.abs(v.core.x)+radius/ar<.47&&Math.abs(v.core.y)+radius<.47,'clipped shadow')
      if(t<=1097)check(Math.hypot((ship.x-v.core.x)*ar,ship.y-v.core.y)>radius+3/(ship.z*halfH),'probe over light ring')
    }
    if(t>=1105){
      near(centreRangeAU(t)/auPerLy/v.eye.length(),1,1e-9)
      if(t>=1292&&t<=1304&&Number.isInteger(t)){
        // The complete spiral needs both room at the edge and a view
        // well above the plane. Check the foreshortened far side too.
        const pole=V(0,0,1).applyQuaternion(diskToCentre)
        check(Math.abs(v.eye.dot(pole))/v.eye.length()>.87,'foreshortened spiral')
        const inv=v.camera.clone().invert()
        let min=1,max=-1
        for(let k=0;k<48;k++){
          const x=Math.cos(k*TAU/48),y=Math.sin(k*TAU/48)
          const rim=V(x,y,.031*y-.014*x).multiplyScalar(1.03*diskRadius).applyQuaternion(diskToCentre)
          const p=project(rim.sub(v.eye).applyQuaternion(inv),ar,v.zoom)
          check(p.visible&&Math.max(Math.abs(p.x),Math.abs(p.y+v.rise))<.49,'clipped spiral')
          const at=ar<1?p.x:p.y
          min=Math.min(min,at)
          max=Math.max(max,at)
        }
        check(max-min>.66,'small disk at the panoramic hold')
      }
      if(t>=farewell.aligned){
        const m31=andromeda.clone().applyQuaternion(diskToCentre).sub(v.eye).applyQuaternion(v.camera.clone().invert())
        const p=project(m31,ar,v.zoom)
        check(p.visible&&Math.abs(p.x)<.26&&Math.abs(p.y+v.rise)<.37,'lost Andromeda')
        check(Math.hypot((p.x-ship.x)*ar,p.y+v.rise-ship.y)>.035,'probe obscures Andromeda')
      }
      if(t>farewell.burn&&t<=farewell.gone){
        check(ship.z>centreFraming(sec-1/rate,ar,h).z,'returning spacecraft')
      }
    }
    last=v
  }
}
export function testGalacticGeometry(){
  checkSchedule()
  checkPhysics()
  checkEscape()
  for(const [w,h] of sizes)framing(w,h)
  console.log('Galactic center. 60 s transfer, eight chapters, 25 readings, three streams, 23 orbit solutions and shadow framing on '+sizes.length+' viewports.')
}

export async function testGalactic(page){
  const {width,height}=page.viewportSize(),ar=width/height
  const {core}=centreView(arrival+919,ar,centreAxes(ar),height)
  const stats=await page.evaluate(async ({arrival,begin,entry,half,core,panels,stars,flare,auPerLy,departure})=>{
    const c=stage.cinema,j=stage.journey,r=c.renderer,g=r.getContext()
    const w=g.drawingBufferWidth,h=g.drawingBufferHeight,n=w*h
    const hdr=c.target.texture.type===half?new Uint16Array(n*4):null
    const panel=document.getElementById('observation'),title=document.querySelector('.titles')
    const check=(ok,what)=>{if(!ok)throw Error('Galactic center · '+what)}
    const icons=Array.from(document.querySelectorAll('#chapter-list .entry-pic')).slice(-4)
    check(icons.length===4&&icons.every(icon=>icon.querySelector('svg.centre-icon')),'missing finale chapter icons')
    const at=async t=>{
      const sec=arrival+t
      await astra.frame(sec)
      check(j.ready(sec)&&j.galactic.root.visible&&(t>=1352||stage.craft.root.visible),'missing scene at '+t)
      check(!g.isContextLost()&&!g.getError(),'WebGL error at '+t)
      if(t>=0)check(!astra.state.navDrawn&&document.querySelector('#flight-prompt').hidden,'internal transfer at '+t)
      return j.galactic.layers
    }
    const read=(t,finite=false)=>{
      c.draw(arrival+t)
      const buffer=new Uint8Array(n*4)
      g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,buffer)
      if(hdr&&finite){
        r.readRenderTargetPixels(c.target,0,0,w,h,hdr)
        for(let i=0;i<hdr.length;i+=4)for(let k=i;k<i+3;k++){
          if((hdr[k]&0x7fff)>=0x7c00)throw Error('Invalid HDR sample at '+t+' pixel '+i/4)
        }
      }
      check(!g.getError(),'frame readback at '+t)
      return buffer
    }
    function compare(a,b){
      let change=0,strong=0,moved=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
        change+=d
        strong+=d>90
        moved+=d>12
      }
      return {mean:change/(3*n),strong,moved:moved/n}
    }
    const timeChange=(s,t,u,offset)=>{
      const a=read(t,true)
      u.value+=offset
      const delta=compare(a,read(t))
      u.value-=offset
      check(delta.moved>.001&&delta.mean>.02,'static '+s+' at '+t+' '+JSON.stringify(delta))
      return delta
    }
    const s=await at(begin-arrival)
    check(j.arches.root.visible,'lost Arches departure')
    // Test the two views on opposite sides of the molecular clouds.
    // Both the diffuse light and the resolved stars must contribute,
    // including while the Arches renderer still owns the departure.
    const isolatedPeaks=frame=>{
      // Count peaks well above all four neighbours. The unresolved
      // population should read as light, not as isolated hot pixels.
      const luma=i=>frame[i]*.2+frame[i+1]*.6+frame[i+2]*.2
      let count=0
      for(let y=1;y<h-1;y++)for(let x=1,i=4*(y*w+1);x<w-1;x++,i+=4){
        const peak=luma(i)-36
        if(peak>0&&peak>luma(i-4)&&peak>luma(i+4)&&peak>luma(i-4*w)&&peak>luma(i+4*w))count++
      }
      return count
    }
    const starField=async t=>{
      await at(t)
      const full=read(t,true)
      s.stars.bright.visible=false
      const resolved=compare(full,read(t))
      s.stars.field.visible=false
      const glow=read(t)
      const weight=s.u.cluster.value
      s.u.cluster.value=0
      const diffuse=compare(glow,read(t))
      s.stars.field.visible=s.stars.bright.visible=true
      if(t===164){
        const raw=isolatedPeaks(read(t)),integrated=isolatedPeaks(full)
        check(integrated<Math.max(.0005*n,.55*raw),'unresolved cluster breaks into pixels')
      }
      s.u.cluster.value=weight
      check(resolved.strong>n*.0005,'missing bright stars at '+t)
      check(diffuse.moved>.3&&diffuse.mean>4,'missing integrated starlight at '+t)
      return full
    }
    await starField(-46)
    await at(entry-arrival)
    check(!j.arches.root.visible&&j.galactic.glimmer.mesh.visible,'wide hold at 30 ly')
    check(s.dust.visible&&s.edges.visible&&s.u.cluster.value===1,'missing cloud band at 30 ly')
    await at(-10)
    check(s.dust.visible&&s.edges.visible&&s.image.visible,'CMZ not present at 50 AU')
    await at(72)
    const canyon=timeChange('cloud',72,s.u.age,2)
    await at(128)
    check(s.stars.infants.visible&&s.stars.nursery.visible,'embedded young group')
    const emerging=await starField(164)
    await at(200)
    check(!s.dust.visible&&s.stars.field.geometry.attributes.position.count>200000,'missing cluster')
    const starsA=read(200)
    await at(201)
    check(compare(starsA,read(201)).strong>n*.01,'missing stellar parallax')
    await at(278)
    check(s.giant.visible,'missing red giant')
    timeChange('convection',278,s.u.age,2)
    await at(359)
    check(s.winds.visible&&!s.giant.visible,'blue star winds')
    for(const t of [420,463,523,540,572,610]){
      await at(t)
      const {envelope,filaments,bows}=s.currents
      check(envelope.visible&&filaments.visible&&bows.visible&&bows.geometry.instanceCount===24,'gas at '+t)
      if(t===523)timeChange('Northern Arm',t,s.u.age,3)
      else read(t,true)
    }
    for(const {id,start} of panels){
      await at(start-arrival+1)
      check(!panel.hidden&&panel.dataset.body===id,'wrong reading for '+id)
      check(panel.querySelectorAll('.reading-numbers dd').length===4,'fields for '+id)
      if(start>=departure){
        const range=panel.querySelector('.centre-radius')
        const au=id==='slingshot'||id==='escape'
        const unit=au?'AU':document.documentElement.lang==='en'?'ly':'光年'
        check(range?.closest('dd').querySelector('small')?.textContent===unit,'distance unit at '+id)
        const shown=Number(range.textContent.replaceAll(',',''))
        const distance=s.u.eye.value.length()*(au?auPerLy:1)
        check(Math.abs(shown-distance)<=(id==='slingshot'?.0005:.5),'range disagrees with view at '+id)
        if(id==='bulge')check(panel.textContent.includes('13,000'),'bulge span shown as cluster radius')
      }
    }
    for(const [t,selector,distance,speed,z] of stars){
      await at(t)
      check(s.stars.group.geometry.instanceCount===23&&s.stars.tails.visible&&!s.shadow.visible,'orbit layers')
      check(panel.querySelector('.'+selector+'-range')?.textContent===distance&&
        panel.querySelector('.'+selector+'-speed')?.textContent===speed&&
        panel.querySelector('.shift-gravity')?.textContent==='z = '+z,'orbit telemetry at '+t)
      if(t===740)check(Math.abs(panel.querySelector('.pulse-head').transform.baseVal.consolidate().matrix.e-80)<.001,'S2 plot')
      check(!/Sagittarius A\*|人马座 A\*/.test(document.getElementById('name').textContent),'premature reveal')
    }
    await at(823)
    const lensed=read(823),guide=s.u.guide.value.clone()
    s.u.guide.value.set(0,0,10)
    const arc=compare(lensed,read(823))
    s.u.guide.value.copy(guide)
    check(arc.strong>5,'missing lensed star')
    await at(850)
    check(title.dataset.chapter==='sagittarius'&&panel.dataset.body==='sagittarius','reveal')
    await at(919)
    const lit=read(919,true)
    const px=4*(Math.floor((core.x+.5)*w)+w*Math.floor((core.y+.5)*h))
    check(lit[px]+lit[px+1]+lit[px+2]<90,'shadow filled in')
    timeChange('accretion flow',919,s.u.phaseTime,1)
    await at(flare)
    const outburst=read(flare,true)
    s.u.flare.value=0
    const peak=compare(outburst,read(flare))
    check(peak.strong>20,'invisible magnetic flare')
    await at(1141)
    check(s.shadow.visible&&panel.hidden&&title.dataset.chapter==='slingshot','powered turn')
    const ignition=read(1141,true)
    await at(1189)
    check(!s.shadow.visible&&s.stars.group.visible,'lost S stars on escape')
    await at(1206)
    check(s.image.visible&&s.currents.filaments.visible,'lost streams on escape')
    for(const t of [1217.4,1235.7]){
      await at(t)
      check(s.u.cluster.value===1&&s.galaxy.medium.visible,'unresolved cluster during escape')
      read(t,true)
    }
    await at(1246)
    check(!s.image.visible&&s.galaxy.meshes[0].visible,'bulge handoff')
    read(1246,true)
    // Measure the two-arm pattern in the intrinsic plane of the disk.
    // Concentric rings have little second harmonic. A straight bar has
    // a strong harmonic but its orientation does not wind with radius.
    function spiralPattern(frame){
      const {galactic,diskEye,sensor,rise,field}=s.galaxy.meshes[0].material.uniforms
      const view=galactic.value.clone().multiply(sensor.value).transpose()
      const v=diskEye.value.clone(),rings=[]
      for(let r=.36;r<.86;r+=.04){
        let x=0,y=0,total=0
        for(let k=0;k<120;k++){
          const a=Math.PI*k/60,dx=r*Math.cos(a),dy=r*Math.sin(a)
          v.set(dx,dy,0).sub(diskEye.value).applyMatrix3(view)
          const col=Math.floor(w*(.5-.5*v.x/(v.z*field.value.x)))
          const row=Math.floor(h*(.5+rise.value-.5*v.y/(v.z*field.value.y)))
          const i=4*(row*w+col)
          const light=frame[i]+2*frame[i+1]+frame[i+2]
          x+=light*Math.cos(2*a)
          y+=light*Math.sin(2*a)
          total+=light
        }
        rings.push([Math.hypot(x,y)/total,Math.atan2(y,x)])
      }
      let twist=0
      for(let i=1;i<rings.length;i++){
        const d=rings[i][1]-rings[i-1][1]
        twist+=.5*Math.atan2(Math.sin(d),Math.cos(d))
      }
      return [rings.reduce((total,a)=>total+a[0],0)/rings.length,twist]
    }
    const diskSize=t=>{
      const [disk,stars]=s.galaxy.meshes
      check(disk.visible&&stars.visible&&stars.geometry.attributes.position.count>450000,'disk or stellar population')
      const full=read(t,true)
      disk.visible=false
      const noDisk=read(t)
      disk.visible=true
      stars.visible=false
      const noStars=read(t)
      stars.visible=true
      check(compare(full,noStars).moved>.002,'no resolved stars at '+t)
      return {full,area:compare(full,noDisk).moved}
    }
    await at(1299)
    check(panel.hidden,'reading covers the full disk')
    const vista=diskSize(1299)
    const [contrast,twist]=spiralPattern(vista.full)
    check(contrast>.105&&Math.abs(twist)>1.6,'spiral arms indistinct or concentric')
    await at(1332)
    const far=diskSize(1332)
    check(far.area>.001&&vista.area>3*far.area,'disk did not recede')
    await at(1345)
    check(title.dataset.chapter==='onward'&&panel.hidden,'final course')
    await at(1351)
    check(j.galactic.glimmer.mesh.visible,'missing departing point')
    const point=read(1351,true)
    j.galactic.glimmer.mesh.visible=false
    check(compare(point,read(1351)).strong>1,'last glint invisible')
    await at(1356)
    check(!stage.craft.root.visible&&!j.galactic.glimmer.mesh.visible,'probe still visible')
    check(panel.hidden&&+title.style.opacity===0,'interrupted empty sky')
    const sky=read(1356,true)
    const neighbour=s.galaxy.meshes[2]
    neighbour.visible=false
    check(compare(sky,read(1356)).strong>n*.00012,'missing M31')
    await at(1359.9)
    check(!stage.craft.root.visible&&!j.galactic.glimmer.mesh.visible,'probe reappears')
    check(compare(sky,read(1359.9)).mean<2,'sky moved during hold')
    await at(1299)
    check(compare(vista.full,read(1299)).mean<.35,'changed disk after reverse seek')
    await at(1141)
    check(compare(ignition,read(1141)).mean<.35,'changed burn after reverse seek')
    await astra.frame(begin-30)
    check(!j.galactic.root.visible&&j.arches.root.visible,'reverse seek')
    check(stage.sky.u.rise.value===0&&!title.parentElement.classList.contains('galactic'),'stale framing on reverse seek')
    await at(164)
    check(compare(emerging,read(164)).mean<.35,'changed star field after reverse seek')
    await at(flare)
    check(compare(outburst,read(flare)).mean<.35,'changed lens after reverse seek')
    await at(742)
    check(!s.shadow.visible&&title.dataset.chapter==='sStars','past light after reverse seek')
    return [canyon.mean.toFixed(2),arc.strong,peak.strong]
  },{arrival,begin,entry:galacticClassicStart,half:HalfFloatType,core,panels,flare:flarePeak,auPerLy,departure:stops.slingshot,stars:[[740,s2,'s2'],[s301PeriTime,s301,'orbit']].map(([t,s,name])=>{
    const v=starAt(s,orbitYear(t))
    return [t,name,v.radius.toFixed(1),v.speed.toFixed(),v.redshift.toFixed(6)]
  })})
  console.log('Galactic center. Cloud change, lensed pixels and flare pixels:',stats.join(' / '),'. Readings and reverse seeks passed.')
}
