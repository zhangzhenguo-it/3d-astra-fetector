// Orthographic scales for the inset, independent of the film's lenses.
// In the local views the same scale applies to both coordinates. Distances
// along the dashed route therefore agree with the changing range.
import {AU,binary,eccentricAnomaly,lightYear,orbitPoints,planets,stars,stellarLegs,type Origin,type StellarLeg} from './centauri.ts'
import {barnardPosition,barnardWorlds,barnardIds,type BarnardTarget} from './barnard.ts'
import type {XY} from './charts.ts'
import {TAU} from './math.ts'

type Point={p:XY,id:Origin,dy:number}
type Chart={
  kind:'local'|'binary'|'long',a:XY,b:XY,scale:number,bar:number,
  paths:XY[][],labels:Point[],center?:XY
}
const circle=(r:number):XY[]=>Array.from({length:144},(_,i)=>[r*Math.cos(TAU*i/144),r*Math.sin(TAU*i/144)])

function project(leg:StellarLeg):Chart{
  if(leg.from.startsWith('barnard')){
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
  if(leg.to==='toliman'){
    // Barycentric, face-on ellipses, oriented with the line joining
    // today's endpoints just above the horizontal.
    const e=binary.e,a=binary.a*AU,n=192
    const E=eccentricAnomaly(binary.phase,e)
    const tilt=Math.atan2(Math.sqrt(1-e*e)*Math.sin(E),Math.cos(E)-e)-.357
    const scale=95/(a*(1+e)*.55)
    const fraction=stars.toliman.mass/(stars.toliman.mass+stars.rigil.mass)
    const point=(angle:number,f:number):XY=>{
      const x=a*scale*f*(Math.cos(angle)-e),y=a*scale*f*Math.sqrt(1-e*e)*Math.sin(angle)
      return [x*Math.cos(tilt)+y*Math.sin(tilt),x*Math.sin(tilt)-y*Math.cos(tilt)]
    }
    const path=(f:number)=>Array.from({length:n},(_,i)=>point(TAU*i/n,f))
    const A=point(E,-fraction),B=point(E,1-fraction)
    return {
      kind:'binary',a:A,b:B,center:[0,0],scale,bar:5*AU,paths:[path(-fraction),path(1-fraction)],
      labels:[{p:A,id:'rigil',dy:20},{p:B,id:'toliman',dy:-19}]
    }
  }
  // Across a light-year baseline the two members of AB are unresolved.
  // Show regular distance marks along the interstellar line of flight.
  const a:XY=[-78,36],b:XY=[78,-36]
  const scale=Math.hypot(156,72)/leg.length
  return {
    kind:'long',a,b,scale,bar:leg.from==='sol'||leg.from==='centauri'?lightYear:2000*AU,paths:[],
    labels:[{p:a,id:leg.from,dy:19},{p:b,id:leg.to,dy:-19}]
  }
}
export const stellarCharts=stellarLegs.map(project)
