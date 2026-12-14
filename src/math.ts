import { Vector3, MathUtils } from 'three'

export const V = (x=0,y=0,z=0) => new Vector3(x,y,z)
export const TAU = Math.PI*2
export const rad = Math.PI/180
export const clamp = MathUtils.clamp
export const mix = MathUtils.lerp
export const unit = (v:number)=>clamp(v,0,1)
export const smooth = (a:number,b:number,x:number)=>{
  const u = unit((x-a)/(b-a))
  return u*u*(3-2*u)
}
export const pulse = (a:number,b:number,c:number,d:number,t:number) => smooth(a,b,t)*smooth(d,c,t)
// Invert a decreasing range on the player clock, including non-linear
// cruise and braking. Resolve these times once when assembling the route.
export function timeAtRange(start:number,end:number,km:number,rangeAt:(t:number)=>number){
  if(!(km<=rangeAt(start)&&km>=rangeAt(end)))throw new RangeError(`Range ${km} km is outside this approach`)
  let lo=start,hi=end
  for(let i=0;i<48;i++){
    const mid=(lo+hi)/2
    if(rangeAt(mid)>km)lo=mid
    else hi=mid
  }
  return (lo+hi)/2
}
export function rng(seed:number){
  return () => {
    seed|=0
    seed=seed+0x6D2B79F5|0
    let t=Math.imul(seed^(seed>>>15),1|seed)
    t=t+Math.imul(t^(t>>>7),61|t)^t
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

// Shape-preserving Hermite curves. The camera must never overshoot a limb
// when a fast transfer and a slow observation share a control point.
export type Track = number[][]
// A pass can meet a neighbouring shot in motion. Endpoint slopes are in
// units per track time, with the usual resting ends for unspecified axes.
type TrackEnds={start?:number[],end?:number[]}
export function track(t:number, points:Track, ends?:TrackEnds):number[] {
  if(t<=points[0][0])return points[0].slice(1)
  const n=points.length
  if(t>=points[n-1][0])return points[n-1].slice(1)
  let i=0
  while(points[i+1][0]<t)i++
  const a=points[i],b=points[i+1],dt=b[0]-a[0],u=(t-a[0])/dt
  const slope=(j:number,k:number)=> (points[j+1][k]-points[j][k])/(points[j+1][0]-points[j][0])
  const tangent=(j:number,k:number)=>{
    if(j===0)return ends?.start?.[k-1]??0
    if(j===n-1)return ends?.end?.[k-1]??0
    const l=slope(j-1,k),r=slope(j,k)
    return l*r<=0?0:2*l*r/(l+r)
  }
  const result:number[]=[]
  for(let k=1;k<a.length;k++)result.push(
    mix(a[k],b[k],u*u*(3-2*u))+u*(1-u)*dt*((1-u)*tangent(i,k)-u*tangent(i+1,k))
  )
  return result
}

export const fov=43
export const halfH=Math.tan(rad*fov*.5)
export function screen(x:number,y:number,z:number,aspect:number) {
  return V(x*aspect*halfH*2*z, y*halfH*2*z,-z)
}

export function horizonY(apparentSize:number,top:number){
  return Math.tan(Math.atan(top*2*halfH)-Math.atan(halfH*apparentSize))/(2*halfH)
}
export const insertionEarth=[49,.308,horizonY(1.62,.16),1.62,6,14,-24,-.62,.32,-.42]
