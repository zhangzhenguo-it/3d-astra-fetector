// Numeric tests. No image capture, network or external ephemeris files.
import {testApproachTimes} from './test-approach.mjs'
import {testBarnardGeometry} from './test-barnard.mjs'
import {testRedGeometry} from './test-betelgeuse.mjs'
import {testGiantGeometry} from './test-arcturus.mjs'
import {testGalacticGeometry} from './test-galactic.mjs'
import {revealTime} from '../src/galacticStory.ts'
import {testArchesGeometry} from './test-arches.mjs'
import {testWRGeometry} from './test-wr104.mjs'
import {testEagleGeometry} from './test-eagle.mjs'
import {testCrabGeometry} from './test-crab.mjs'
import {testCassiopeiaGeometry} from './test-cassiopeia.mjs'
import {testCygnusGeometry} from './test-cygnus.mjs'
import {testSiriusGeometry} from './test-sirius.mjs'
import assert from 'node:assert/strict'
import {stellarTransit} from '../src/centauri.ts'
import {stellarKeyTime,stellarScreenTime} from '../src/stellarClock.ts'
import {states} from '../src/epoch.ts'
import {duration,chapters,chapterAt,chapterLabel,route,launchCues,caption,voyagerCues,titleTracks,titleAt,endOf} from '../src/mission.ts'
import {greetings,greetingAt,greetingEnd} from '../src/greetings.ts'
import {AU,legs,flightPlan,solarDuration,earthMoon,locationOf,sourceTime,screenTime,transitAt,beltTime,radius,parentBody,
  voyagerSpeed,voyagerAU,voyagerStart,approachMetres,lookbackStart,boundaryAU} from '../src/voyage.ts'
import {cameraPose,escortPose} from '../src/encounter.ts'
import {charts,planets,orbit} from '../src/charts.ts'
import {viewFromShip,apparentDiameter} from '../src/cruise.ts'
import {positions} from '../src/orbits.ts'
import {altitudeKm,horizonPose,liftoff,boosterTime,stageTime,upperTime,fairingTime,releaseTime} from '../src/ascent.ts'
import {observationAt,observationDisplay,observationWindows,readings,earthMasses} from '../src/observations.ts'
import {beltApproach,passTimes} from '../src/belt.ts'
import {insertionEarth,screen,halfH,smooth} from '../src/math.ts'
import {testCentauriGeometry} from './test-centauri.mjs'
import {testSystemGeometry} from './test-lookback.mjs'

