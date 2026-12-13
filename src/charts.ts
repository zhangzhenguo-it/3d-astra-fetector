import {states,type Body} from './epoch.ts'
import {type Leg,type Site,locationOf,parentBody,legs} from './voyage.ts'
import {V,TAU} from './math.ts'

export type XY=[number,number]
export const planets:Body[]=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']
const velocity=(id:Body)=>V(states[id][3],states[id][4],states[id][5])
// Approximate two-body gravitational parameters for the guide ellipses,
// in km³/s². Neither the range readouts nor the markers use fitted orbits.
const mu:Partial<Record<Body,number>>={
  sun:1.3271244004127942e11,earth:398600.435507+4902.800118,
  jupiter:126712764.1,saturn:37940584.8418,neptune:6836527.10058
}

export function orbit(id:Body,center:Body='sun',samples=192){
  const r=locationOf(id).sub(locationOf(center))
  const v=velocity(id).sub(velocity(center))
  const gm=mu[center]!
  const h=r.clone().cross(v)
  const p=h.lengthSq()/gm
  const e=v.clone().cross(h).divideScalar(gm).sub(r.clone().normalize())
  const ecc=e.length(),a=e.normalize(),b=h.normalize().cross(a)
  return Array.from({length:samples},(_,j)=>{
    const theta=TAU*j/samples,co=Math.cos(theta)
    return a.clone().multiplyScalar(co).addScaledVector(b,Math.sin(theta)).multiplyScalar(p/(1+ecc*co))
  })
}

// Orient a local chart in the encounter moon's orbital plane. For regular
// interplanetary legs preserve ecliptic X/Y with +Y at the top. A moon travels
// with its planet around the Sun, not on a Kepler ellipse derived from its
// combined orbital and heliocentric velocity.
function makeChart(l:Leg){
  const center=l.host??'sun',c=locationOf(center)
  const normal=V(0,0,1),x=V(1,0,0)
  if(l.host){
    const id=(l.from===center?l.to:l.from) as Body
    normal.copy(locationOf(id)).sub(c).cross(velocity(id).sub(velocity(center))).normalize()
    x.projectOnPlane(normal).normalize()
  }
  // Voyager is well above the ecliptic. Show a section through the Sun
  // and the whole outbound line so 120 AU projects onto the boundary.
  const outer=l.from==='heliosphere'||l.to==='heliosphere'
  if(outer){
    normal.copy(locationOf('arrokoth')).cross(locationOf('voyager')).normalize()
    if(normal.z<0)normal.negate()
    x.projectOnPlane(normal).normalize()
  }
  const y=normal.clone().cross(x)
  const span=Math.max(l.A.distanceTo(c),l.B.distanceTo(c)),scale=88/span
  const plot=(p:ReturnType<typeof V>):XY=>[p.dot(x)*scale,-p.dot(y)*scale]
  const project=(p:ReturnType<typeof V>)=>plot(p.clone().sub(c))
  const view=(id:Site)=>project(locationOf(id))
  const primary=(id:Site)=>l.host||id==='heliosphere'||id==='voyager'?id:parentBody[id]??id
  const startKey=primary(l.from),endKey=primary(l.to)
  const candidates=new Set<Site>([...(l.host?[]:[...planets,'pluto' as const]),startKey,endKey])
  const paths: {points:XY[],body:XY,selected:boolean}[]=[]
  for(const id of candidates){
    if(id===center||id==='heliosphere'||id==='voyager')continue
    const d=locationOf(id).distanceTo(c)
    const selected=id===startKey||id===endKey
    if(!selected&&(d>span*1.06||d<span*.058))continue
    paths.push({points:orbit(id,center).map(plot),body:view(id),selected})
  }
  const route=Array.from({length:73},(_,i)=>project(l.point(i/72)))
  return {paths,route,project,center,start:view(l.from),end:view(l.to),span,scale,outer}
}
export const charts=legs.map(makeChart)
