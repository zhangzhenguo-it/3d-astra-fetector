import {cco} from './cassiopeia.ts'

// Static Schwarzschild exterior, lengths in stellar radii. The surface
// lies outside the photon sphere. Incoming rays hit the carbon layer or
// turn *before* reaching it. There is no event horizon or black shadow.
const bMax=1/cco.lapse
export const raySamples=1024
const nodes:number[]=[],weights:number[]=[]
// 32-point Gauss-Legendre quadrature on [0,1].
for(let i=0;i<32;i++){
  let x=Math.cos(Math.PI*(i+.75)/32.5),slope=0
  for(let j=0;j<6;j++){
    let a=1,b=x
    for(let n=2;n<=32;n++)[a,b]=[b,((2*n-1)*x*b-(n-1)*a)/n]
    slope=32*(x*b-a)/(x*x-1)
    x-=b/slope
  }
  nodes.push(.5*(1+x))
  weights.push(1/((1-x*x)*slope*slope))
}
// Polar angle swept from infinity to inverse radius x. Substitution
// w = x(1-s²) removes the square-root singularity of the tangent ray.
export function sweep(b:number,x:number,u=cco.compactness){
  let angle=0
  for(let i=0;i<nodes.length;i++){
    const s=nodes[i],w=x*(1-s*s)
    angle+=weights[i]*s/Math.sqrt(Math.max(1e-18,1-b*b*w*w*(1-u*w)))
  }
  return angle*2*b*x
}
// Solve b²x²(1-u x)=1 on the outer branch. The distant observer sees
// R_infinity = R / sqrt(1-u), so x=1 for the grazing ray.
export function turningPoint(b:number,u=cco.compactness){
  let x=1/b
  for(let i=0;i<7;i++)x-=(x*x*(1-u*x)-1/(b*b))/(x*(2-3*u*x))
  return x
}
export function rayAngles(u=cco.compactness){
  const bMax=1/Math.sqrt(1-u)
  // Interpolate surface rays in cos(emission angle) to retain the sliver
  // visible beyond the equator. For misses use bMax / b, uniform down to
  // zero deflection. Finite observer distances are handled in the shader.
  const data=new Float32Array(raySamples*2)
  for(let i=0;i<raySamples;i++){
    const f=i/(raySamples-1)
    data[2*i]=sweep(bMax*Math.sqrt(1-f*f),1,u)
    data[2*i+1]=i?2*sweep(bMax/f,turningPoint(bMax/f,u),u)-Math.PI:0
  }
  return data
}
export function visibleCap(rangeR:number){
  return sweep(bMax,1)-sweep(bMax,1/rangeR)
}
export const capAtInfinity=visibleCap(Infinity)
export function apparentSine(rangeR:number,u=cco.compactness){
  return Math.sqrt((1-u/rangeR)/(1-u))/rangeR
}