function close(a,b,absolute=1e-5){
  assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<absolute,a+' vs '+b)
}
assert.equal(legs.length,20)
assert.equal(flightPlan.length,43)
assert.equal(chapters.length,133)
assert.equal(solarDuration,810)
assert.equal(duration,7200)
const startOf=id=>chapters.find(c=>c.id===id).start
assert.equal(startOf('toBarnard')-startOf('proxima'),255)
assert.equal(startOf('toSirius')-startOf('barnard'),250)
assert.equal(startOf('siriusB')-startOf('siriusA'),90)
assert.equal(startOf('toArcturus')-startOf('siriusLookback'),33)
assert.equal(startOf('toBetelgeuse')-startOf('arcturus'),76)
// Retiming must traverse the entire original shot in order. The neighbouring
// close passes keep their original speed right through the edit points.
const crossings=[
  ['crossing','proxima',20,785,850],['toBarnard','barnard',24,1105,1200],
  ['toSirius','siriusA',30,1450,1575],['toArcturus','arcturus',47.5,1755,1850],
  ['toBetelgeuse','betelgeuse',73,1926,2086],['toCygnus','cygnus',89.5,2326,2513],
  ['toCassiopeia','cassiopeia',92,2813,3007],['toCrab','crab',128,3427,3707],
  ['toEagle','eagle',144,4169,4481],['toWR104','wr104',86,4991,5150],
  ['toArches','arches',162,5850,6206],['toGalactic','galactic',60,6912,7032]
]
for(const [from,to,seconds,first,last] of crossings){
  const lo=startOf(from),hi=startOf(to)
  assert.equal(hi-lo,seconds)
  assert.equal(stellarKeyTime(lo),first)
  assert.equal(stellarKeyTime(hi),last)
  for(const t of [lo,hi]){
    const h=.0001
    close((stellarKeyTime(t+h)-stellarKeyTime(t-h))/(2*h),1,.001)
  }
  let previous=first
  for(let frame=lo*60+1;frame<=hi*60;frame++){
    const t=frame/60,key=stellarKeyTime(t)
    assert.ok(key>previous&&key-previous<8/60,'Discontinuous stellar clock at '+t)
    close(stellarScreenTime(key),t,1e-8)
    previous=key
  }
}
for(const [i,{id,start}] of chapters.entries()){
  if(crossings.some(([from])=>from===id))continue
  const end=endOf(i)
  close(stellarKeyTime(end)-stellarKeyTime(start),end-start)
  close(stellarKeyTime(start+1)-stellarKeyTime(start),1)
}
assert.equal(Math.round(earthMoon),405199)
assert.equal(Math.round(legs[1].length),146992652)
assert.equal(Math.round(legs[1].length/earthMoon),363)
close(transitAt(beltTime).position.length()/AU,2.1)
const outer=legs.at(-1),crossing=legs.at(-2)
assert.deepEqual([crossing.from,crossing.to,outer.from,outer.to],['arrokoth','heliosphere','heliosphere','voyager'])
close(crossing.B.length()/AU,boundaryAU)
close(outer.A.distanceTo(crossing.B),0)
close(outer.B.distanceTo(crossing.A),crossing.length+outer.length,.0001)
close(outer.B.length()/AU,172.62883842)
close(voyagerSpeed,16.917599)
close(voyagerAU,172.62883842)
assert.equal(outer.start,696)
assert.equal(voyagerStart,716)
assert.equal(lookbackStart,763)
assert.ok(crossing.end<outer.start&&outer.start<voyagerStart)
assert.deepEqual(chapters.slice(23).map(c=>c.id),['heliosphere','voyager','lookback','crossing',
  'proxima','proximaD','proximaB','rigil','toliman','triad','toBarnard',
  'barnard','barnardD','barnardB','barnardC','barnardE','quartet','toSirius','siriusA','siriusB','siriusPair','siriusLookback','toArcturus','arcturus',
  'toBetelgeuse','betelgeuse','betelgeuseCells','betelgeuseBurst','betelgeuseDust','betelgeuseDimming','betelgeuseReturn',
  'toCygnus','cygnus','hde','cygnusWind','x1','cygnusLens','cygnusJets',
  'toCassiopeia','cassiopeia','casEcho','casShock','casEjecta','casWeb','neutron','neutronCarbon','neutronLens','casReturn',
  'toCrab','crab','crabSpin','crabBeam','crabSignal','crabWind','crabRing','crabWisps','crabJets',
  'crabSynchrotron','crabFilaments','crabGuest','toEagle','eagle','eagleCluster','eaglePillars','eagleDepth','eagleEdge',
  'eagleEggs','eagleCore','eagleDisk','eagleIgnition','eagleFactory','eagleYoung','eagleJets','eagleShock','eagleVista',
  'toWR104','wr104','wrSpiral','wrCompanion','wrShells','wrPair','wrCarbon','wrOB','wrShock','wrDust','wrTurn','wrTilt','wrVista',
  'toArches','arches','archesRim','archesCore','archesF2','archesBlue','archesWolf','archesOrbit','archesFront','archesHot',
  'archesChorus','archesArcs','archesVista','toGalactic','galactic','nuclear','minispiral','sStars','slingshot','escape','milkyWay','onward'])
for(const l of [crossing,outer]){
  const chart=charts[l.i]
  assert.ok(chart.outer)
  close(Math.hypot(...chart.project(outer.A)),boundaryAU*AU*chart.scale)
  close(Math.hypot(...chart.end),88)
}
for(const [i,[start,end,line]] of voyagerCues.entries()){
  assert.equal(start,i?voyagerCues[i-1][1]:voyagerStart)
  assert.ok(end-start>4&&caption(start)===line&&caption(end-.01)===line)
}
assert.equal(voyagerCues.at(-1)[1],lookbackStart)
assert.equal(observationAt(crossing.end),undefined)
assert.equal(observationAt(voyagerStart).focus,'craft')
assert.equal(observationAt(voyagerStart+25).focus,'record')
assert.equal(observationAt(voyagerStart+40).focus,'departure')
assert.equal(observationAt(lookbackStart),undefined)

