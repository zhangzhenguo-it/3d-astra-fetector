// Synthesize the expanded score at its native sample rate. The same clock
// used by the camera determines cue starts, accents and harmonic durations.
import {writeFileSync} from 'node:fs'
import {duration, clockSegments, voyagerStart} from '../../src/voyage.ts'
import {barnardPlanets,barnardStops,barnardWorlds} from '../../src/barnard.ts'
import {radio,radioPeak} from '../../src/crabData.ts'
import {pulsar,spinAt,crabStops,radioWindows} from '../../src/crab.ts'
import {turnsAt} from '../../src/wr104Flow.ts'
import {starAt,orbitYear,s2,s301} from '../../src/galacticOrbits.ts'
import {centreShots,centreDurations,centreStops,flarePeak,s301PeriTime,periapsis,farewell} from '../../src/galactic.ts'
import {archesStops,f2E} from '../../src/arches.ts'
import {wrStops} from '../../src/wr104.ts'
import {eagleStops} from '../../src/eagle.ts'
import {crabAxes,crabViews} from '../../src/crabView.ts'
import {V,TAU} from '../../src/math.ts'
import {cco} from '../../src/cassiopeia.ts'
import {stops} from '../../src/centauri.ts'
import {siriusStops} from '../../src/sirius.ts'
import {giantStops,giantDayRate,periodDays} from '../../src/arcturus.ts'
import {redStops,burstPeak,minimumLight} from '../../src/betelgeuse.ts'
import {passTimes} from '../../src/belt.ts'
// Closest passes of the rotating beam, computed once from the exact
// visual clock. The relative direction is independent of screen framing.
const beamPasses=[],axes=crabAxes(16/9)
function alignment(t){
  const {eye,spin}=crabViews(stops.crab+t,16/9,axes)
  const a=pulsar.obliquity,f=spin.phase*TAU
  const m=V(Math.sin(a)*Math.sin(f),Math.cos(a),Math.sin(a)*Math.cos(f))
  return (1-spin.fast)*Math.abs(eye.dot(m))
}
for(let i=1;i<166*180;i++){
  const t=i/180,x=alignment(t)
  if(x>.94&&x>alignment(t-1/180)&&x>=alignment(t+1/180)){
    beamPasses.push('{'+t.toFixed(6)+'f,'+x.toFixed(7)+'f}')
  }
}
// Align the harp and celesta with every eighth of the on-screen orbit.
const orbitBeats=Array.from({length:9},(_,i)=>{
  let lo=wrStops.wrTurn,hi=wrStops.wrTilt
  const goal=turnsAt(lo-wrStops.wr104)+i/8
  for(let n=0;n<40;n++){
    const time=(lo+hi)/2
    if(turnsAt(time-wrStops.wr104)<goal)lo=time
    else hi=time
  }
  return ((lo+hi)/2).toFixed(5)+'f'
})
function orbitalAccents(star,first,last,start,sweep,steps){
  return Array.from({length:steps+1},(_,i)=>{
    let lo=first,hi=last
    const angle=start+sweep*i/steps
    for(let j=0;j<44;j++){
      const mid=(lo+hi)/2
      if(starAt(star,orbitYear(mid)).angle<angle)lo=mid
      else hi=mid
    }
    return (centreStops.galactic+(lo+hi)/2).toFixed(6)+'f'
  })
}
const s2Beats=orbitalAccents(s2,centreShots.s2Orbit,centreShots.s2Orbit+centreDurations.s2Orbit,-TAU/2,TAU,40)
const s301Beats=orbitalAccents(s301,centreShots.s301Pass,s301PeriTime+10,TAU-2.52,5.04,14)
const nebulaCues=Object.entries({...crabStops,...eagleStops,...wrStops,...archesStops,...centreStops}).map(([name,t])=>'constexpr float '+name+'Time='+t+';')
// The two conjunctions of F2, in the same eccentric orbit as the camera.
const conjunctions=[.25,1.25].map(n=>{
  const E=2*Math.atan2(Math.sqrt(1-f2E)*Math.sin(n*Math.PI/2),Math.sqrt(1+f2E)*Math.cos(n*Math.PI/2))
  return (archesStops.archesOrbit+(E-f2E*Math.sin(E))/TAU*(archesStops.archesFront-archesStops.archesOrbit)).toFixed(6)+'f'
})
writeFileSync('.work/voyage-clock.h', [
'constexpr float conjunctions[]={'+conjunctions.join(',')+'};',
...nebulaCues,
'constexpr float periapsisTime='+(centreStops.galactic+periapsis)+';',
'constexpr float leaveTime='+(centreStops.galactic+farewell.burn)+';',
'constexpr float lostTime='+(centreStops.galactic+farewell.gone)+';',
'constexpr float s2Beats[]={'+s2Beats.join(',')+'};',
'constexpr float s301Beats[]={'+s301Beats.join(',')+'};',
'constexpr float flarePeakTime='+ (centreStops.galactic+flarePeak)+';',
'constexpr float orbitBeats[]={'+orbitBeats.join(',')+'};',
'constexpr double crabPeriod='+pulsar.period+';',
'constexpr double radioWindows[][3]={'+radioWindows.map(([a,b])=>'{'+[a,b,spinAt(a).phase].join(',')+'}').join(',')+'};',
'constexpr int radioPeak='+radioPeak+',radioBins='+radio.length+';',
'constexpr float foldedPulse[]={'+radio.map(v=>v.toFixed(5)+'f').join(',')+'};',
'constexpr float beamPasses[][2]={'+beamPasses.join(',')+'};',
'constexpr float planetDays[]={'+barnardWorlds.map(id=>barnardPlanets[id].days+'f').join(',')+'};',
'constexpr float planetArrivals[]={'+barnardWorlds.map(id=>barnardStops[id]).join(',')+'};',
'constexpr float proximaTurn='+stops.proximaFlight+',proximaTime='+stops.proxima+',tripleTime='+stops.triad+';',
'constexpr float barnardStart='+barnardStops.outbound+',barnardTurn='+barnardStops.transfer+',barnardTime='+barnardStops.barnard+',quartetTime='+barnardStops.quartet+';',
'constexpr float primaryTime='+siriusStops.siriusA+',dwarfTime='+siriusStops.siriusB+',alignmentTime='+siriusStops.alignment+';',
'constexpr double duration='+duration+';',
'constexpr float siriusStart='+siriusStops.toSirius+',siriusTurn='+siriusStops.siriusFlight+',dwarfTransfer='+siriusStops.toDwarf+',binaryView='+siriusStops.siriusPair+';',
'constexpr float giantStart='+siriusStops.toArcturus+',giantTurn='+siriusStops.arcturusFlight+';',
'constexpr float giantTime='+giantStops.arcturus+',giantDeparture='+giantStops.toBetelgeuse+',giantBeat='+periodDays/giantDayRate+'f;',
'constexpr float redTime='+redStops.betelgeuse+',cellTime='+redStops.betelgeuseCells+',burstTime='+redStops.betelgeuseBurst+';',
'constexpr float burstPeakTime='+(redStops.betelgeuse+burstPeak)+',dustTime='+redStops.betelgeuseDust+',dimTime='+redStops.betelgeuseDimming+';',
'constexpr float dimMinimum='+(redStops.betelgeuse+minimumLight)+',recoverTime='+redStops.betelgeuseReturn+',redDeparture='+redStops.toCygnus+';',
'constexpr float binaryTime='+stops.cygnus+',blueTime='+stops.hde+',windTime='+stops.cygnusWind+',diskTurn='+stops.x1Flight+';',
'constexpr float diskTime='+stops.x1+',lensTime='+stops.cygnusLens+',jetTime='+stops.cygnusJets+',outwardTime='+stops.toCassiopeia+';',
'constexpr float shellTime='+stops.cassiopeia+',echoTime='+stops.casEcho+',shockTime='+stops.casShock+',ejectaTime='+stops.casEjecta+';',
'constexpr float webTime='+stops.casWeb+',coreFlight='+stops.neutronFlight+',coreTime='+stops.neutron+',carbonTime='+stops.neutronCarbon+';',
'constexpr float bendingTime='+stops.neutronLens+',returnTime='+stops.casReturn+',starTime='+stops.toCrab+',frequencyRatio='+cco.lapse+'f;',
'constexpr float voyagerStart='+voyagerStart+';',
'constexpr float beltPasses[]={'+passTimes.map(t=>t.toFixed(6)+'f').join(',')+'};',
'constexpr double segments[][3]={'+clockSegments.map(l=>JSON.stringify([l.a,l.b,l.extra]).replace('[','{').replace(']','}')).join(',')+'};',
'float timeline(float t){',
'  double sec=t;',
'  for(const auto &leg:segments){',
'    if(t<=leg[0])break;',
'    if(t>=leg[1])sec+=leg[2];',
'    else{const double x=(t-leg[0])/(leg[1]-leg[0]);sec+=leg[2]*x*x*x*(10+x*(-15+6*x));break;}',
'  }',
'  return float(sec);',
'}',''
].join('\n'))
