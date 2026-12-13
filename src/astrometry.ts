// Distances in km, angles in radians unless a coordinate explicitly uses degrees.
import {rad,V} from './math.ts'

export const AU=149597870.7,C=299792.458,lightYear=C*86400*365.25
const pc=AU*648000/Math.PI
export const proximaLY=1.3012*pc/lightYear
export const binaryLY=pc/.75081/lightYear
export const barnardLY=pc/.5469759/lightYear

// Akeson et al. 2021, Tables 8–9. Propagate the AB barycentre from
// J2019.5 to the J2016 direction published for GJ 699 (González Hernández
// et al. 2024, Table 2). The catalogued RA motion includes cos(dec).
function direction(ra:number,dec:number){
  return V(Math.cos(ra*rad)*Math.cos(dec*rad),Math.sin(ra*rad)*Math.cos(dec*rad),Math.sin(dec*rad))
}
const years=2016-2019.5
const alpha=direction(219.85892215-years*3639.95/(3.6e6*Math.cos(-60.83163195*rad)),
  -60.83163195+years*700.40/3.6e6)
const gj699=direction(269.44850252544,4.73942005111)
// Use fixed distances and a common reference direction. The light time
// is a scale reference, independent of Astra's fictional flight clock.
const start=alpha.clone().multiplyScalar(binaryLY)
const end=gj699.clone().multiplyScalar(barnardLY)
export const barnardLegLY=start.distanceTo(end)
export const barnardTurn=alpha.angleTo(end.clone().sub(start))
export const barnardProperMotion=Math.hypot(-801.551,10362.394)/1000
