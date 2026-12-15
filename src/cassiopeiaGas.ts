import * as T from 'three'
import {strip,stratify} from './nebula'
import {compact} from './files'
import {kick,remnant} from './cassiopeia'
import {mix,rng,TAU,V} from './math'

// A branching, three-dimensional web at the boundaries of expanding
// bubbles. Neighbouring cables share bent edges, including on the back
// of the remnant. Their fine strands separate in the vertex shader.
export async function fibres(preload:boolean){
  const rand=rng(1680),signed=()=>2*rand()-1
  const a:number[]=[],b:number[]=[],bend:number[]=[],detail:number[]=[]
  function bundle(p:T.Vector3,q:T.Vector3,normal:T.Vector3,size:number,kind:number,count:number){
    const seed=rand()*TAU
    const width=size*(.22+.78*rand())
    for(let i=0;i<(compact?Math.ceil(count*.66):count);i++){
      const base=i===0
      a.push(p.x,p.y,p.z,seed)
      b.push(q.x,q.y,q.z,kind)
      bend.push(normal.x,normal.y,normal.z,base?size:width*(.026+.32*rand()))
      detail.push(base?0:signed(),base?0:signed(),rand(),base?1:0)
    }
  }
  // A Voronoi edge is equidistant from a triple of sites. Clip that
  // line against all other bisectors and the inner reverse shock.
  const sites:T.Vector3[]=[]
  while(sites.length<114){
    const p=V(signed(),signed(),signed()).multiplyScalar(6.1)
    if(p.length()<6.1&&!sites.some(q=>q.distanceToSquared(p)<.68))sites.push(p)
  }
  const v=V(),mid=V(),axis=V()
  let start=performance.now()
  for(const [i,p] of sites.entries()){
    if(preload&&performance.now()-start>2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const near=sites.slice(i+1).filter(q=>q.distanceToSquared(p)<25)
    for(const [j,q] of near.entries())for(let k=j+1;k<near.length;k++){
      const r=near[k]
      const x=q.clone().sub(p),y=r.clone().sub(p)
      const n=axis.crossVectors(x,y),area=n.lengthSq()
      if(area<1e-6)continue
      mid.crossVectors(y,n).multiplyScalar(x.lengthSq())
        .addScaledVector(v.crossVectors(n,x),y.lengthSq()).multiplyScalar(.5/area).add(p)
      n.normalize()
      mid.addScaledVector(n,-mid.dot(n))
      let hi=Math.sqrt(Math.max(0,5.67**2-mid.lengthSq())),lo=-hi
      for(const other of sites){
        if(hi<=lo)break
        if(other===p||other===q||other===r)continue
        const limit=.5*(mid.distanceToSquared(other)-mid.distanceToSquared(p))
        const speed=v.subVectors(other,p).dot(n)
        if(speed>0)hi=Math.min(hi,limit/speed)
        else if(speed<0)lo=Math.max(lo,limit/speed)
        else if(limit<0)hi=lo
      }
      if(hi-lo<.084)continue
      const left=mid.clone().addScaledVector(n,lo),right=mid.clone().addScaledVector(n,hi)
      if(mid.distanceTo(kick)<.44)continue
      const scale=Math.min(hi-lo,1.1)
      bundle(left,right,x.normalize().multiplyScalar(scale*.12),.027+.072*rand(),0,4+rand()*6)
    }
  }
  // Tangled arcs on rupture rims and Rayleigh–Taylor fingers pointing
  // out from the shock. Each fragment has a slower, diffuse wake.
  for(let i=0;i<268;i++){
    if(preload&&performance.now()-start>2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const u=signed(),az=TAU*rand(),l=Math.sqrt(1-u*u)
    const normal=V(Math.sin(az)*l,u,Math.cos(az)*l)
    const centre=normal.clone().multiplyScalar(5.79+rand()*.9)
    const tangent=V(Math.cos(az),0,-Math.sin(az)).applyAxisAngle(normal,rand()*TAU)
    const cross=V().crossVectors(tangent,normal)
    const extent=.23+rand()*1.25,steps=4+Math.floor(rand()*7)
    const origin=rand()*TAU,size=.022+.113*rand(),tear=rand()>.4
    const arm=(j:number)=>{
      const a=origin+TAU*j/steps
      return centre.clone().addScaledVector(tangent,Math.cos(a)*extent)
        .addScaledVector(cross,Math.sin(a)*extent*.71).addScaledVector(normal,.19*Math.cos(3*a+az))
    }
    for(let j=0;j<steps*(tear?.63:1);j++){
      const p=arm(j)
      bundle(p,arm(j+1),normal.clone().multiplyScalar(.077+rand()*.18),size,1,5)
      if(rand()<.33){
        const e=p.clone().multiplyScalar(1.05+rand()**2*.31)
        bundle(p,e,tangent.clone().multiplyScalar(.04+.11*rand()),size*.83,2,6)
      }
    }
  }
  if(preload)await new Promise(requestAnimationFrame)
  const geo=strip(compact?17:29)
  for(const [name,data] of Object.entries({leftEnd:a,rightEnd:b,curvature:bend,filaments:detail})){
    geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),4))
  }
  geo.instanceCount=a.length/4
  return stratify(geo)
}

// Distinct layers of circumstellar material, with a known aperture
// along the tracked path. All lengths are light-years.
export const opening=V(.438,.178,6.394)
export function shockFront(index:number){
  const sizes=[remnant.shock,remnant.shock*.975,remnant.shell]
  const w=compact?160:288
  const g=new T.SphereGeometry(sizes[index],w,w/2)
  // The renderer sorts transparent layers by their bounding centres.
  // The sphere is known before any of its vertices are displaced.
  g.boundingSphere=new T.Sphere(V(),sizes[index])
  return g
}
export function curtain(){
  const n=compact?112:216
  return new T.PlaneGeometry(5.6,3.4,n,Math.round(n*.62))
}
export function echoLayers(){
  const g=strip(1)
  // Broad folds and self-similar smaller flutes. Their normals and
  // distances are genuinely distinct, independent of the camera.
  const random=rng(1947),nx=compact?106:179,ny=compact?45:82
  const sheets=compact?5:8
  const base=new T.PlaneGeometry(2,2,nx,ny)
  g.setAttribute('position',base.getAttribute('position'))
  g.setIndex(base.index)
  base.dispose()
  const sheetsData=[]
  for(let i=0;i<sheets;i++){
    const f=i/(sheets-1)
    sheetsData.push(f,mix(-.86,.86,f),random(),random())
  }
  g.setAttribute('sheet',new T.InstancedBufferAttribute(new Float32Array(sheetsData),4))
  g.instanceCount=sheets
  return g
}
