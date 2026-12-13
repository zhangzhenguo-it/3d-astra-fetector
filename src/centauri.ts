// Measurements and the camera clock for the nearest stellar system.
// Distances are in km. The orbit solution is independent of cinematic
// magnification and of the shortened timescale of the flybys.
import {halfH, mix, rad, smooth, TAU, track, V, type Track} from './math.ts'
import type {Language} from './language.ts'

export const AU=149597870.7, C=299792.458, lightYear=C*86400*365.25
const pc=AU*648000/Math.PI
export const horizon=785
export const stops={crossing:horizon,proxima:850,proximaD:895,proximaB:933,rigil:999,toliman:1043,triad:1067,interstellar:1105}
export const flightEnd=stops.interstellar+25
export const starIds=['rigil','toliman','proxima'] as const
export const worldIds=['proximaD','proximaB'] as const
export type StarId=typeof starIds[number]
export type ExoId=typeof worldIds[number]
export type Target=StarId|ExoId
export type Origin=Target|'sol'
export const targetNames:Record<Language,Record<Origin,string>>={
  zh:{sol:'太阳系',proxima:'比邻星',proximaD:'比邻星 d',proximaB:'比邻星 b',rigil:'南门二 A',toliman:'南门二 B'},
  en:{sol:'Sun',proxima:'Proxima',proximaD:'Proxima d',proximaB:'Proxima b',rigil:'α Cen A',toliman:'α Cen B'}
}
// Akeson et al. (2021), Tables 8 and 10. Eccentric anomaly from mean
// anomaly. Both the plotted binary and the route use this same solution.
export function eccentricAnomaly(mean:number,e:number){
  let E=mean
  for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E))
  return E
}
export const binary={
  a:17.493/.75081,e:.51947,years:79.762,
  phase:TAU*((2026+346/365-1955.564)/79.762-1)
}
const starOrbit={a:8200,e:.497,phase:TAU*(-278/511)}
const separation=({a,e,phase}:typeof starOrbit)=>a*(1-e*Math.cos(eccentricAnomaly(phase,e)))
export const separationAB=separation(binary)
export const separationC=separation(starOrbit)
export const proximaLY=1.3012*pc/lightYear
export const binaryLY=pc/.75081/lightYear
// Components of the AB barycenter relative to the Sun–Proxima line.
// The three sides of the triangle determine its opening on approach.
const sunC=proximaLY*lightYear,sunAB=binaryLY*lightYear
const abAlong=(sunAB**2+sunC**2-(separationC*AU)**2)/(2*sunC)
const abAcross=Math.sqrt(sunAB**2-abAlong**2)
export const binaryBearing=(fromSun:number)=>Math.atan2(abAcross,abAlong-fromSun)
export const stars={
  rigil:{mass:1.0788,radius:1.2175,spectral:'G2 V',luminosity:1.5059},
  toliman:{mass:.9092,radius:.8591,spectral:'K1 V',luminosity:.4981},
  proxima:{mass:.1221,radius:.1542,spectral:'M5.5 V',luminosity:.00151}
}
// NIRPS 2025. RV gives m sin i, not a measured mass or a radius. The
// last value is a framing assumption used only for the rendered sphere.
export const planets={
  proximaD:{axis:.02881,days:5.12338,minimum:.260,rvCms:39.2,modelRadius:4200},
  proximaB:{axis:.04848,days:11.18465,minimum:1.055,rvCms:122.6,modelRadius:6500}
}
export const radii:Record<Target,number>={
  proxima:695700*stars.proxima.radius,rigil:695700*stars.rigil.radius,toliman:695700*stars.toliman.radius,
  proximaB:planets.proximaB.modelRadius,proximaD:planets.proximaD.modelRadius
}
// The viewing geometry of the two planets is unconstrained. Use a
// labelled illustration with circular orbits, 44° apart, not a fabricated
// ephemeris. Orient the transfer in the chart's own plane.
const localAngle=44*rad
export const orbitPoints={
  proxima:V(),proximaD:V(planets.proximaD.axis*AU,0,0),
  proximaB:V(Math.cos(localAngle),Math.sin(localAngle),0).multiplyScalar(planets.proximaB.axis*AU)
}
export const localGap=orbitPoints.proximaB.distanceTo(orbitPoints.proximaD)
const distanceForDisc=(id:Target,diameter:number)=>radii[id]*Math.hypot(1,1/(halfH*diameter))
export const discAtRange=(id:Target,km:number)=>1/(halfH*Math.sqrt(Math.max(1e-6,(km/radii[id])**2-1)))

// The end and start of adjacent observation shots share the same angular
// diameter as the magnification model. The short-range flybys only begin
// after the scale chart has receded.
function leg(from:Origin,to:Target,start:number,length:number,exit:number,enter:number,simulation=false){
  const end=stops[to]
  const first=(from==='sol'?173*AU:distanceForDisc(from,exit))/length
  const last=1-distanceForDisc(to,enter)/length
  const logit=(x:number)=>Math.log(x/(1-x))
  const lo=logit(first),hi=logit(last)
  // Spend time both at cruising speed and resolving the final few radii.
  // The odds domain keeps sub-AU targets continuous across light-years.
  const path:Track=[
    [0,lo],[.15,mix(lo,0,.38)],[.34,lo*.105],[.49,0],
    [.62,hi*.11],[.77,hi*.53],[.9,hi*.89],[1,hi]
  ]
  const navigation=[start+.7,start+1.65,end-2.25,end-1.2] as const
  return {stellar:true as const,from,to,start,end,length,exit,enter,first,last,path,navigation,simulation}
}
export const stellarLegs=[
  leg('sol','proxima',800,sunC,0,.275),
  leg('proxima','proximaD',879,planets.proximaD.axis*AU,.63,.25),
  leg('proximaD','proximaB',917,localGap,.46,.255,true),
  leg('proximaB','rigil',959,separationC*AU,.48,.292),
  leg('rigil','toliman',1023,separationAB*AU,.56,.31)
]
export type StellarLeg=typeof stellarLegs[number]
const visits=stellarLegs.map((l,i)=>({
  id:l.to,start:l.end,end:stellarLegs[i+1]?.start??stops.triad,stellar:true as const
}))
export const stellarWindows=[...visits,{
  id:'triad' as const,start:stops.triad,end:stops.triad+13.9,stellar:true as const
}]
export function stellarTransit(sec:number){
  const leg=stellarLegs.find(l=>sec>=l.start&&sec<=l.end)
  if(!leg)return null
  const u=(sec-leg.start)/(leg.end-leg.start)
  const odds=Math.exp(track(u,leg.path)[0])
  const f=odds/(1+odds)
  return {leg,u,f,fromKm:f*leg.length,toKm:leg.length/(1+odds),
    surge:smooth(0,.31,u)*smooth(1,.64,u)}
}
export type StellarTransit=NonNullable<ReturnType<typeof stellarTransit>>
