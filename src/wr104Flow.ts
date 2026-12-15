import {TAU,rad,track,V,type Track} from './math.ts'
import {apex,orbitA,orbitB,pitch,projectedB,shockGap,wrCuesAt} from './wr104.ts'

// One illustrative orientation allowed by the spectroscopy and light
// curve. Keep B at its measured sky offset (2016 He I); its depth and
// the position angle of the line of nodes are unknown.
export const inclination=40*rad
const pa=74.8*rad
export const third=V(-Math.sin(pa),Math.cos(pa)*Math.cos(inclination),Math.cos(pa)*Math.sin(inclination)).multiplyScalar(projectedB)
export const coneAngle=19*rad
export const bend=shockGap*1.3
export const pole=V(0,0,1)
export const phaseOrigin=-.31
// Time-lapse in complete orbits. Let the pattern drift slowly on the
// inward passes, reserving a full revolution for the steady tracking shot.
const timeLapse:Track=[
  [-159,-.47],[-59,-.185],[-38,-.128],[-23,-.082],[-12,-.052],[0,0],
  [12,.06],[32,.158],[48,.24],[71,.435],[98,.638],[120,.746],
  [142,.858],[158,.923],[179,.995],[209,1.066],[224,1.126],
  [240,1.253],[260,1.493],[274,1.614],[282,1.639],
  [298,1.654],[320,1.662],[346,1.678],[364,1.69],[387,1.7],[406,1.716],
  [430,1.735],[449,1.753],[458,1.774],[460,1.775],[462,1.7774],
  [480,1.84],[504,1.933],
  [520,2],[536,2.193],[576,2.807],[592,3],
  [612,3.111],[638,3.222],[672,3.434],[700,3.571],[724,3.66]
]
export const turnsAt=(time:number)=>track(time,timeLapse)[0]
export const angleAt=(turns:number)=>phaseOrigin-TAU*turns
export const axisAt=(turns:number)=>V(Math.cos(angleAt(turns)),Math.sin(angleAt(turns)),0)
export function binaryAt(turns:number){
  const axis=axisAt(turns)
  return {axis,wr:axis.clone().multiplyScalar(-orbitA),ob:axis.clone().multiplyScalar(orbitB),
    shock:axis.clone().multiplyScalar(apex)}
}

// A fluid element keeps the azimuth at which it left the bow. Its
// cylindrical radius rounds off near the stagnation point before
// approaching the asymptotic half-angle. Mirrored in wrFlow.glsl.
export function sheetAt(turns:number,distance:number,rim:number){
  const axis=axisAt(turns-distance/pitch)
  const across=Math.sqrt(distance*distance*Math.sin(coneAngle)**2+2*bend*distance)
  const lateral=V(-axis.y,axis.x,0)
  return axis.multiplyScalar(apex+distance*Math.cos(coneAngle))
    .addScaledVector(lateral,across*Math.cos(rim)).addScaledVector(pole,across*Math.sin(rim))
}
export const launchTurn=turnsAt(wrCuesAt.wrDust)
export const trailRim=.73
export const trailDistance=(turns:number)=>Math.max(0,turns-launchTurn)*pitch
export const trailAt=(turns:number)=>sheetAt(turns,trailDistance(turns),trailRim)
