// Orthographic scales for the inset, independent of the film's lenses.
// In the local views the same scale applies to both coordinates. Distances
// along the dashed route therefore agree with the changing range.
import {AU,binary,eccentricAnomaly,lightYear,orbitPoints,planets,stars,stellarLegs,stellarTransit,type Origin,type StellarLeg} from './centauri.ts'
import {localEye} from './cassiopeiaView.ts'
import {webKm} from './cassiopeia.ts'
import {cygnusStops,orbitView,pairGap} from './cygnus.ts'
import {barnardPosition,barnardWorlds,barnardIds,type BarnardTarget} from './barnard.ts'
import {siriusOrbit} from './sirius.ts'
import {siriusLY,arcturusLY,crabLY,eagleLY,pillarsLegLY} from './astrometry.ts'
import type {XY} from './charts.ts'
import {TAU} from './math.ts'

type Point={p:XY,id:Origin,dy:number}
type Chart={
  kind:'local'|'binary'|'long'|'wind'|'web',a:XY,b:XY,scale:number,bar:number,
  paths:XY[][],labels:Point[],center?:XY,transfer?:XY[],project?:(u:number,km:number)=>XY
}
const circle=(r:number):XY[]=>Array.from({length:144},(_,i)=>[r*Math.cos(TAU*i/144),r*Math.sin(TAU*i/144)])

function project(leg:StellarLeg):Chart{
  if(leg.to==='neutron'){
    // Flatten the curved course about its starting radius. The distance
    // to the star stays exact, including below one chart pixel.
    const b:XY=[66,8],scale=132/webKm,axis=localEye(191)
    const project=(u:number,km:number):XY=>{
      const az=.26+axis.angleTo(localEye(191+u*leg.seconds))
      return [b[0]-km*scale*Math.cos(az),b[1]-km*scale*Math.sin(az)]
    }
    const a=project(0,webKm)
    const transfer=Array.from({length:145},(_,i)=>{
      const f=stellarTransit(leg.start+leg.seconds*i/144)!
      return project(f.u,f.toKm)
    })
    return {kind:'web',a,b,scale,bar:10000*AU,paths:[],transfer,project,
      labels:[{p:a,id:'casWeb',dy:21},{p:b,id:'neutron',dy:21}]}
  }
  if(leg.to==='x1'){
    // Rotate the inset about the line of centres so the probe always
    // lies in the plane of the chart. Both displayed ranges stay exact.
    const scale=129/pairGap,a:XY=[-52,7],b:XY=[77,7]
    const project=(u:number,km:number):XY=>{
      const age=leg.start-cygnusStops.cygnus+u*leg.seconds
      const {eye}=orbitView(age)
      return [b[0]+scale*km*eye.x,b[1]-scale*km*Math.hypot(eye.y,eye.z)]
    }
    const transfer=Array.from({length:145},(_,i)=>{
      const f=stellarTransit(leg.start+leg.seconds*i/144)!
      return project(f.u,f.toKm)
    })
    return {kind:'wind',a,b,scale,bar:1e7,paths:[],transfer,project,
      labels:[{p:a,id:'hde',dy:21},{p:b,id:'x1',dy:21}]}
  }
  if(leg.to.startsWith('barnard')&&leg.to!=='barnard'){
    const scale=91/(planets.barnardE.axis*AU)
    const map=(id:BarnardTarget):XY=>{
      const p=barnardPosition(id)
      return [scale*p.x,-scale*p.y]
    }
    const a=map(leg.from as BarnardTarget),b=map(leg.to as BarnardTarget)
    return {kind:'local',a,b,scale,bar:2e6,
      paths:barnardWorlds.map(id=>circle(scale*planets[id].axis*AU)),
      labels:barnardIds.map(id=>({id,p:map(id),dy:id==='barnard'||id==='barnardE'?18:-15}))
    }
  }
  if(leg.to==='proximaD'||leg.to==='proximaB'){
    // The two periods and semimajor axes are measured. The plane and
    // angle between the worlds are illustrative, as they are in the film.
    const scale=91/(planets.proximaB.axis*AU)
    const map=(v:typeof orbitPoints.proxima):XY=>[scale*v.x,-scale*v.y]
    const c:XY=[0,0],d=map(orbitPoints.proximaD),b=map(orbitPoints.proximaB)
    return {
      kind:'local',a:leg.to==='proximaD'?c:d,b:leg.to==='proximaD'?d:b,scale,bar:2e6,
      paths:[circle(91),circle(planets.proximaD.axis*AU*scale)],
      labels:[{p:c,id:'proxima',dy:18},{p:d,id:'proximaD',dy:18},{p:b,id:'proximaB',dy:-17}]
    }
  }
  if(leg.to==='toliman'||leg.to==='siriusB'){
    // Barycentric, face-on ellipses, oriented with the line joining
    // today's endpoints just above the horizontal.
    const sirius=leg.to==='siriusB'
    const first=sirius?'siriusA':'rigil',second=sirius?'siriusB':'toliman'
    const orbit=sirius?siriusOrbit:binary
    const e=orbit.e,a=orbit.a*AU,n=192
    const E=eccentricAnomaly(orbit.phase,e)
    const tilt=Math.atan2(Math.sqrt(1-e*e)*Math.sin(E),Math.cos(E)-e)-.357
    const fraction=stars[second].mass/(stars[second].mass+stars[first].mass)
    const scale=95/(a*(1+e)*Math.max(.55,1-fraction))
    const point=(angle:number,f:number):XY=>{
      const x=a*scale*f*(Math.cos(angle)-e),y=a*scale*f*Math.sqrt(1-e*e)*Math.sin(angle)
      return [x*Math.cos(tilt)+y*Math.sin(tilt),x*Math.sin(tilt)-y*Math.cos(tilt)]
    }
    const path=(f:number)=>Array.from({length:n},(_,i)=>point(TAU*i/n,f))
    const A=point(E,-fraction),B=point(E,1-fraction)
    return {
      kind:'binary',a:A,b:B,center:[0,0],scale,bar:5*AU,paths:[path(-fraction),path(1-fraction)],
      labels:[{p:A,id:first,dy:20},{p:B,id:second,dy:-19}]
    }
  }
  // Across a light-year baseline the two members of AB are unresolved.
  // Show regular distance marks along the interstellar line of flight.
  const a:XY=[-78,36],b:XY=[78,-36]
  const scale=Math.hypot(156,72)/leg.length
  const labels:Point[]=[{p:a,id:leg.from,dy:19},{p:b,id:leg.to,dy:-19}]
  if(leg.to==='arcturus'||leg.to==='eagle'){
    // The Sun lies in the plane of the two sightlines. For the Eagle
    // use the full triangle, then scale to the near-side survey marker.
    const span=leg.length/lightYear
    const [r0,r1,separation]=leg.to==='eagle'?[crabLY,eagleLY,pillarsLegLY]:[siriusLY,arcturusLY,span]
    const along=(separation**2+r0**2-r1**2)/(2*separation)
    const normal=Math.sqrt(r0**2-along**2)
    labels.push({id:'sol',p:[a[0]+(156*along-72*normal)/span,a[1]-(72*along+156*normal)/span],dy:-17})
  }
  return {
    kind:'long',a,b,scale,bar:leg.length>=1000*lightYear?1000*lightYear:leg.to==='betelgeuse'?100*lightYear:leg.to==='galactic'?10*lightYear:leg.to==='arcturus'?5*lightYear:leg.length>=lightYear?lightYear:2000*AU,
    paths:[],labels
  }
}
export const stellarCharts=stellarLegs.map(project)
