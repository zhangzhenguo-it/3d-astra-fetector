import {AU,centrePc} from './astrometry.ts'
import {mu,rgAU,s301PeriTime} from './galactic.ts'
import {rad,TAU,track,V} from './math.ts'

// Local survey frame, in AU. At the reference view +x is west, +y
// north and +z toward the observer. Rotate the whole group together
// for the tracking shot. The inclinations and relative nodes survive.
function orbit(name:string,arcsec:number,e:number,i:number,node:number,argument:number,peri:number){
  const a=arcsec*centrePc
  const years=TAU*Math.sqrt((a*AU)**3/mu)/(86400*365.25)
  const n=node*rad,beta=i*rad
  const u=V(-Math.sin(n),Math.cos(n),0)
  const v=V(-Math.cos(n)*Math.cos(beta),-Math.sin(n)*Math.cos(beta),-Math.sin(beta))
  const step=6*Math.PI*rgAU/(a*(1-e*e))
  return {name,a,e,i,node,argument,peri,years,u,v,step}
}
// GRAVITY Collaboration, A&A 657 L12 (2022), Table B.1. Use one
// four-star solution, including its common mass and distance.
export const sOrbits=[
  orbit('S2',.12495,.88441,134.70,228.19,66.25,2018.3789),
  orbit('S29',.3975,.9693,144.37,7,205.79,2021.4104),
  orbit('S38',.14254,.8145,166.65,109.45,27.17,2022.7044),
  orbit('S55',.10440,.7267,158.52,314.94,322.78,2021.6940),
  // GRAVITY+ (2026), Extended Data Table 2, solution 2. The
  // line-of-sight orientation is still ambiguous for this faint star.
  orbit('S301',.083,.9824,122.84,256.9,115.1,2023.125)
]
export const [s2,s29,,,s301]=sOrbits
// A fainter moving population around the five guide stars. Adopt
// angular elements, pericentre epochs, K magnitudes and spectral classes
// from Gillessen et al. (2017), Table 3. Recompute each period for the
// same potential and distance as the five guides.
const neighbour=(name:string,a:number,e:number,i:number,node:number,w:number,year:number,mag:number,late=false)=>
  ({...orbit(name,a,e,i,node,w,year),late,mag})
export const neighbours=[
  neighbour('S1',0.595,0.556,119.14,342.04,122.3,2001.8,14.7),
  neighbour('S4',0.357,0.3905,80.33,258.84,290.8,1957.4,14.4),
  neighbour('S6',0.6574,0.84,87.24,85.07,116.23,2108.61,15.4),
  neighbour('S8',0.4047,0.8031,74.37,315.43,346.7,1983.64,14.5),
  neighbour('S9',0.2724,0.644,82.41,156.6,150.6,1976.71,15.1),
  neighbour('S12',0.2987,0.8883,33.56,230.1,317.9,1995.59,15.5),
  neighbour('S13',0.2641,0.425,24.7,74.5,245.2,2004.86,15.8),
  neighbour('S14',0.2863,0.9761,100.59,226.38,334.59,2000.12,15.7),
  neighbour('S17',0.3559,0.397,96.83,191.62,326,1991.19,15.3,true),
  neighbour('S18',0.2379,0.471,110.67,49.11,349.46,1993.86,16.7),
  neighbour('S19',0.52,0.75,71.96,344.6,155.2,2005.39,16),
  neighbour('S21',0.219,0.764,58.8,259.64,166.4,2027.4,16.9,true),
  neighbour('S23',0.253,0.56,48,249,39,2024.7,17.8),
  neighbour('S24',0.944,0.897,103.67,7.93,290,2024.5,15.6,true),
  neighbour('S31',0.449,0.5497,109.03,137.16,308,2018.07,15.7),
  neighbour('S39',0.37,0.9236,89.36,159.03,23.3,2000.06,16.8),
  neighbour('S60',0.3877,0.7179,126.87,170.54,29.37,2023.89,16.3),
  neighbour('S175',0.414,0.9867,88.53,326.83,68.52,2009.51,17.5)
]
export const stellarOrbits=[...sOrbits,...neighbours]
const lastTurn=s301.peri+s301.years-s2.peri
export type StarOrbit=typeof s2
// A monotone time-lapse. Run from apocentre to apocentre, slowing
// the film clock near the two fast turns, never reversing the orbit.
const date=[
  [614,-31],[650,-23],[670,-17],[690,-12],[708,-s2.years/2],
  [719,-4.5],[725,-1.86],[731,-.47],[736,-.108],[740,0],[744,.108],
  [749,.47],[754,1.79],[758,2.87],[762,s29.peri-s2.peri],[766,3.34],
  [769,5.61],[772,s2.years/2],[780,11.13],
  [785,lastTurn-.437],[789,lastTurn-.079],[793,lastTurn-.012],[796,lastTurn-.0025],
  [s301PeriTime,lastTurn],[800,lastTurn+.0025],[803,lastTurn+.012],[807,lastTurn+.061],
  [812,lastTurn+.224],[823,lastTurn+.427],[837,lastTurn+.44]
]
export function orbitYear(t:number){
  return s2.peri+track(t,date)[0]+Math.max(0,t-837)/525960
}
export function starAt(s:StarOrbit,year:number){
  const revolutions=(year-s.peri)/s.years
  const laps=Math.floor(revolutions+.5),mean=(revolutions-laps)*TAU
  // S29 and S301 (e > .96) need a high-e starter near pericentre.
  let E=mean+.85*s.e*Math.sign(Math.sin(mean))
  for(let j=0;j<10;j++)E-=(E-s.e*Math.sin(E)-mean)/(1-s.e*Math.cos(E))
  const x=s.a*(Math.cos(E)-s.e),y=s.a*Math.sqrt(1-s.e*s.e)*Math.sin(E)
  const radius=s.a*(1-s.e*Math.cos(E))
  const speed=Math.sqrt(mu/AU*(2/radius-1/s.a))
  // First-order Schwarzschild apsidal advance. Use unwrapped true
  // anomaly, so the advance is continuous at apocentre.
  const angle=Math.atan2(y,x)+laps*TAU
  const w=s.argument*rad+s.step*(angle/TAU),c=Math.cos(w),b=Math.sin(w)
  const position=s.u.clone().multiplyScalar(c*x-b*y).addScaledVector(s.v,b*x+c*y)
  // Gravitational contribution alone, for light received at infinity.
  const redshift=1/Math.sqrt(1-2*rgAU/radius)-1
  return {position,speed,radius,angle,year,redshift}
}
export const s2Axis=s2.u.clone().multiplyScalar(Math.cos(s2.argument*rad)).addScaledVector(s2.v,Math.sin(s2.argument*rad))
export const s2Cross=s2.u.clone().multiplyScalar(-Math.sin(s2.argument*rad)).addScaledVector(s2.v,Math.cos(s2.argument*rad))
export const s2Pole=s2Axis.clone().cross(s2Cross)
