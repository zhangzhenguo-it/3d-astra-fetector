import { Euler } from 'three'
import { planets,orbit } from './charts.ts'
import { locationOf,parentBody } from './voyage.ts'
import { readings } from './observations.ts'
import type { Body } from './epoch.ts'
import { V,rad,TAU,halfH,screen,track,pulse,smooth,mix,clamp,type Track } from './math.ts'

// The lens compresses the distances, never the directions. Apply the same
// conversion to the entire Kepler ellipse as to the object sitting on it.
// The last three columns are a staged pole orientation and meridian (degrees).
const bodies:[Body,number,number,number,number,number][]=[
  ['mercury', 13.8,1.34,    0,  0,  74],
  ['venus',   18.4,2.27,  178,  2, -19],
  ['earth',   24.2,2.55,   22, -7, 142],
  ['mars',    31.1,1.86,   19,-17, -79],
  ['jupiter', 45.7,6.18,   -2, -2, -30],
  ['saturn',  59.8,5.18,   23,-13,  19],
  ['uranus',  74.5,3.65,    0, 98, -53],
  ['neptune', 90.0,3.53,   24, 16,  38],
  ['moon',      4.6,.68,    2,  3, -60],
  ['io',       11.6,.54,   -2, -2, -85],
  ['europa',   15.2,.49,   -2, -2, 143],
  ['titan',    14.9,.73,   23,-13,   0],
  ['enceladus',13.3,.21,   23,-13,  42],
  ['triton',   4.61,.41,  149, 21, -73],
  ['vesta',    36.2,.33,   13,  7,  28],
  ['ceres',    38.1,.67,    4, -2, -34],
  ['pluto',   104.6,1.24, 103, 18,-125],
  ['charon',    2.5,.54,  103, 18,  18],
  ['arrokoth',116.5,.49,  116,-34, -21]
]
export const solarRadius=6.46
export const systemScale=10
// Outer bounds in equatorial radii. The very faint strands of Uranus
// share the same mesh as Saturn but end inside its outer edge.
export const ringExtent:Partial<Record<Body,number>>={saturn:2.32,uranus:2.04}
export const startSystem=475,endSystem=507
const placed=new Map<Body,ReturnType<typeof V>>()
export const members=bodies.map(([id,range,radius,inclination,roll,meridian])=>{
  const host=parentBody[id]??'sun'
  const relative=locationOf(id).sub(locationOf(host))
  const centre=placed.get(host)??V()
  const scale=range/relative.length()
  const project=(p:typeof relative)=>V(p.x,p.z,-p.y).multiplyScalar(scale).add(centre)
  const position=project(relative)
  placed.set(id,position)
  const path=planets.includes(id)?orbit(id,'sun',640).map(project):undefined
  const pole=new Euler(inclination*rad,0,roll*rad,'ZXY')
  // Spin is deliberately accelerated. One second of film shows 12 minutes.
  const spin=TAU*.2/readings[id].rotationHours
  const angle=(t:number)=>meridian*rad+(t-487)*spin
  return {id,host,range,radius,pole,angle,position,path}
})
export type Member=typeof members[number]

// Only members of the same satellite system can cast on one another. For
// this fixed epoch at most one of their shadow cones reaches each body.
export function eclipse(body:Member){
  const p=body.position,r=body.radius
  for(const other of members){
    if(body.host!==other.id&&other.host!==body.id)continue
    const axis=other.position.clone().normalize()
    const delta=other.position.clone().sub(p)
    if(axis.dot(delta)>=0)continue
    const projected=other.radius*p.length()/other.position.length()
    if(p.clone().cross(axis).length()<r+projected+.02*delta.length()){
      return {offset:delta.divideScalar(r),radius:other.radius/r}
    }
  }
}

