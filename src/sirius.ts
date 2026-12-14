import {playbackStops} from './stellarClock.ts'
// Bond et al. (2017), Tables 4–6 and §§7–8. The camera and navigation
// chart both use the instantaneous 3-D separation, never the semimajor axis.
import {AU,C,eccentricAnomaly,siriusParallax,skyPositions} from './astrometry.ts'
import {rad,TAU} from './math.ts'

export const siriusStars={
  siriusA:{mass:2.063,radius:1.7144,luminosity:24.74,temperature:9845,spectral:'A0mA1 Va'},
  siriusB:{mass:1.018,radius:.008098,luminosity:.02448,temperature:25369,spectral:'DA2'}
}
export type SiriusId=keyof typeof siriusStars
export const siriusOrbit={
  a:7.4957/siriusParallax,e:.59142,years:50.1284,
  phase:TAU*(2026+346/365-1994.5715)/50.1284,
  ascending:45.400*rad,inclination:136.336*rad,periapsis:149.161*rad
}
const {a,e,phase,ascending,inclination,periapsis}=siriusOrbit
const E=eccentricAnomaly(phase,e)
const along=a*(Math.cos(E)-e),across=a*Math.sqrt(1-e*e)*Math.sin(E)
const node=along*Math.cos(periapsis)-across*Math.sin(periapsis)
const side=along*Math.sin(periapsis)+across*Math.cos(periapsis)
// Position angles run from North through East. Positive line-of-sight
// displacement is away from Earth. Rotate this whole basis with the sky.
const {north,east,away}=skyPositions
export const siriusOffset=north.clone().multiplyScalar(node*Math.cos(ascending)-side*Math.sin(ascending)*Math.cos(inclination))
  .addScaledVector(east,node*Math.sin(ascending)+side*Math.cos(ascending)*Math.cos(inclination))
  .addScaledVector(away,side*Math.sin(inclination)).multiplyScalar(AU)
export const siriusGap=siriusOffset.length()
export const siriusRadius={siriusA:695700*siriusStars.siriusA.radius,siriusB:695700*siriusStars.siriusB.radius}
export const dwarfDensity=1.988e30*siriusStars.siriusB.mass/(4*Math.PI/3*(siriusRadius.siriusB*1000)**3)
export const dwarfRedshift=80.65 // km/s equivalent, Joyce et al. (2018)
export const siriusKeys={
  toSirius:1450,siriusFlight:1475,siriusA:1575,toDwarf:1617,siriusB:1665,
  siriusPair:1705,siriusLookback:1722,alignment:1737,toArcturus:1755,arcturusFlight:1778
}
export const siriusStops=playbackStops(siriusKeys)
export const siriusExit={distanceAU:6000,angle:-.469}
export const siriusPace={siriusA:{enter:.044,leave:-.079},siriusB:{enter:.039,leave:-.071}}

// Looking back from the far side of B. A finite, limb-darkened emitter
// on the source plane, an opaque foreground star and a thin weak lens.
// 4GM/c² in km using the IAU nominal solar mass parameter.
const deflection=4*1.3271244e11*siriusStars.siriusB.mass/(C*C)
export function lensScales(distance:number){
  const source=distance+siriusGap
  const einstein=Math.sqrt(deflection*siriusGap/(distance*source))
  return {einstein,sourceRadius:siriusRadius.siriusA/(source*einstein),
    lensRadius:siriusRadius.siriusB/(distance*einstein)}
}
