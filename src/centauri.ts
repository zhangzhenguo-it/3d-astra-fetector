import {playbackStops,stellarKeyTime,stellarScreenTime} from './stellarClock.ts'
// Measurements and the shared flight clock for the nearest stellar systems.
// Distances are in km. The orbit solution is independent of cinematic
// magnification and of the shortened timescale of the flybys.
import {halfH, mix, rad, smooth, TAU, timeAtRange, track, V, type Track} from './math.ts'
import type {Language} from './language.ts'

import {AU,lightYear,binaryLY,proximaLY,barnardLegLY,siriusLegLY,arcturusLegLY,betelgeuseLegLY,cygnusLegLY,casLegLY,crabLegLY,eagleLegLY,wrLegLY,archesLegLY,eccentricAnomaly} from './astrometry.ts'
import {centreDeparture,centreDurations,centreLegLY,centreRanges,centreStops,centreWindows} from './galactic.ts'
import {archesDeparture,archesRanges,archesStops} from './arches.ts'
import {wrArrival,wrDeparture,wrRanges,wrStops} from './wr104.ts'
import {eagleDeparture,eagleRanges,eagleStops} from './eagle.ts'
import {crabArrival,crabDeparture,crabPace,crabRanges,crabStops,pulsar} from './crab.ts'
import {casArrival,casDeparture,casPace,casStops,cco,neutronArrival,remnant,webKm} from './cassiopeia.ts'
import {approachRates,arrivalImpact,cygnusStops,hde,hdeRadius,pairDiameter,pairGap,shadowImpact,transferStart} from './cygnus.ts'
import {betelgeuse,redDiameter,redPace,redRadius,redStops,orionTurn,swanTurn} from './betelgeuse.ts'
import {arcturus,giantDiameter,giantFirst,giantPace,giantRadius,giantStops} from './arcturus.ts'
import {siriusGap,siriusPace,siriusRadius,siriusStars,siriusStops,type SiriusId} from './sirius.ts'
import {barnardGap,barnardPace,barnardPlanets,barnardStar,barnardStops,type BarnardTarget} from './barnard.ts'
export {AU,C,lightYear,proximaLY,binaryLY,eccentricAnomaly} from './astrometry.ts'
export const centauriKeys={
  crossing:785,deepSpace:798,proximaFlight:800,proxima:850,proximaD:895,proximaB:933,rigil:999,toliman:1043,triad:1067
}
export const stops={...playbackStops(centauriKeys),...barnardStops,...siriusStops,...giantStops,...redStops,...cygnusStops,...casStops,...crabStops,...eagleStops,...wrStops,...archesStops,...centreStops}
export const horizon=stops.crossing
export const flightEnd=stops.finale
export const starIds=['rigil','toliman','proxima'] as const
export const worldIds=['proximaD','proximaB'] as const
export type StarId=typeof starIds[number]
export type ExoId=typeof worldIds[number]
export type Target=StarId|ExoId
export type StellarTarget=Target|BarnardTarget|SiriusId|'arcturus'|'betelgeuse'|'cygnus'|'hde'|'x1'|'cassiopeia'|'neutron'|'crab'|'eagle'|'wr104'|'arches'|'galactic'
export type Origin=StellarTarget|'sol'|'centauri'|'sirius'|'casWeb'
export const targetNames:Record<Language,Record<Origin,string>>={
  zh:{sol:'太阳系',proxima:'比邻星',proximaD:'比邻星 d',proximaB:'比邻星 b',rigil:'南门二 A',toliman:'南门二 B',
    centauri:'南门二',barnard:'巴纳德星',barnardD:'巴纳德星 d',barnardB:'巴纳德星 b',barnardC:'巴纳德星 c',barnardE:'巴纳德星 e',
    siriusA:'天狼星 A',siriusB:'天狼星 B',sirius:'天狼星',arcturus:'大角星',betelgeuse:'参宿四',
    cygnus:'天鹅座 X-1',hde:'HDE 226868',x1:'黑洞',cassiopeia:'仙后座 A',casWeb:'内腔丝网',neutron:'中子星',crab:'蟹状星云脉冲星',eagle:'鹰状星云',wr104:'WR 104',arches:'拱门星团',galactic:'银心云带'},
  en:{sol:'Sun',proxima:'Proxima',proximaD:'Proxima d',proximaB:'Proxima b',rigil:'α Cen A',toliman:'α Cen B',
    centauri:'α Centauri',barnard:'Barnard’s Star',barnardD:'Barnard d',barnardB:'Barnard b',barnardC:'Barnard c',barnardE:'Barnard e',
    siriusA:'Sirius A',siriusB:'Sirius B',sirius:'Sirius',arcturus:'Arcturus',betelgeuse:'Betelgeuse',
    cygnus:'Cygnus X-1',hde:'HDE 226868',x1:'Black hole',cassiopeia:'Cassiopeia A',casWeb:'Inner web',neutron:'Neutron star',crab:'Crab Pulsar',eagle:'Eagle Nebula',wr104:'WR 104',arches:'Arches Cluster',galactic:'CMZ'}
}
// Akeson et al. (2021), Tables 8 and 10. Eccentric anomaly from mean
// anomaly. Both the plotted binary and the route use this same solution.
export const binary={
  a:17.493/.75081,e:.51947,years:79.762,
  phase:TAU*((2026+346/365-1955.564)/79.762-1)
}
const starOrbit={a:8200,e:.497,phase:TAU*(-278/511)}
const separation=({a,e,phase}:typeof starOrbit)=>a*(1-e*Math.cos(eccentricAnomaly(phase,e)))
export const separationAB=separation(binary)
export const separationC=separation(starOrbit)
// Components of the AB barycenter relative to the Sun–Proxima line.
// The three sides of the triangle determine its opening on approach.
const sunC=proximaLY*lightYear,sunAB=binaryLY*lightYear
const abAlong=(sunAB**2+sunC**2-(separationC*AU)**2)/(2*sunC)
const abAcross=Math.sqrt(sunAB**2-abAlong**2)
export const binaryBearing=(fromSun:number)=>Math.atan2(abAcross,abAlong-fromSun)
export const stars={
  rigil:{mass:1.0788,radius:1.2175,spectral:'G2 V',luminosity:1.5059},
  toliman:{mass:.9092,radius:.8591,spectral:'K1 V',luminosity:.4981},
  proxima:{mass:.1221,radius:.1542,spectral:'M5.5 V',luminosity:.00151},
  barnard:barnardStar,...siriusStars,arcturus,betelgeuse,hde
}
// NIRPS 2025. RV gives m sin i, not a measured mass or a radius. The
// last value is a framing assumption used only for the rendered sphere.
export const planets={
  proximaD:{axis:.02881,days:5.12338,minimum:.260,rvCms:39.2,modelRadius:4200},
  proximaB:{axis:.04848,days:11.18465,minimum:1.055,rvCms:122.6,modelRadius:6500},
  ...barnardPlanets
}
export const radii:Record<StellarTarget,number>={
  ...siriusRadius,arcturus:giantRadius,betelgeuse:redRadius,hde:hdeRadius,cygnus:hdeRadius,x1:shadowImpact,
  cassiopeia:remnant.shell*lightYear,neutron:cco.impact,crab:pulsar.impact,eagle:0,wr104:0,arches:0,galactic:0,
  proxima:695700*stars.proxima.radius,rigil:695700*stars.rigil.radius,toliman:695700*stars.toliman.radius,
  proximaB:planets.proximaB.modelRadius,
  barnard:695700*stars.barnard.radius,barnardD:planets.barnardD.modelRadius,barnardB:planets.barnardB.modelRadius,
  barnardC:planets.barnardC.modelRadius,barnardE:planets.barnardE.modelRadius,proximaD:planets.proximaD.modelRadius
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
const distanceForDisc=(id:StellarTarget,diameter:number)=>id==='wr104'?wrArrival:id==='eagle'||id==='arches'||id==='galactic'?AU:radii[id]*Math.hypot(1,1/(halfH*diameter))
export const discAtRange=(id:StellarTarget,km:number)=>1/(halfH*Math.sqrt(Math.max(1e-6,(km/radii[id])**2-1)))

const pace:Partial<Record<Origin,{enter:number,leave:number}>>={...barnardPace,...siriusPace,arcturus:giantPace,betelgeuse:redPace,...approachRates,...casPace,crab:crabPace}
// d = 1 / (halfH * sqrt((range / radius)^2 - 1)). Convert the desired
// disc velocity to a log-range velocity, then to log-odds per unit leg.
// Departure range grows with the fraction, arrival range with its complement.
export function logRangeRate(d:number,speed:number){
  return -speed/(d*(1+(d*halfH)**2))
}

// The end and start of adjacent observation shots share the same angular
// diameter as the magnification model. The short-range flybys only begin
// after the scale chart has receded.
function leg(from:Origin,to:StellarTarget,start:number,length:number,exit:number,enter:number,simulation=false){
  const end=stops[to]
  const departure=to==='galactic'?centreDeparture:to==='arches'?archesDeparture:to==='wr104'?wrDeparture:to==='eagle'?eagleDeparture:to==='crab'?crabDeparture:null
  const turn=from==='arcturus'?orionTurn:from==='betelgeuse'?swanTurn:null
  const first=turn?turn.advance*lightYear/length:departure?departure.advance*lightYear/length:from==='cygnus'?casDeparture.advance/casLegLY:from==='casWeb'?0:from==='sirius'?giantFirst:from==='hde'?1-transferStart:
    (from==='sol'||from==='centauri'||!exit?173*AU:distanceForDisc(from,exit))/length
  const last=1-distanceForDisc(to,enter)/length
  const logit=(x:number)=>Math.log(x/(1-x))
  // The last approach spans over ten decades. Evaluate it directly in
  // log-range, avoiding a subtraction from unity at a 300 km baseline.
  const lo=first?logit(first):0,hi=to==='neutron'?Math.log(length/distanceForDisc(to,enter)):logit(last)
  // Spend time both at cruising speed and resolving the final few radii.
  // The odds domain keeps sub-AU targets continuous across light-years.
  // Hold a broad, almost linear middle on the longest leg. The first
  // turn and the final approach get their own decades of range.
  const path:Track=to==='galactic'?centreRanges:to==='arches'?archesRanges:to==='wr104'?wrRanges:to==='eagle'?eagleRanges:to==='crab'?crabRanges:to==='cassiopeia'?[
    [0,lo],[.048,-9.6],[.105,-6.82],[.17,-4.27],[.26,logit(.096)],
    [.387,logit(.33)],[.513,logit(.618)],[.62,logit(.824)],
    [.737,logit(.929)],[.838,3.25],[.922,3.735],[.968,4.02],[1,hi]
  ]:to==='neutron'?[
    [0,0],[.095,.67],[.19,2.46],[.285,5.33],[.405,9.62],[.525,14.21],
    [.64,18.33],[.735,20.68],[.835,22.33],[.922,23.38],[.97,23.8],[1,hi]
  ]:to==='betelgeuse'?[
    [0,lo],[.057,-7.07],[.128,-4.46],[.215,logit(.092)],[.342,logit(.364)],
    [.49,logit(.718)],[.608,logit(.927)],[.68,logit(.985)],[.763,7.27],
    [.835,10.45],[.894,12.58],[.95,13.72],[1,hi]
  ]:to==='cygnus'?[
    [0,lo],[.06,-6.9],[.13,-4.8],[.21,logit(.071)],[.32,logit(.28)],
    [.45,logit(.58)],[.57,logit(.846)],[.65,logit(.97)],[.73,6.87],
    [.794,10.1],[.86,13.94],[.92,16.59],[.966,18.59],[1,hi]
  ]:to==='x1'?[
    [0,lo],[.14,.71],[.26,1.61],[.4,2.93],[.55,4.79],
    [.69,6.57],[.82,8.02],[.925,9],[1,hi]
  ]:to==='arcturus'?[
    [0,lo],[.125,logit(.018)],[.21,logit(.068)],[.29,logit(.181)],
    [.42,logit(.464)],[.54,logit(.74)],[.625,logit(.913)],
    [.70,logit(.986)],[.77,7.64],[.84,10.99],[.91,13.25],[1,hi]
  ]:[
    [0,lo],[.15,mix(lo,0,.38)],[.34,lo*.105],[.49,0],
    [.62,hi*.11],[.77,hi*.53],[.9,hi*.89],[1,hi]
  ]
  const navigation=[start+.7,start+1.65,end-2.25,end-1.2] as const
  const keyStart=stellarKeyTime(start),seconds=stellarKeyTime(end)-keyStart
  const out=pace[from],into=pace[to]
  const slopes={
    start:departure?[departure.speed*seconds/(length/lightYear-departure.advance)]:from==='casWeb'?[.103*seconds]:from==='cygnus'?[casDeparture.rate*seconds/(1-first)]:turn?[turn.rate*seconds/(1-first)]:from==='hde'?[.063*seconds/first]:
      from==='sirius'?[.316*seconds]:out&&exit?[logRangeRate(exit,out.leave)*seconds/(1-first)]:undefined,
    end:into?[-logRangeRate(enter,into.enter)*seconds/last]:undefined
  }
  return {stellar:true as const,from,to,start,end,length,exit,enter,first,last,path,slopes,keyStart,seconds,navigation,simulation}
}
export const stellarLegs=[
  leg('sol','proxima',stops.proximaFlight,sunC,0,.275),
  leg('proxima','proximaD',stellarScreenTime(879),planets.proximaD.axis*AU,.63,.25),
  leg('proximaD','proximaB',stellarScreenTime(917),localGap,.46,.255,true),
  leg('proximaB','rigil',stellarScreenTime(959),separationC*AU,.48,.292),
  leg('rigil','toliman',stellarScreenTime(1023),separationAB*AU,.56,.31),
  leg('centauri','barnard',stops.transfer,barnardLegLY*lightYear,0,.28),
  leg('barnard','barnardD',stellarScreenTime(1231),barnardGap('barnard','barnardD'),.57,.246),
  leg('barnardD','barnardB',stellarScreenTime(1277),barnardGap('barnardD','barnardB'),.48,.265,true),
  leg('barnardB','barnardC',stellarScreenTime(1322),barnardGap('barnardB','barnardC'),.51,.26,true),
  leg('barnardC','barnardE',stellarScreenTime(1370),barnardGap('barnardC','barnardE'),.52,.248,true),
  leg('barnard','siriusA',stops.siriusFlight,siriusLegLY*lightYear,0,.272),
  leg('siriusA','siriusB',stops.toDwarf,siriusGap,.56,.236),
  leg('sirius','arcturus',stops.arcturusFlight,arcturusLegLY*lightYear,0,giantDiameter),
  leg('arcturus','betelgeuse',stops.betelgeuseFlight,betelgeuseLegLY*lightYear,0,redDiameter),
  leg('betelgeuse','cygnus',stops.cygnusFlight,cygnusLegLY*lightYear,0,pairDiameter),
  leg('hde','x1',stops.x1Flight,pairGap,0,arrivalImpact),
  leg('cygnus','cassiopeia',stops.casFlight,casLegLY*lightYear,0,casArrival),
  leg('casWeb','neutron',stops.neutronFlight,webKm,0,neutronArrival,true),
  leg('cassiopeia','crab',stops.crabFlight,crabLegLY*lightYear,0,crabArrival),
  leg('crab','eagle',stops.eagleFlight,eagleLegLY*lightYear,0,0),
  leg('eagle','wr104',stops.wrFlight,wrLegLY*lightYear,0,0),
  leg('wr104','arches',stops.archesFlight,archesLegLY*lightYear,0,0),
  leg('arches','galactic',stops.centreFlight,centreLegLY*lightYear,0,0,true)
]
export type StellarLeg=typeof stellarLegs[number]
const overview:Partial<Record<StellarTarget,number>>={
  toliman:stops.triad,barnardE:stops.quartet,siriusB:stops.siriusPair,arcturus:stops.arcturus+58,betelgeuse:stops.betelgeuse+31,eagle:stops.eagle+27,wr104:stops.wr104+39,arches:stops.arches+36,galactic:stops.galactic+centreDurations.galactic,
  cygnus:stops.cygnus+25,x1:stops.x1+38,cassiopeia:stops.cassiopeia+31,neutron:stops.neutron+34,crab:stops.crab+31
}
const visits=stellarLegs.map((l,i)=>({
  id:l.to,start:l.end,end:overview[l.to]??stellarLegs[i+1].start,stellar:true as const
}))
export const stellarWindows=[...visits,...centreWindows,
  ...(['betelgeuseCells','betelgeuseBurst','betelgeuseDust','betelgeuseDimming','betelgeuseReturn'] as const).map((id,i)=>({
    id,start:stops[id],end:stops[id]+[32,33,30,33,25][i],stellar:true as const
  })),
  {id:'triad' as const,start:stops.triad,end:stops.triad+13.9,stellar:true as const},
  {id:'quartet' as const,start:stops.quartet,end:stops.quartet+13.9,stellar:true as const},
  {id:'hde' as const,start:stops.hde,end:stops.hde+39,stellar:true as const},
  {id:'cygnusWind' as const,start:stops.cygnusWind,end:stops.cygnusWind+21,stellar:true as const},
  {id:'cygnusLens' as const,start:stops.cygnusLens,end:stops.cygnusLens+31,stellar:true as const},
  {id:'cygnusJets' as const,start:stops.cygnusJets,end:stops.cygnusJets+47,stellar:true as const},
  {id:'casEcho' as const,start:stops.casEcho,end:stops.casEcho+25,stellar:true as const},
  {id:'casShock' as const,start:stops.casShock,end:stops.casShock+33,stellar:true as const},
  {id:'casEjecta' as const,start:stops.casEjecta,end:stops.casEjecta+36,stellar:true as const},
  {id:'casWeb' as const,start:stops.casWeb,end:stops.casWeb+31,stellar:true as const},
  {id:'neutronCarbon' as const,start:stops.neutronCarbon,end:stops.neutronCarbon+34,stellar:true as const},
  {id:'neutronLens' as const,start:stops.neutronLens,end:stops.neutronLens+38,stellar:true as const},
  {id:'crabSpin' as const,start:stops.crabSpin,end:stops.crabSpin+35,stellar:true as const},
  {id:'crabBeam' as const,start:stops.crabBeam,end:stops.crabBeam+39,stellar:true as const},
  {id:'crabSignal' as const,start:stops.crabSignal,end:stops.crabSignal+34,stellar:true as const},
  {id:'crabWind' as const,start:stops.crabWind,end:stops.crabWind+29,stellar:true as const},
  {id:'crabRing' as const,start:stops.crabRing,end:stops.crabRing+37,stellar:true as const},
  {id:'crabWisps' as const,start:stops.crabWisps,end:stops.crabWisps+34,stellar:true as const},
  {id:'crabJets' as const,start:stops.crabJets,end:stops.crabJets+39,stellar:true as const},
  {id:'crabSynchrotron' as const,start:stops.crabSynchrotron,end:stops.crabSynchrotron+33,stellar:true as const},
  {id:'crabFilaments' as const,start:stops.crabFilaments,end:stops.crabFilaments+37,stellar:true as const},
  {id:'crabGuest' as const,start:stops.crabGuest,end:stops.crabGuest+38,stellar:true as const},
  ...(['eagleCluster','eaglePillars','eagleDepth','eagleEdge','eagleEggs','eagleCore','eagleDisk',
    'eagleIgnition','eagleFactory','eagleYoung','eagleJets','eagleShock','eagleVista'] as const).map((id,i)=>({
      id,start:stops[id],end:stops[id]+[29,32,32,32,28,30,36,31,21,31,32,33,37][i],stellar:true as const
    })),
  ...(['wrSpiral','wrCompanion','wrShells','wrPair','wrCarbon','wrOB','wrShock','wrDust','wrTurn','wrTilt','wrVista'] as const).map((id,i)=>({
    id,start:stops[id],end:stops[id]+[39,35,50,46,48,46,45,49,stops.wrTilt-stops.wrTurn,36,48][i],stellar:true as const
  })),
  ...(['archesRim','archesCore','archesF2','archesBlue','archesWolf','archesOrbit','archesFront','archesHot',
    'archesChorus','archesArcs','archesVista'] as const).map((id,i)=>({
    id,start:stops[id],end:stops[id]+[40,44,47,46,49,72,42,45,42,40,44][i],stellar:true as const
  })),
  {id:'siriusPair' as const,start:stops.siriusPair,end:stops.siriusPair+16,stellar:true as const}
].sort((a,b)=>a.start-b.start)
export function stellarTransit(sec:number){
  const leg=stellarLegs.find(l=>sec>=l.start&&sec<=l.end)
  if(!leg)return null
  const u=(stellarKeyTime(sec)-leg.keyStart)/leg.seconds
  const odds=Math.exp(track(u,leg.path,leg.slopes)[0])
  const radial=leg.to==='neutron'||leg.to==='crab'||leg.to==='eagle'||leg.to==='wr104'||leg.to==='arches'||leg.to==='galactic'
  const f=radial?1-1/odds:odds/(1+odds)
  return {leg,u,f,fromKm:f*leg.length,toKm:leg.length/(radial?odds:1+odds),
    surge:smooth(0,.31,u)*smooth(1,.64,u)}
}
export type StellarTransit=NonNullable<ReturnType<typeof stellarTransit>>

// Invert the same decreasing range used by the flight camera and readout.
// Resolve a cue once, so edits to the cruise speed also move the entry point.
export function stellarTimeAtRange(to:StellarTarget,km:number){
  const leg=stellarLegs.find(l=>l.to===to)
  if(!leg)throw new RangeError(`No approach to ${to}`)
  return timeAtRange(leg.start,leg.end,km,t=>stellarTransit(t)!.toKm)
}
