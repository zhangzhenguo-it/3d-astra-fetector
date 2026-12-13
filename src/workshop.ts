import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, rng } from './math'
import { canvasMap } from './files'

export type Point=[number,number,number]
export const metal=(color:number,metalness=.7,roughness=.34,options:T.MeshStandardMaterialParameters={})=>
  new T.MeshStandardMaterial({color,metalness,roughness,...options})
export const emit=(r:number,g:number,b:number)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
const up=V(0,1,0)
export const spin=(r:number,angle:number,y:number):Point=>[r*Math.sin(angle),y,r*Math.cos(angle)]

// Batch stationary pieces by surface finish. A complete motor or truss needs
// only a few draw calls, while its moving joints keep their own transforms.
export class Kit {
  private bins=new Map<T.Material,T.BufferGeometry[]>()
  put(m:T.Material,g:T.BufferGeometry,p:Point=[0,0,0],rot?:Point){
    if(rot)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    g.translate(...p)
    if(!this.bins.has(m))this.bins.set(m,[])
    this.bins.get(m)!.push(g)
    return this
  }
  box(m:T.Material,p:Point,sz:Point,rot?:Point){return this.put(m,new T.BoxGeometry(...sz),p,rot)}
  cyl(m:T.Material,p:Point,r:number,h:number,rBottom=r,n=32,rot?:Point,open=false){
    return this.put(m,new T.CylinderGeometry(r,rBottom,h,n,1,open),p,rot)
  }
  disc(m:T.Material,p:Point,r:number,h:number,rBottom=r,n=48,open=false){
    return this.cyl(m,p,r,h,rBottom,n,[Math.PI/2,0,0],open)
  }
  orb(m:T.Material,p:Point,r:number,sy=1,n=20){
    return this.put(m,new T.SphereGeometry(r,n,Math.ceil(n*.72)).scale(1,sy,1),p)
  }
  pipe(m:T.Material,a:Point,b:Point,r:number,n=8,top=r){
    const p=V(...a),q=V(...b),d=q.clone().sub(p)
    const g=new T.CylinderGeometry(top,r,d.length(),n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
    return this.put(m,g,p.lerp(q,.5).toArray() as Point)
  }
  ring(m:T.Material,p:Point,r:number,t:number,horizontal=false,n=64){
    const g=new T.TorusGeometry(r,t,6,n)
    if(horizontal)g.rotateX(Math.PI/2)
    return this.put(m,g,p)
  }
  wire(m:T.Material,p:Point[],r:number,n=16){
    return this.put(m,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),n,r,6,false))
  }
  plate(m:T.Material,p:Point,w:number,h:number,rot?:Point){return this.put(m,new T.PlaneGeometry(w,h),p,rot)}
  lathe(m:T.Material,profile:number[][],n=64,from=0,angle=TAU,rot?:Point){
    const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n,from,angle)
    return this.put(m,g,[0,0,0],rot)
  }
  build(parent?:T.Object3D,shadow=true){
    const root=new T.Group()
    for(const [m,geos] of this.bins){
      const geo=geos.length===1?geos[0]:mergeGeometries(geos)
      const mesh=new T.Mesh(geo,m)
      mesh.castShadow=shadow&&!m.transparent&&!(m instanceof T.MeshBasicMaterial)
      mesh.receiveShadow=shadow
      root.add(mesh)
    }
    this.bins.clear()
    if(parent)parent.add(root)
    return root
  }
}

export function badge(text:string,dark=false){
  return canvasMap(1024,240,ctx=>{
    ctx.translate(4,2)
    ctx.fillStyle=dark?'#121a26':'#f8f8f6'
    ctx.beginPath()
    ctx.moveTo(20,212);ctx.lineTo(119,15);ctx.lineTo(218,212);ctx.lineTo(180,212)
    ctx.lineTo(119,89);ctx.lineTo(59,212);ctx.fill()
    ctx.fillStyle='#ec973b'
    ctx.beginPath();ctx.moveTo(0,192);ctx.lineTo(214,86);ctx.lineTo(104,166);ctx.fill()
    ctx.fillStyle=dark?'#101b28':'#ffffff'
    ctx.font='bold 162px Arial, sans-serif'
    for(let i=0;i<text.length;i++)ctx.fillText(text[i],267+i*151,172)
  })
}
export function noiseMap(seed:number,size=512){
  const random=rng(seed)
  const data=new Uint8Array(size*size)
  for(let i=0;i<data.length;i++)data[i]=random()*256
  const t=new T.DataTexture(data,size,size,T.RedFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipMapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