// Frame centre, vertical span at the Sun, elevation, azimuth and camera roll.
// Travel behind the turning probe, resolve the inner planets, then climb out
// above the full belt and let the Sun dwindle to a single unresolved source.
const lens:Track=[
  [475,   1.14, .034, 570,  -9, 65,-12],
  [478.8, .62,  .047, 388, -16, 58,-16],
  [481.8, .24,  .054, 141, -24, 52,-12],
  [484.9, .118, .096,  62, -32, 45, -8],
  [487.5, .016, .124,  69, -35, 33, -2],
  [490.6,-.043, .098,  91, -33, 23,  4],
  [493.7, .004,-.055, 160, -28, 14,  9],
  [496.8, .068,-.018, 192, -27,  2, 16],
  [499.5, .175, .034, 524, -17, -7, 23],
  [502.2, .348, .073,2100,  -6,-11, 27],
  [505.1, .796, .124,6100,  -3,-13, 31],
  [507,   1.19, .146,9900,  -2,-16, 34]
]
// Intersect the left/right frustum inequalities for all eight planets
// and the outer edges of both ring systems. A device rotation can change
// which orbit sets the limit. Soften that hand-off and the onset of zoom.
function softMax(a:number,b:number,w:number){
  const f=Math.max(0,w-Math.abs(a-b))
  return Math.max(a,b)+f*f/(4*w)
}
const principal=members.filter(m=>m.path)
function softClamp(value:number,lo:number,hi:number){
  const w=Math.min(.052,(hi-lo)*.5)
  return w<.00001?(lo+hi)*.5:-softMax(-hi,-softMax(lo,value,w),w)
}
function framing(rotation:Euler,aspect:number,height:number,range:number,x:number,y:number){
  const margin=.456,field=2*halfH,half=field*aspect*margin
  const stacked=smooth(1.26,.84,aspect)
  const reserved=Math.max(102,.136*height)+mix(80,123,smooth(425,580,height))
  const bottom=clamp(.5-reserved/height,-.026,.281)
  const top=mix(.403,.238,stacked)
  let left=0,right=0,above=0,below=0
  const p=V()
  for(const m of principal){
    p.copy(m.position).applyEuler(rotation)
    const r=m.radius*(ringExtent[m.id]??1.08)
    const support=half*p.z+r*Math.hypot(1,half)
    left=softMax(left,support-p.x,3)
    right=softMax(right,support+p.x,3)
    above=softMax(above,top*p.z+(p.y+r*Math.hypot(1,top*field))/field,2)
    // Jupiter passes above the caption in landscape. In portrait all
    // eight bodies share the opening between the title and the antenna.
    const avoid=m.id==='jupiter'||m.id==='mars'?1:stacked
    below=softMax(below,(bottom*p.z+(-p.y+r*Math.hypot(1,bottom*field))/field)*avoid,2)
  }
  const z=softMax(softMax(range,(left+right)/(2*half),12),(above+below)/(top+bottom),9)
  const toScreen=margin/(half*z)
  return {z,centre:softClamp(x,-margin+left*toScreen,margin-right*toScreen),
    elevation:softClamp(y,-bottom+below/z,top-above/z)}
}
export function systemPose(t:number,aspect:number,height=900){
  const [x,y,span,pitch,yaw,bank]=track(t,lens)
  const portrait=smooth(1.32,.53,aspect)
  const window=pulse(478,484,496,503,t)
  const roll=bank+portrait*window*(69-bank*.61)
  const tilt=pitch-9*smooth(1.27,.74,aspect)*pulse(480,483.4,490,496,t)
  const rotation=new Euler(tilt*rad,yaw*rad,roll*rad,'ZXY')
  // On small landscape screens keep a gap between Mercury and the probe,
  // while leaving Jupiter and its satellites above the title.
  const clearance=1+.20*smooth(420,315,height)*pulse(481,487,491,495,t)
  const range=span/(2*halfH)*Math.max(1,mix(1.75,1.16,portrait)/aspect)*clearance
  const elevation=y+portrait*window*mix(-.055,.064,smooth(490.7,493.7,t))+.021*smooth(630,360,height)*window
  const limits=framing(rotation,aspect,height,range,x,elevation)
  const fit=pulse(480.4,483.4,496,499,t)
  const z=mix(range,limits.z,fit)
  const fx=mix(x,limits.centre,fit)
  // Release the space above the caption as it fades out. On a short
  // landscape viewport it would otherwise push Neptune's far arc offscreen.
  const fy=mix(elevation,limits.elevation,fit*smooth(494.55,492.24,t))
  return {x:fx,y:fy,origin:screen(fx,fy,z*systemScale,aspect),
    rotation,span:z*2*halfH,
    visibility:pulse(477,481,499.5,503,t),
    detail:clamp(145/span,0,1)}
}
