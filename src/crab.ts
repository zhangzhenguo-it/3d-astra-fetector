import {C,AU,lightYear,crabLegLY,crabPosition,crabNorth,crabEast} from './astrometry.ts'
import {halfH,rad,smooth,TAU,V,type Track} from './math.ts'
import {playbackStops} from './stellarClock.ts'

// PSR B0531+21. Use a reference period, not an extrapolated timing
// prediction through glitches. The radius, mass and dipole obliquity
// are illustrative. The wind's symmetry axis is tied to the X-ray torus.
const period=.033650878557051574,radius=10,mass=1.4
const compactness=2*1.3271244e11*mass/(C*C*radius)
const lapse=Math.sqrt(1-compactness),impact=radius/lapse
const inclination=61.3*rad,pa=124*rad
export const pulsar={
  period,radius,mass,compactness,lapse,impact,frequency:1/period,
  spinPower:4.35319960858e31,lightCylinder:C*period/TAU,
  equator:TAU*radius*30,obliquity:61.3*rad
}
export const crabNebula={
  radius:5,ring:13.25*rad/3600*crabPosition.length(),inclination,pa,
  age:2026-1054,year:1054,wispSpeed:C*.5,radioMHz:1400
}
const earth=crabPosition.clone().normalize().negate()
const y=crabNorth.clone().multiplyScalar(Math.cos(pa)).addScaledVector(crabEast,Math.sin(pa))
  .multiplyScalar(Math.sin(inclination)).addScaledVector(earth,Math.cos(inclination))
const x=V().crossVectors(y,earth).normalize()
export const spinBasis={x,y,z:V().crossVectors(x,y)}

export const crabKeys={
  crabFlight:3443,crab:3707,crabSpin:3743,crabBeam:3785,crabSignal:3833,
  crabWind:3872,crabRing:3906,crabWisps:3951,crabJets:3991,crabSynchrotron:4039,
  crabFilaments:4078,crabGuest:4121,toEagle:4169
}
export const crabStops=playbackStops(crabKeys)
export const crabArrival=.146
export const crabEntry=impact*Math.hypot(1,1/(halfH*crabArrival))
export const crabPace={enter:.017,leave:0}
// Project the last Cas A dolly onto the new line of sight, in light-years
// and light-years per uncompressed cue second. Rechecked at the handoff.
export const crabDeparture={advance:25.4741928425,speed:7.10298277}
// The final stellar radius is below 2e-16 of this baseline. Store log
// remaining range directly throughout. No subtracting two sky positions.
const length=crabLegLY*lightYear,span=crabKeys.crab-crabKeys.crabFlight
const inbound:Track=[
  [-264,length-crabDeparture.advance*lightYear],[-252,length-146*lightYear],
  [-234,length-557*lightYear],[-215,length-1420*lightYear],
  [-192,length-3350*lightYear],[-166,length-6390*lightYear],
  [-143,length-8850*lightYear],[-127,1200*lightYear],[-111,501*lightYear],
  [-101,213*lightYear],[-91,85*lightYear],[-82,42*lightYear],[-72,23*lightYear],
  [-63,14*lightYear],[-55,7*lightYear],[-50,4*lightYear],[-46,2.22*lightYear],
  [-42,.91*lightYear],[-39,.34*lightYear],[-36,.079*lightYear],[-33,770*AU],
  [-30,50*AU],[-26,1.19*AU],[-21,2.34e6],[-16,52900],[-12,5310],
  [-8,1030],[-4,386],[-2,287],[0,crabEntry]
]
export const crabRanges=inbound.map(([t,km])=>[(t+span)/span,Math.log(length/km)])

// Seconds from arrival. Keep the two resolved full-speed passes and the
// approach on the same clock as the folded radio signal in the score.
export const radioWindows=[[-16,2],[11,21],[143,154]] as const
const [approach,first,second]=radioWindows
// Ease through a few visible turns before and after the first close-up.
// Anchoring the meridian at t=100 preserves the later on-axis passage.
const ramps:Track=[
  [approach[1],4,16],[4,5.5,120],
  [7.5,9.2,16],[9.2,first[0],1],[first[1],22.7,16],[22.7,24,120],
  [31,39,360],[69,78,120],[136,second[0],1],[second[1],162,120]
]
// Integrate each eased change, so a seek recovers the same longitude
// independently of the number of frames rendered since playback started.
function cycles(t:number){
  let sum=t,rate=1
  for(const [a,b,den] of ramps){
    if(t<=a)break
    const x=Math.min(1,(t-a)/(b-a)),next=1/den
    sum+=(next-rate)*((b-a)*x*x*x*(1-.5*x)+Math.max(0,t-b))
    rate=next
  }
  return sum/period
}
const meridian=cycles(100)
export function spinAt(t:number){
  let rate=1
  for(const [a,b,den] of ramps)rate+=(1/den-rate)*smooth(a,b,t)
  const turns=cycles(t)-meridian
  const phase=turns-Math.floor(turns)
  // Suppress the full-frame flare and graph cursor at high frequencies.
  // The cap, beam and field still follow the instantaneous meridian.
  const hz=rate/period
  const fast=smooth(.41,1.8,hz)
  // Only the approach uses a whole-turn exposure. Once the surface
  // resolves, stretch light along the arc behind each magnetic pole.
  const average=fast*(1-smooth(approach[1],4.5,t))
  const blur=(1-average)*(.72*smooth(.38,3.7,hz)+.28*smooth(3.7,pulsar.frequency,hz))
  return {turns,phase,rate,fast,average,blur}
}
