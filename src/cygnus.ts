import {C} from './astrometry.ts'
import {halfH,rad,TAU,track,V,type Track} from './math.ts'
import {playbackStops} from './stellarClock.ts'
import {criticalImpact} from './cygnusGravity.ts'

// The medians of the dynamical solution need not obey Kepler's law
// exactly as a set. Use its masses and period to close the circular orbit.
const solarGM=1.3271244e11 // km³/s²
const solarRadius=695700
export const hde={
  mass:40.6,radius:22.3,temperature:31100,luminosity:4.3e5,spectral:'O9.7 Iab'
}
export const hdeRadius=hde.radius*solarRadius
export const cygnus={
  mass:21.2,period:5.599829,jetBeta:.68,jetTilt:5.2
}
export const gravityRadius=cygnus.mass*solarGM/(C*C)
export const pairMass=hde.mass+cygnus.mass
export const pairGap=Math.cbrt(solarGM*pairMass*(cygnus.period*86400/TAU)**2)
export const massFraction=cygnus.mass/pairMass
export const jetSpeed=C*cygnus.jetBeta
export const jetPitch=jetSpeed*cygnus.period*86400/pairGap
export const pairRadii=pairGap/gravityRadius
export const shadowImpact=criticalImpact*gravityRadius
// Times relative to acquisition of the whole binary. Only the long
// crossing is compressed. Each local survey keeps its own time scale.
export const cygnusKeys={
  cygnusFlight:1944,cygnus:2113,hde:2149,cygnusWind:2199,x1Flight:2225,
  x1:2264,cygnusLens:2307,cygnusJets:2357,toCassiopeia:2413
}
export const cygnusStops=playbackStops(cygnusKeys)
export const pairDiameter=.176
export const arrivalGap=hdeRadius/pairGap*Math.hypot(1,1/(halfH*pairDiameter))
export const arrivalImpact=.132
export const arrivalR=criticalImpact*Math.hypot(1,1/(halfH*arrivalImpact))
export const transferStart=.54
export const approachRates={cygnus:{enter:.016,leave:0},x1:{enter:.015,leave:0}}

// The co-rotating frame has its origin at HDE and its X axis through X-1.
// The clock makes a complete revolution in the first 36 seconds, then
// slows as the observation scale changes from days to milliseconds.
const revolution:Track=[
  [-169,-8],[-24,-4],[-8,-2],[0,0],[6,31],[30,323],[36,360],[48,380],
  [90,435],[112,462],[135,471],[151,472],[244,472.02],[262,474],[276,492],
  [285,536],[300,710],[324,825]
]
export const phaseAt=(t:number)=>rad*track(t,revolution)[0]
const tracking:Track=[[0,0],[6,31],[30,323],[37,360]]
// Once the windings of the jets fit in frame, let the orbit continue
// beneath the camera. The same slope at the join removes the inertial
// sky's otherwise very fast rotation on the long pullback.
const departure:Track=[[276,492],[281,503],[288,509],[300,513],[324,516]]
const departureRate={start:[2/(14/18+9/44)]}
// Azimuth in the rotating frame and elevation above the orbital plane.
// Both the tracking camera and the transfer inset use this direction.
const bearing:Track=[
  [0,0,62.5],[9,5,55],[26,15,41],[36,21,34],
  [45,37,27],[53,63,19],[62,93,14],[73,122,25],[81,147,36],
  [88,171,28],[96,191,19],[105,215,13],[112,232,17.6],
  [121,250,29],[130,273,44],[140,304,33],[151,339,17],
  [161,365,5],[171,392,24],[182,411,42],[193,422,8],
  [203,428,1],[212,436,.5],[221,449,2.6],[230,463,12],
  [239,484,41],[248,511,62],[258,544,37],[269,576,18],
  [278,588,12],[290,595,9],[300,599,15],[324,615,34]
]
export function orbitView(t:number){
  const [a,e]=track(t,bearing)
  // During the establishing shot keep the camera nearly inertial as
  // both masses revolve. Later the camera tracks the line of centres.
  const untrack=t>276?phaseAt(t)-rad*track(t,departure,departureRate)[0]:0
  const az=rad*(a-track(t,tracking)[0])-untrack
  const el=e*rad,c=Math.cos(el)
  const eye=V(Math.sin(az)*c,-Math.cos(az)*c,Math.sin(el))
  const right=V(Math.cos(az),Math.sin(az),0)
  return {eye,right,up:V().crossVectors(eye,right)}
}

// Roche equipotential for the synchronously rotating donor. The origin
// is the donor's centre, +X faces the black hole, +Z is the orbital pole.
// Positions in units of separation, potential in GM_total / separation.
const mu=massFraction
export function rochePotential(x:number,y:number,z:number){
  return -(1-mu)/Math.sqrt(x*x+y*y+z*z)-mu/Math.sqrt((x-1)**2+y*y+z*z)
    -.5*((x-mu)**2+y*y)
}
export function gravityNormal(x:number,y:number,z:number){
  const h=(1-mu)/(x*x+y*y+z*z)**1.5
  const b=mu/((x-1)**2+y*y+z*z)**1.5
  return V(h*x+b*(x-1)-(x-mu),(h+b-1)*y,(h+b)*z)
}
function bisect(lo:number,hi:number,under:(t:number)=>boolean,n:number){
  for(let i=0;i<n;i++){
    const mid=(lo+hi)*.5
    if(under(mid))lo=mid
    else hi=mid
  }
  return (lo+hi)*.5
}
export const innerLagrange=bisect(.1,.9,x=>gravityNormal(x,0,0).x>0,48)
function surfaceRadius(potential:number,x:number,y:number,z:number,iterations:number){
  // The connected surface lies inward of the inner saddle on every ray.
  let lo=0,hi=innerLagrange
  for(let i=0;i<iterations;i++){
    const r=(lo+hi)*.5
    if(rochePotential(x*r,y*r,z*r)<potential)lo=r
    else hi=r
  }
  return (lo+hi)*.5
}

// Fit the enclosed volume, not the polar or substellar radius, to the
// spectroscopic radius. Only solve once when the system is first loaded.
let level:number|undefined
export function donorSurface(){
  if(level===undefined){
    const n=768
    const samples=Array.from({length:n},(_,i)=>{
      const z=1-(i+.5)*2/n,r=Math.sqrt(1-z*z),a=2.399963229728653*i
      return V(Math.cos(a)*r,Math.sin(a)*r,z)
    })
    level=bisect(-3,rochePotential(innerLagrange,0,0)-1e-6,p=>{
      let total=0
      for(const v of samples)total+=surfaceRadius(p,v.x,v.y,v.z,20)**3
      return total<n*(hdeRadius/pairGap)**3
    },22)
  }
  const potential=level
  return (x:number,y:number,z:number)=>surfaceRadius(potential,x,y,z,24)
}
