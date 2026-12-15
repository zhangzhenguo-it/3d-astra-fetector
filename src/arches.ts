import {AU,archesLegLY,lightYear,eccentricAnomaly} from './astrometry.ts'
import {rad,TAU,track,V} from './math.ts'
import {playbackStops} from './stellarClock.ts'

// All times here are measured from the near-side survey mark. Only the
// incoming crossing uses the retimed flight clock.
export const archesCuesAt={
  arches:0,archesRim:46,archesCore:100,archesF2:162,archesBlue:224,
  archesWolf:282,archesOrbit:344,archesFront:416,archesHot:470,
  archesChorus:532,archesArcs:590,archesVista:644,toGalactic:706
} as const
const times=Object.fromEntries(Object.entries(archesCuesAt).map(([k,t])=>[k,5806+t])) as Record<keyof typeof archesCuesAt,number>
export const archesKeys={archesFlight:5468,...times}
export const archesStops=playbackStops(archesKeys)
// Anchor the last outward dolly and the next leg to the same viewpoint.
export const archesExit={r:76,az:246,el:0,north:.57}
export const archesDeparture={advance:68,speed:19}
const span=archesKeys.arches-archesKeys.archesFlight,au=AU/lightYear
export const archesRanges=[
  [-span,archesLegLY-archesDeparture.advance],[-323,16105],[-305,15100],
  [-278,13755],[-252,12310],[-206,9640],[-177,7730],[-155,6100],
  [-131,4390],[-111,3080],[-97,2180],[-80,1280],[-65,590],[-51,215],
  [-44,109],[-38,54],[-33,25],[-28,9.3],[-24,2.8],[-20,.53],
  [-17,.067],[-14,760*au],[-10,50*au],[-6,9.6*au],[-3,3*au],[0,au]
].map(([t,d])=>[(t+span)/span,Math.log(archesLegLY/d)])

// F2: Lohr et al. 2018, Tables 4 and 5. Distances in the binary frame
// are AU. A is the H-bearing WN primary. B is an O hypergiant.
// The secondary wind's terminal velocity was assumed in the analysis.
export const f2Period=10.483,f2E=.075,f2Inclination=67*rad
const solar=695700/AU
export const f2Semi=105*solar
export const f2A={solarMass:82,solarRadius:40.1,solarPower:10**6.27,temperature:34100,speed:1325,spectral:'WN8–9h'}
export const f2B={solarMass:60,solarRadius:34.6,solarPower:10**6.13,temperature:33800,speed:2200,spectral:'O5–6 Ia+'}
export const radiusA=f2A.solarRadius*solar,radiusB=f2B.solarRadius*solar
export const orbitStart=archesCuesAt.archesOrbit
export const orbitDuration=archesCuesAt.archesFront-orbitStart
// A slow close pass gives way to one complete orbit in 72 s. Hold
// the initial and final orbital rates equal across that whole shot.
const phase=[
  [0,-.66],[162,-.33],[222,-.202],[282,-.136],[316,-.099],
  [332,-.073],[orbitStart-3,-3/orbitDuration],[orbitStart,0],[archesCuesAt.archesFront,1],[archesCuesAt.archesFront+3,1+3/orbitDuration],[437,1.091],
  [470,1.118],[532,1.29],[620,1.69],[730,2.05]
]
export function f2Turns(t:number){return track(t,phase)[0]}
export function f2At(t:number){
  const turns=f2Turns(t)
  const E=eccentricAnomaly(TAU*turns,f2E)
  const line=V(Math.cos(E)-f2E,Math.sin(E)*Math.sqrt(1-f2E*f2E),0)
    .multiplyScalar(f2Semi).applyAxisAngle(V(0,0,1),Math.PI/4)
  const separation=line.length(),axis=line.clone().normalize()
  const a=line.clone().multiplyScalar(-f2B.solarMass/(f2A.solarMass+f2B.solarMass))
  const b=a.clone().add(line)
  // These nearly touching stars are still accelerating their winds
  // in the gap. Illustrate a front in the gap, not a terminal-speed fit.
  const gap=separation-radiusA-radiusB
  const shock=a.clone().addScaledVector(axis,radiusA+.61*gap)
  return {turns,a,b,axis,shock,separation,gap}
}

// Light reaching a distant observer on Earth's line of sight. Project
// the orbit before intersecting the discs. This illustrative bolometric
// curve uses uniform surfaces and mean radii, without wind emission.
export function f2Light(t:number){
  const {a,b}=f2At(t)
  const d=Math.hypot(b.x-a.x,(b.y-a.y)*Math.cos(f2Inclination))
  if(d>=radiusA+radiusB)return 1
  const segment=(r:number,s:number)=>{
    const x=Math.min(1,Math.max(-1,(d*d+r*r-s*s)/(2*d*r)))
    return r*r*(Math.acos(x)-x*Math.sqrt(1-x*x))
  }
  const area=segment(radiusA,radiusB)+segment(radiusB,radiusA)
  const behind=b.y>a.y?f2A:f2B,r=behind===f2A?radiusA:radiusB
  return 1-area/(Math.PI*r*r)*behind.solarPower/(f2A.solarPower+f2B.solarPower)
}
