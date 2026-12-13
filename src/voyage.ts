import type {Language} from './language.ts'
import {states,voyagerState,type Body} from './epoch.ts'
import {positions} from './orbits.ts'
import {clamp,halfH,mix,smooth,track,V,type Track} from './math.ts'

import {AU,C,flightEnd,stellarLegs} from './centauri.ts'
export {AU,C}
export const boundaryAU=120
export type Site=Body|'heliosphere'|'voyager'
export const names:Record<Site,string>={
  earth:'地球',moon:'月球',sun:'太阳',mercury:'水星',venus:'金星',mars:'火星',
  vesta:'灶神星',ceres:'谷神星',jupiter:'木星',io:'木卫一',europa:'木卫二',
  saturn:'土星',titan:'土卫六',enceladus:'土卫二',neptune:'海王星',triton:'海卫一',
  uranus:'天王星',pluto:'冥王星',charon:'卡戎',arrokoth:'阿罗科斯',heliosphere:'日球层顶',voyager:'旅行者 1 号'
}
export const siteNames:Record<Language,Record<Site,string>>={
  zh:names,
  en:{
    earth:'Earth',moon:'Moon',sun:'Sun',mercury:'Mercury',venus:'Venus',mars:'Mars',
    vesta:'Vesta',ceres:'Ceres',jupiter:'Jupiter',io:'Io',europa:'Europa',
    saturn:'Saturn',titan:'Titan',enceladus:'Enceladus',neptune:'Neptune',triton:'Triton',
    uranus:'Uranus',pluto:'Pluto',charon:'Charon',arrokoth:'Arrokoth',heliosphere:'Heliopause',voyager:'Voyager 1'
  }
}
// Representative radii for the perspective camera. The irregular bodies use
// approximate radii. Positions, inclinations and separations use the 3-D state.
export const radius:Record<Body,number>={
  earth:6371,moon:1737.4,sun:695700,mercury:2439.4,venus:6051.8,mars:3389.5,
  vesta:262.7,ceres:469.7,jupiter:71492,io:1821.5,europa:1560.8,saturn:60268,
  titan:2574.8,enceladus:252.1,neptune:24764,triton:1353.4,uranus:25559,
  pluto:1188.3,charon:606,arrokoth:17.5
}
// Intersect the outbound ray with the illustrative heliopause. Continuing
// around the Sun on Arrokoth's radius would turn the next leg back inside.
const xyz=(v:readonly number[])=>V(v[0],v[1],v[2])
const outerStart=xyz(states.arrokoth),outward=xyz(voyagerState).sub(outerStart).normalize()
const along=outerStart.dot(outward)
const boundary=outerStart.clone().addScaledVector(outward,
  Math.sqrt(along*along+(boundaryAU*AU)**2-outerStart.lengthSq())-along)