// A 180 ms frame at 8× can miss both ends of a reading's sound window.
// Replay the actual panel transitions without relying on the machine's FPS.
{
  const panel={dataset:{},style:{setProperty(){}},querySelector:()=>null,querySelectorAll:()=>[]}
  const cues=[],media=globalThis.matchMedia
  try{
    globalThis.matchMedia=()=>({matches:false})
    const show=observationDisplay(panel,()=>cues.push(panel.dataset.body))
    for(const id of ['crabJets','crabSynchrotron']){
      const t=startOf(id)
      show(t-.05,true,true,'en')
      show(t+1.39,true,true,'en',t-.05)
      show(t+1.55,true,true,'en',t+1.39)
      show(t+1.55,true,true,'zh')
    }
    const t=startOf('crabGuest')
    show(t+1.39,true,true,'en') // seek to the same position
    show(t+.05,true,false)
    show(t+1.49,true,true,'zh',t+.05) // resume an already visible reading
    assert.deepEqual(cues,['crabJets','crabSynchrotron'])
  }finally{
    if(media===undefined)delete globalThis.matchMedia
    else globalThis.matchMedia=media
  }
}
const encounter=chapters[chapterAt(voyagerStart)]
assert.equal(route.find(([id])=>id==='voyager')[1],'日球层外')
assert.equal(chapterLabel(encounter,voyagerStart-.001).title,'日球层外')
assert.equal(chapterLabel(encounter,voyagerStart).title,'旅行者 1 号')
assert.equal(new Set(greetings.map(c=>c[1])).size,10)
assert.equal(greetingAt(12),'')
assert.equal(greetingAt(greetingEnd),'')
assert.equal(greetingAt(26),'普通话')
assert.equal(greetingAt(30),'英语')
for(const [i,[at,language,lo,hi]] of greetings.entries()){
  assert.ok(hi>lo&&at+hi-lo<=(greetings[i+1]?.[0]??greetingEnd)+1e-6)
  for(const t of [voyagerStart+at,voyagerStart+at+hi-lo-.001]){
    assert.equal(greetingAt(t-voyagerStart),language)
    assert.equal(observationAt(t).focus,'record')
  }
}
// Check the actual high-latitude track. Flight distance stays outside the
// heliopause throughout. The arrival is at a stand-off of 32 m, not zero.
let distance=boundaryAU
for(let frame=0;frame<=(outer.end-outer.start)*60;frame++){
  const sec=outer.start+frame/60,f=transitAt(sec),au=f.position.length()/AU
  assert.ok(au>=distance-1e-10)
  close(f.toKm*1000,approachMetres(sec-voyagerStart),.01)
  distance=au
}
close(transitAt(outer.end).toKm,.032)
for(const [w,h] of [[1920,1080],[960,540],[1024,768],[390,844],[375,667],[768,1024]]){
  const ar=w/h
  let prev=null
  for(let i=-8*60;i<=46*60;i++){
    const t=i/60,p=cameraPose(t,ar,h)
    assert.ok(p.z>0&&Math.abs(p.x)<.5&&Math.abs(p.y)<.5)
    if(prev){
      if(t>=-2&&t<=42)assert.ok(Math.abs(p.z/prev.z-1)<.021)
      for(const axis of ['x','y','tilt','yaw','bank','blend'])assert.ok(Math.abs(p[axis]-prev[axis])<.011)
    }
    prev=p
    if(t>=19&&t<=34){
      assert.equal(p.blend,1)
      assert.ok(!escortPose(t,ar,h).visible)
      const size=.3048/(p.z*2*halfH)
      const span=size/Math.min(ar,1)
      assert.ok(span>.4&&span<.86,'Record framing at '+w+'×'+h+' '+t)
      if(t>=26&&t<=32)assert.ok(span>.5)
    }
  }
}
for(const [index,c] of chapters.entries())assert.equal(chapterAt(c.start),index)
// A title may fade up and then down exactly once. Inspect both data modes
// and reduced motion, including quiet gaps between distinct caption lines.
for(const data of [true,false])for(const instant of [true,false]){
  for(const [i,{id,start}] of chapters.entries()){
    const visible=new Set()
    let last=0,leaving=false
    for(let frame=Math.ceil(start*60);frame<endOf(i)*60;frame++){
      const time=frame/60,{cue,title,line}=titleAt(i,time,data,instant)
      if(time===revealTime){
        assert.equal(last,0,'The S stars must fade before the reveal')
        leaving=false
      }
      if(title<last)leaving=true
      if(leaving)assert.ok(title<=last,'Title reappeared: '+id+' at '+time)
      last=title
      if(title*line>.75)visible.add(cue)
      if(data&&title>0&&id!=='belt'){
        const leg=(transitAt(time)??stellarTransit(time))?.leg
        if(leg)assert.ok(time<=leg.navigation[0]||time>=leg.navigation[3],'Chart overlap: '+id+' at '+time)
      }
    }
    assert.deepEqual([...visible],titleTracks[i].cues.map((_,j)=>j),'Missing caption in '+id)
  }
}
console.log(chapters.length+' chapters, one in-chapter reveal, '+titleTracks.flatMap(t=>t.cues).length+' captions in both data and motion modes.')
for(const p of planets){
  const path=orbit(p)
  assert.ok(path.every(v=>Number.isFinite(v.length())&&v.length()>0))
  assert.ok(Math.min(...path.map(v=>v.distanceTo(locationOf(p))))<.025*locationOf(p).length())
}
assert.equal(screenTime(49),89)
assert.equal(screenTime(524),solarDuration)
// Events remain real-time while sustained burns and belt entry take longer.
close(boosterTime-liftoff,40.91)
for(const event of [liftoff,boosterTime,stageTime,upperTime,fairingTime,releaseTime]){
  close(sourceTime(event+.1)-sourceTime(event-.1),.2)
}
let lastHeight=0
for(let frame=0;frame<=89*30;frame++){
  const sec=frame/30,km=altitudeKm(sec)
  assert.ok(km>=lastHeight)
  lastHeight=km
  const h=horizonPose(sec,16/9)
  close(h.axis.length(),1)
  if(sec<49)close(screen(0,h.top,1,16/9).normalize().dot(h.axis),h.tangent)
}
for(const ar of [9/16,4/3,16/9,21/9]){
  const h=horizonPose(89,ar)
  close(h.axis.distanceTo(screen(insertionEarth[1],insertionEarth[2],1,ar).normalize()),0)
  close(h.d,insertionEarth[3])
}
for(const [i,[at,until,line]] of launchCues.entries()){
  assert.ok(until>at&&(!i||launchCues[i-1][1]<=at))
  assert.equal(caption(at),line)
  assert.equal(caption(until-.01),line)
}
assert.ok(beltTime-beltApproach>18&&beltApproach>legs[5].start)
assert.ok(passTimes.every((t,i)=>t>beltTime&&(!i||t>passTimes[i-1])))
assert.deepEqual(observationWindows.map(w=>w.id).sort(),Object.keys(states).sort())
for(const [i,{id,start,end}] of observationWindows.entries()){
  assert.ok(end-start>=6&&(!i||start>=observationWindows[i-1].end))
  assert.equal(observationAt(start).id,id)
  assert.equal(observationAt(end-.001).id,id)
  assert.notEqual(observationAt(end)?.id,id)
  const r=readings[id]
  assert.ok(Number.isFinite(r.rotationHours)&&r.rotationHours>0,id+' rotation')
  assert.ok(Number.isFinite(r.orbitDays)&&r.orbitDays>0,id+' orbit')
  if(parentBody[id])close(r.rotationHours,24*r.orbitDays)
  if(id==='arrokoth'){
    assert.equal(r.mass,null)
    assert.equal(r.estimatedMass,7.5e14)
  }
  else assert.ok(r.mass>0&&r.diameter>0)
  const ratio=(r.mass??r.estimatedMass)/readings.earth.mass
  assert.ok(earthMasses(id)>0&&Math.abs(earthMasses(id)/ratio-1)<.05,id+' mass ratio')
  assert.ok(r.gas[1]&&r.material[1]&&r.feature)
}
assert.equal(readings.jupiter.diameter,139822)
assert.equal(readings.earth.mass,5.972e24)
assert.equal(earthMasses('earth'),1)
assert.equal(earthMasses('jupiter'),318)
assert.equal(earthMasses('moon'),.0123)
assert.equal(earthMasses('sun'),333000)
assert.equal(earthMasses('arrokoth'),1.3e-10)
close(readings.earth.rotationHours,23.93447,.005)
close(readings.earth.orbitDays,365.25636,.005)
close(readings.moon.orbitDays,27.32166)
close(readings.sun.rotationHours,25*24)
close(readings.sun.orbitDays/365.25,230e6,1e5)
close(readings.charon.rotationHours,readings.pluto.rotationHours,.005)
assert.ok(readings.venus.rotationHours>readings.venus.orbitDays*24)
assert.equal(observationAt(boosterTime),undefined)
assert.equal(observationAt(beltTime),undefined)
let previous=-1
for(let i=0;i<=duration*30;i++){
  const t=i/30,source=sourceTime(t)
  assert.ok(source>previous)
  close(screenTime(source),t)
  previous=source
}
let minimumRingRange=Infinity
for(const l of legs){
  const map=charts[l.i]
  if(l.i){
    assert.equal(l.from,legs[l.i-1].to)
    assert.ok(l.start>legs[l.i-1].end)
  }
  close(l.start,screenTime(l.a));close(l.end,screenTime(l.b))
  const a=transitAt(l.start),b=transitAt(l.end)
  if(l.from in states)close(apparentDiameter(l.from,a.fromKm),viewFromShip(l.a,l.from,null).diameter)
  if(l.to in states)close(apparentDiameter(l.to,b.toKm),viewFromShip(l.b,l.to,null).diameter)
  for(const [n,t] of [[l.from,l.start],[l.to,l.end]]){
    if(!(n in states))continue
    const limb=delta=>viewFromShip(sourceTime(t+delta),n,transitAt(t+delta))
    const left=limb(-.00001),right=limb(.00001)
    for(const attr of ['x','y','diameter'])close(left[attr],right[attr],.00005)
  }
  for(const [i,xy] of map.route.entries()){
    const pt=map.project(l.point(i/(map.route.length-1)))
    close(xy[0],pt[0]);close(xy[1],pt[1])
  }
  let remaining=Infinity,advanced=-1
  for(let i=0;i<=500;i++){
    const sec=i===500?l.end:l.start+(l.end-l.start)*i/500
    const f=transitAt(sec),cue=sourceTime(sec)
    assert.equal(f.leg,l)
    assert.ok(f.toKm<=remaining+.0001&&f.fromKm>=advanced-.0001,l.to+' at '+sec)
    close(f.position.distanceTo(l.B),f.toKm)
    close(f.position.distanceTo(l.A),f.fromKm)
    assert.ok(Math.hypot(...map.project(f.position))<101)
    remaining=f.toKm;advanced=f.fromKm
    if(l.to==='enceladus')minimumRingRange=Math.min(minimumRingRange,f.position.distanceTo(locationOf('saturn')))
    for(const id of Object.keys(states)){
      assert.ok(f.position.distanceTo(locationOf(id))>radius[id],id+' at '+sec)
      if(cue<positions[id][0][0]||cue>positions[id].at(-1)[0])continue
      const s=viewFromShip(cue,id,f)
      assert.ok(Number.isFinite(s.diameter)&&s.diameter>=0)
      if(!l.host&&f.u>.42&&f.u<.58&&id!=='sun'){
        assert.ok(s.diameter<.01,id+' appears too close in cruise at '+sec)
      }
    }
  }
}
assert.ok(minimumRingRange>2.32*radius.saturn)
// Sample the *interior* of the transfer too. Continuous endpoints alone
// can still hide a rush from a speck to half the screen in a few frames.
const ice=legs.find(l=>l.to==='enceladus')
let lastDisc=0,firstTenth,nearlyHalf
for(let frame=0;frame<=(ice.end-ice.start)*60;frame++){
  const sec=ice.start+frame/60,t=sourceTime(sec),trip=transitAt(sec)
  const moon=viewFromShip(t,'enceladus',trip),d=moon.diameter
  assert.ok(d>=lastDisc-1e-8&&d-lastDisc<.13/60,'Enceladus zoom at '+sec)
  close(d,apparentDiameter('enceladus',trip.toKm),.0005)
  lastDisc=d
  if(d>=.1)firstTenth??=sec
  if(d>=.45)nearlyHalf??=sec
  // Before the moon reaches the foreground, even a phone needs a clear
  // line of sight above Saturn. Check the two actual angular radii.
  if(d<.1){
    const planet=viewFromShip(t,'saturn',trip)
    for(const ar of [.45,9/16,1,4/3,16/9]){
      const factor=halfH*(1-.285*smooth(1.15,.49,ar))
      const gap=screen(moon.x,moon.y,1,ar).angleTo(screen(planet.x,planet.y,1,ar))
      assert.ok(gap>Math.atan(factor*d)+Math.atan(factor*planet.diameter),'Enceladus hidden at '+sec)
    }
  }
}
assert.ok(nearlyHalf-firstTenth>3,'Leave time to see the ice moon grow on approach')
const lunar=legs[1]
function scaleAt(id,u){
  const t=lunar.start+(lunar.end-lunar.start)*u
  return viewFromShip(sourceTime(t),id,transitAt(t)).diameter
}
assert.ok(scaleAt('moon',.34)<.001)
assert.ok(scaleAt('sun',.34)<.015&&scaleAt('sun',.5)<.025)
assert.ok(scaleAt('sun',.88)>.28)
console.log(legs.length+' transfers, '+(duration*30+1)+' clock samples. Saturn clearance '+Math.round(minimumRingRange)+' km from centre. Navigation passed.')

