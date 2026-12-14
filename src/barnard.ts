import {playbackStops} from './stellarClock.ts'
import {AU} from './astrometry.ts'
import {rad,TAU,V} from './math.ts'

// GJ 699. Stellar parameters from González Hernández et al. (2024),
// Table 2. Planet medians from Basant et al. (2025), Table 3. In order
// of increasing semimajor axis, not in order of discovery.
export const barnardStar={mass:.162,radius:.185,spectral:'M3.5 V–M4 V',luminosity:.003558,temperature:3195,rotation:142}
export const barnardWorlds=['barnardD','barnardB','barnardC','barnardE'] as const
export type BarnardWorld=typeof barnardWorlds[number]
export type BarnardTarget=BarnardWorld|'barnard'
export const barnardIds=['barnard',...barnardWorlds] as const
// axis in AU, sidereal period in days, RV lower bound in Earth masses,
// stellar RV semi-amplitude in cm/s. The last two fields are art direction
// for the model, deliberately absent from the observation readouts.
export const barnardPlanets={
  barnardD:{axis:.0188,days:2.3402,minimum:.263,rvCms:42.8,modelRadius:4420,phase:22},
  barnardB:{axis:.0229,days:3.1542,minimum:.299,rvCms:44.0,modelRadius:4600,phase:84},
  barnardC:{axis:.0274,days:4.1244,minimum:.335,rvCms:45.2,modelRadius:4760,phase:151},
  barnardE:{axis:.0381,days:6.7392,minimum:.193,rvCms:22.1,modelRadius:4050,phase:223}
}
// The line of nodes and the true radii are unknown. Use one coplanar,
// circular illustration throughout. The inset and flight freeze day zero.
// In the pullback the four bodies advance at their individual periods.
export function barnardPosition(id:BarnardTarget,day=0){
  if(id==='barnard')return V()
  const p=barnardPlanets[id],theta=p.phase*rad+day*TAU/p.days
  return V(Math.cos(theta),Math.sin(theta),0).multiplyScalar(p.axis*AU)
}
export function barnardGap(from:BarnardTarget,to:BarnardWorld){
  return barnardPosition(from).distanceTo(barnardPosition(to))
}
// Signed apparent diameter velocities in frame heights per second.
// The transfer and the close pass must agree even when their time scales
// differ by orders of magnitude. Framing and portrait compensation follow.
export const barnardPace:Record<BarnardTarget,{enter:number,leave:number}>={
  barnard: {enter:.048,leave:-.088},
  barnardD:{enter:.054,leave:-.144},
  barnardB:{enter:.062,leave:-.153},
  barnardC:{enter:.059,leave:-.148},
  barnardE:{enter:.057,leave:-.114}
}
export const barnardKeys={
  outbound:1105,transfer:1125,barnard:1200,barnardD:1250,barnardB:1295,barnardC:1342,barnardE:1390,
  quartet:1419
}
export const barnardStops=playbackStops(barnardKeys)
