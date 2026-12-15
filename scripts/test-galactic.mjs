// Final survey only. A seek must reconstruct the stars, volume and lens
// from film time, including when the previous render targets were released.
import assert from 'node:assert/strict'
import {HalfFloatType} from 'three'
import {galacticClassicStart,skipCrossing,skipInvitation} from '../src/approach.ts'
import {archesViews,archesFraming} from '../src/archesView.ts'
import {AU,centreLY,centreOffset,lightYear} from '../src/astrometry.ts'
import {project} from '../src/cassiopeiaView.ts'
import {stops,stellarTransit,stellarLegs,stellarWindows} from '../src/centauri.ts'
import {centreActs,centreShots,centreLegLY,centreDurations,flarePeak,giantAU,rg,s301PeriTime,surveyRadius} from '../src/galactic.ts'
import {currents,currentAt,windKnots} from '../src/galacticFlows.ts'
import {s2,s29,s301,stellarOrbits,starAt,orbitYear} from '../src/galacticOrbits.ts'
import {revealTime} from '../src/galacticStory.ts'
import {centreAxes,centreView,centreFraming,centreWide,flareStrength} from '../src/galacticView.ts'
import {halfH,rad,TAU} from '../src/math.ts'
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
  assert.equal(duration-arrival,1140)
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
  assert.equal(panels.length,20)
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
  assert.ok(duration-titleTracks[finale].end>=43&&duration-panels.at(-1).end>=43)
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
    check(v.q.angleTo(last.q)*rate<5*rad,'camera turn')
    check(Math.abs(Math.log(v.zoom/last.zoom))*rate<.09,'zoom')
    check(Math.abs(v.rise-last.rise)*rate<.022,'film shift')
    check(Math.max(Math.abs(ship.x),Math.abs(ship.y))<.45,'probe at screen edge')
    check(v.eye.distanceTo(last.eye)*rate/v.eye.length()<.36,'discontinuous approach')
    check(v.hole>=18.799&&v.giantEye.length()>3.6*giantAU,'camera clearance')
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
    if(t>=850){
      // Critical impact parameter at the finite-radius observer.
      const s=3*Math.sqrt(3)*Math.sqrt(1-2/v.hole)/v.hole
      const radius=1.06*v.zoom*.5/halfH*s/Math.sqrt(1-s*s)
      check(Math.abs(v.core.x)+radius/ar<.47&&Math.abs(v.core.y)+radius<.47,'clipped shadow')
      if(t<=1097)check(Math.hypot((ship.x-v.core.x)*ar,ship.y-v.core.y)>radius+3/(ship.z*halfH),'probe over light ring')
    }
    last=v
  }
}
export function testGalacticGeometry(){
  checkSchedule()
  checkPhysics()
  for(const [w,h] of sizes)framing(w,h)
  console.log('Galactic center. 60 s transfer, four chapters, 20 readings, three streams, 23 orbit solutions and shadow framing on '+sizes.length+' viewports.')
}

export async function testGalactic(page){
  const {width,height}=page.viewportSize(),ar=width/height
  const {core}=centreView(arrival+919,ar,centreAxes(ar),height)
  const stats=await page.evaluate(async ({arrival,begin,entry,half,core,panels,stars,flare})=>{
    const c=stage.cinema,j=stage.journey,r=c.renderer,g=r.getContext()
    const w=g.drawingBufferWidth,h=g.drawingBufferHeight,n=w*h
    const hdr=c.target.texture.type===half?new Uint16Array(n*4):null
    const panel=document.getElementById('observation'),title=document.querySelector('.titles')
    const check=(ok,what)=>{if(!ok)throw Error('Galactic center · '+what)}
    const at=async t=>{
      const sec=arrival+t
      await astra.frame(sec)
      check(j.ready(sec)&&j.galactic.root.visible&&stage.craft.root.visible,'missing scene at '+t)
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
    await at(1139)
    check(s.shadow.visible&&panel.hidden&&+title.style.opacity===0,'interrupted coda')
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
  },{arrival,begin,entry:galacticClassicStart,half:HalfFloatType,core,panels,flare:flarePeak,stars:[[740,s2,'s2'],[s301PeriTime,s301,'orbit']].map(([t,s,name])=>{
    const v=starAt(s,orbitYear(t))
    return [t,name,v.radius.toFixed(1),v.speed.toFixed(),v.redshift.toFixed(6)]
  })})
  console.log('Galactic center. Cloud change, lensed pixels and flare pixels:',stats.join(' / '),'. Readings and reverse seeks passed.')
}