// Both jets must flow around the vortex. The centred discrete curl is
// divergence-free in the same finite-difference stencil as the renderer.
const {windField,windWidth:W,windHeight:H,domain,windRange,jet}=await import('../src/jovianWind.ts')
const {stormPass,cloudPoint,ioPass}=await import('../src/jovianPass.ts')
const wind=windField()
assert.ok(jet(-15.5)<0&&jet(-24.2)>0)
for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const k=(y*W+x)*2
  assert.ok(Math.hypot(wind[k],wind[k+1])<windRange)
  close((wind[k+2]-wind[k-2])*W/(4*domain[0])+(wind[k+2*W+1]-wind[k-2*W+1])*H/(4*domain[1]),0,.00001)
}
for(const [width,height] of [[390,844],[375,667],[768,1024],[1920,1080],[844,390],[1280,720],[2560,1080]]){
  const aspect=width/height
  let previous
  for(let i=232*60;i<=250*60;i++){
    const t=i/60,trip=transitAt(screenTime(t)),base=viewFromShip(t,'jupiter',trip)
    base.diameter*=1-.285*smooth(1.15,.49,aspect)
    const pose=stormPass(base,t,aspect,height)
    const {x,y,diameter}=pose
    const moon=ioPass(viewFromShip(t,'io',trip),t,aspect)
    const eye=screen(x,y,1,aspect).setLength(Math.hypot(1,1/(halfH*diameter)))
    const project=(u,v)=>{
      const p=cloudPoint(pose,u,v).add(eye)
      return [p.x/(-p.z*aspect*halfH*2),p.y/(-p.z*halfH*2)]
    }
    const [cx,cy]=project(0,0)
    const a=project(-1,0),b=project(1,0)
    assert.ok(eye.length()>1.2&&moon.y<.465)
    if(t>=239.75&&t<=243){
      const fraction=(b[0]-a[0])*aspect/Math.min(aspect,1)
      assert.ok(fraction>.37&&fraction<.96,'Storm width '+fraction+' at '+width+'x'+height)
      assert.ok(Math.abs(cx)<.19&&cy>.015&&cy<.29&&a[0]>-.49&&b[0]<.49)
    }
    if(previous){
      const dx=Math.abs(cx-previous.cx),dy=Math.abs(cy-previous.cy)
      assert.ok(dx<.009&&dy<.009&&Math.abs(diameter/previous.diameter-1)<.022,'Jupiter discontinuity at '+t)
    }
    previous={cx,cy,diameter}
  }
}
console.log('Jupiter flow and flyby framing passed.')
testSystemGeometry()
testCentauriGeometry()
testBarnardGeometry()
testSiriusGeometry()
testGiantGeometry()
testRedGeometry()
testCygnusGeometry()
testCassiopeiaGeometry()
testCrabGeometry()
testEagleGeometry()
testWRGeometry()
testArchesGeometry()
testGalacticGeometry()
testApproachTimes()
