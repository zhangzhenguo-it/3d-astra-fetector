import {AU,lightYear} from './astrometry.ts'
import {rad,V} from './math.ts'

// Zhao et al. 2009, Table 5. Nodes are measured from east (different
// convention from the S stars). Partial orbits only. Their visible
// extent, outer disturbances and transversely corrugated skins are a
// reconstruction, not a claim that the plasma is on closed ellipses.
function stream(a:number,e:number,node:number,w:number,i:number,start:number,end:number,width:number){
  const n=node*rad,k=i*rad,r=a*AU*648000/Math.PI/lightYear
  const u=V(-Math.cos(n),Math.sin(n),0)
  const v=V(Math.sin(n)*Math.cos(k),Math.cos(n)*Math.cos(k),-Math.sin(k))
  const c=Math.cos(w*rad),s=Math.sin(w*rad)
  const major=u.clone().multiplyScalar(c*r).addScaledVector(v,s*r)
  const minor=v.clone().multiplyScalar(c).addScaledVector(u,-s).multiplyScalar(r*Math.sqrt(1-e*e))
  return {major,minor,pole:major.clone().cross(minor).normalize(),e,start:start*rad,end:end*rad,width}
}
export const currents=[
  stream(.99,.83,64,132,139,-174,21,.218),
  stream(1.40,.82,-42,-280,122,-111,22,.184),
  stream(1.11,.20,71,22,117,139,332,.245)
]
// The Bar is the luminous, overlapping inner part of the two arms.
export function currentAt(id:number,u:number){
  const {major,minor,e,start,end,pole,width}=currents[id]
  const a=start+(end-start)*u,c=Math.cos(a),s=Math.sin(a)
  const centre=major.clone().multiplyScalar(c-e).addScaledVector(minor,s)
  const tangent=minor.clone().multiplyScalar(c).addScaledVector(major,-s).normalize()
  const side=pole.clone().cross(tangent)
  return {centre,tangent,side,pole,width}
}

// Young wind sources embedded in the filaments. Positions and stand-off
// distances are illustrative. The apex faces into the local relative
// flow, whose direction need not coincide exactly with the arm tangent.
export const windKnots=[
  [0,.249,-.18,.018,.064,.19,-.67],
  [0,.581,.029,.143,.084,.44,-.46],
  [0,.671,.129,.022,.077,-.81,.29],
  [0,.726,-.054,.116,.013,.76,-.47],
  [0,.919,.038,-.064,.019,.11,.67],
  [1,.352,.139,-.138,.068,-.39,-.24],
  [1,.559,.018,-.137,.048,-.37,.26],
  [1,.611,.021,-.016,.010,-.82,-1.16],
  [1,.717,-.037,.064,.043,.39,-1.37],
  [1,.837,-.097,-.018,.017,1.24,.13],
  [2,.509,-.31,.046,.071,.19,-.69],
  [2,.773,-.19,.173,.038,-.26,-.45]
].map(([id,u,y,z,radius,vy,vz])=>{
  const {centre,side,pole,tangent}=currentAt(id,u)
  const source=centre.addScaledVector(side,y).addScaledVector(pole,z)
  const axis=tangent.addScaledVector(side,vy).addScaledVector(pole,vz).normalize()
  return {source,axis,radius,id}
})