export function locationOf(id:Site){
  if(id==='heliosphere')return boundary.clone()
  return xyz(id==='voyager'?voyagerState:states[id])
}
export const voyagerAU=locationOf('voyager').length()/AU
export const voyagerSpeed=Math.hypot(...voyagerState.slice(3))
export const earthMoon=locationOf('earth').distanceTo(locationOf('moon'))
export const parentBody:Partial<Record<Body,Body>>={
  moon:'earth',io:'jupiter',europa:'jupiter',titan:'saturn',enceladus:'saturn',
  triton:'neptune',charon:'pluto'
}
type Entry=[Body|'heliosphere',Site,number,number,number,Body?]
// Give sustained burns room between the mechanical events. The clock is
// exactly 1x at either end of each window, including every separation.
const climb:[number,number,number][]=[
  [9.15,17.5,28], [20.85,23.24,6], [27.1,29.62,3], [32.35,35.25,3]
]
const sections:Entry[]=[
  ['earth','moon',70.1,79.55,2.5,'earth'],
  ['moon','sun',90.76,103.5,12],
  ['sun','mercury',116.5,126.5,8],
  ['mercury','venus',134.35,144.4,9],
  ['venus','mars',153.2,163.3,9],
  ['mars','vesta',174.33,197.1,16.5],
  ['vesta','ceres',205.6,213.26,11],
  ['ceres','jupiter',221.55,231.75,11],
  ['jupiter','io',246.5,256.7,2,'jupiter'],
  ['io','europa',263.6,272,3,'jupiter'],
  ['europa','saturn',282.4,293.2,13],
  ['saturn','titan',311.75,322.7,3,'saturn'],
  ['titan','enceladus',330.2,339.62,4,'saturn'],
  ['enceladus','neptune',347.7,357.85,15],
  ['neptune','triton',369.5,378.67,2,'neptune'],
  ['triton','uranus',385.7,394.75,16],
  ['uranus','pluto',405.7,414.95,17.5],
  ['pluto','arrokoth',427.1,439,12],
  ['arrokoth','heliosphere',447.8,465.35,19.5],
  ['heliosphere','voyager',470,473,19]
]
// Logarithmic range, in metres, against seconds relative to the start of
// the Voyager chapter. Use this curve for both navigation and the lens.
// Later keys carry the tangent straight into the unhurried tracking shot.
const approach:Track=[
  [-20,boundary.distanceTo(xyz(voyagerState))*1000],[-17,7.35e12],[-14,4.22e12],
  [-12,1.02e12],[-10,1.12e10],[-8,6.3e6],[-6,25200],[-4,1530],
  [-2,238],[0,66],[2,32],[4.5,19.2],[7.5,11.4]
].map(([s,m])=>[s,Math.log(m)])
export const approachMetres=(age:number)=>Math.exp(track(age,approach)[0])
const ease=(x:number)=>x*x*x*(10+x*(-15+6*x))
const logit=(f:number)=>Math.log(f/(1-f))
function standOff(id:Body,t:number){
  const diameter=track(t,positions[id])[2]
  return radius[id]*Math.hypot(1,1/(halfH*diameter))
}
let added=0
function span(a:number,b:number,extra:number){
  const start=a+added
  added+=extra
  const end=b+added
  return {a,b,extra,start,end}
}
const burns=climb.map(([a,b,extra])=>span(a,b,extra))
export const legs=sections.map(([from,to,a,b,extra,host],i)=>{
  const timing=span(a,b,extra)
  // The chart and the chapter title share the same handover instants.
  const lengthSec=timing.end-timing.start
  const clear=timing.end-Math.max(.056*lengthSec,host?1.32:2.03)
  const navigation=[timing.start+.018*lengthSec,timing.start+.107*lengthSec,clear-.074*lengthSec,clear] as const
  const A=locationOf(from),B=locationOf(to),length=A.distanceTo(B)
  // On this date the chord between Titan and Enceladus grazes the main
  // rings. Bow it out in the orbital plane, preserving both endpoints.
  const bow=V()
  if(from==='titan'&&to==='enceladus'){
    const tangent=B.clone().sub(A).normalize()
    bow.copy(A).sub(locationOf('saturn')).projectOnPlane(tangent).setLength(210000)
  }
  const point=(f:number)=>A.clone().lerp(B,f).addScaledVector(bow,4*f*(1-f))
  const clearance=(km:number)=>{
    if(!bow.lengthSq())return km/length
    let lo=0,hi=.5
    for(let j=0;j<40;j++){
      const f=(lo+hi)/2
      if(point(f).distanceTo(A)<km)lo=f
      else hi=f
    }
    return (lo+hi)/2
  }
  // The spacecraft leaves and arrives in orbit, never at a body's centre.
  const first=from==='heliosphere'?0:clearance(standOff(from,a))
  const last=to==='heliosphere'?1:1-clearance(to==='voyager'?approachMetres(2)/1000:standOff(to,b))
  const lo=logit(Math.max(first,1e-12)),hi=logit(Math.min(last,1-1e-8))
  // The last few thousand kilometres dominate the view of tiny Enceladus.
  // Ease past Saturn first, then brake along the same bowed trajectory.
  // Keys are elapsed fraction and log(f / (1-f)), so the chart, range
  // counter and projected disc all follow the same continuous position.
  const path:Track=to==='enceladus'?[
    [0,lo],[.08,-4.63],[.15,-3.2],[.215,-1.68],[.288,-.30],
    [.344,.49],[.406,1.1],[.474,1.74],[.542,2.77],[.61,4.5],
    [.68,5.6],[.78,6.37],[.9,6.94],[1,hi],
    // Tangent only, to match the slow push into the south-pole flyby.
    [1.12,hi+.19]
  ]:[
    [0,lo],[.145,lo*.76-.39],[.34,-1.757],[.5,0],[.66,1.757],[.855,hi*.76+.39],[1,hi]
  ]
  return {i,from,to,...timing,navigation,A,B,length,host,first,last,path,point}
})
export type Leg=typeof legs[number]
export const clockSegments=[...burns,...legs,span(473,475,41)]
export const solarDuration=524+added
export const duration=flightEnd
export const flightPlan=[...legs,...stellarLegs]
export function screenTime(t:number){
  let sec=t
  for(const leg of clockSegments){
    if(t<=leg.a)break
    if(t>=leg.b)sec+=leg.extra
    else{sec+=leg.extra*ease((t-leg.a)/(leg.b-leg.a));break}
  }
  return sec
}
export const orbitStart=screenTime(49)
export const voyagerStart=screenTime(473)-2
export const lookbackStart=screenTime(477)
export function sourceTime(sec:number){
  let t=sec
  for(const leg of clockSegments){
    if(sec<=leg.start)break
    if(sec>=leg.end)t-=leg.extra
    else{
      let lo=0,hi=1
      for(let j=0;j<28;j++){
        const x=(lo+hi)*.5
        if(leg.start+(leg.b-leg.a)*x+leg.extra*ease(x)<sec)lo=x
        else hi=x
      }
      return leg.a+(leg.b-leg.a)*(lo+hi)*.5
    }
  }
  return t
}
export function fraction(leg:Leg,u:number){
  if(u<=0)return leg.first
  if(u>=1)return leg.last
  if(leg.to==='voyager')return 1-approachMetres(leg.start+u*(leg.end-leg.start)-voyagerStart)/(leg.length*1000)
  if(leg.host&&leg.to!=='enceladus')return mix(leg.first,leg.last,leg.host===leg.from?smooth(0,1,u):ease(u))
  const s=1/(1+Math.exp(-track(u,leg.path)[0]))
  // Unlike a small body, the heliopause needs no high-magnification
  // close approach. Keep traversing measurable AU to the crossing.
  if(leg.to==='heliosphere')return mix(s,smooth(.152,1,u),smooth(.151,.31,u))
  return s
}
export function transitAt(sec:number){
  for(const leg of legs){
    if(sec<leg.start)break
    if(sec>leg.end)continue
    const u=clamp((sec-leg.start)/(leg.end-leg.start),0,1)
    const f=fraction(leg,u)
    const position=leg.point(f)
    return {leg,u,f,position,fromKm:position.distanceTo(leg.A),toKm:position.distanceTo(leg.B)}
  }
  return null
}
export type Transit=NonNullable<ReturnType<typeof transitAt>>
// Find the outward passage through the inner belt along the Mars–Vesta line.
const beltLeg=legs.find(l=>l.to==='vesta')!
function beltEntry(){
  let lo=.5,hi=1
  for(let i=0;i<32;i++){
    const x=.5*(lo+hi)
    if(beltLeg.point(fraction(beltLeg,x)).length()<2.1*AU)lo=x
    else hi=x
  }
  return mix(beltLeg.start,beltLeg.end,(lo+hi)*.5)
}
export const beltTime=beltEntry()
export function chapterTime(id:string,nominal:number){
  if(id==='belt')return beltTime
  const leg=legs.find(l=>l.to===(id==='kuiper'?'arrokoth':id))
  if(!leg)return screenTime(nominal)
  if(id==='voyager')return voyagerStart
  if(id==='heliosphere')return leg.end-3.1
  if(id==='vesta')return leg.end-1.8
  return leg.end-(leg.host?1.72:2.28)
}
