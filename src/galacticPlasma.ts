import * as T from 'three'
import {compact} from './files'
import {screenLayer} from './eagleLayers'
import {currents,windKnots} from './galacticFlows'
import shell from './shaders/minispiralBow.vert.glsl?raw'
import shock from './shaders/minispiralBow.frag.glsl?raw'
import common from './shaders/centre.glsl?raw'
import gas from './shaders/minispiral.glsl?raw'
import volume from './shaders/minispiralVolume.frag.glsl?raw'
import front from './shaders/minispiralSkin.vert.glsl?raw'
import rim from './shaders/minispiralSkin.frag.glsl?raw'

export function plasma(u:Record<string,T.IUniform>){
  // Orthonormal frames and the lengths of their principal axes. The
  // inverse transforms a ray, the forward transform deforms the fronts.
  const basis=currents.map(({major,minor,pole})=>new T.Matrix3().setFromMatrix4(
    new T.Matrix4().makeBasis(major.clone().normalize(),minor.clone().normalize(),pole)))
  const shape=currents.map(c=>new T.Vector4(c.major.length(),c.minor.length(),c.e,c.width))
  const angles=currents.map(c=>new T.Vector2(c.start,c.end-c.start))
  const uniforms={...u,basis:{value:basis},shape:{value:shape},angles:{value:angles}}
  const envelope=screenLayer('Sgr A West • ionized volume',uniforms,common+gas+volume,0)
  envelope.material.defines={ARM_STEPS:compact?13:21}
  // Corrugated, transversely resolved emitting sheets embedded at
  // several depths. The GPU advects them in orbital coordinates.
  const geo=new T.InstancedBufferGeometry()
  const n=compact?360:704,m=compact?12:22,count=compact?4:6
  const vertices=new Float32Array((n+1)*(m+1)*3),index=new Uint16Array(n*m*6)
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const k=i*(m+1)+j
    vertices[3*k]=i/n
    vertices[3*k+1]=2*j/m-1
    if(i*j!==0)index.set([k-m-2,k-m-1,k,k-m-2,k,k-1],6*((i-1)*m+j-1))
  }
  geo.setAttribute('position',new T.BufferAttribute(vertices,3))
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.instanceCount=count*currents.length
  const lanes=new Float32Array(geo.instanceCount*2)
  for(let i=0;i<lanes.length/2;i++){
    lanes[i*2]=i%3
    lanes[i*2+1]=Math.floor(i/3)
  }
  geo.setAttribute('lane',new T.InstancedBufferAttribute(lanes,2))
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,premultipliedAlpha:true,
    vertexShader:common+gas+front,fragmentShader:common+gas+rim
  })
  mat.forceSinglePass=true
  const filaments=new T.Mesh(geo,mat)
  filaments.name='Sgr A West • ionization fronts'
  filaments.frustumCulled=false
  filaments.renderOrder=-1702
  const bows=bowShocks(u)
  return {envelope,filaments,bows}
}

function bowShocks(uniforms:Record<string,T.IUniform>){
  const slices=compact?54:88,rings=compact?45:72
  const grid=new T.PlaneGeometry(1,1,slices,rings)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(grid.index)
  g.setAttribute('uv',grid.getAttribute('uv'))
  g.setAttribute('position',grid.getAttribute('position'))
  const points:number[]=[],axes:number[]=[]
  for(const {source,axis,radius,id} of windKnots)for(let layer=0;layer<2;layer++){
    points.push(source.x,source.y,source.z,radius)
    axes.push(axis.x,axis.y,axis.z,id+layer*4)
  }
  g.instanceCount=axes.length/4
  g.setAttribute('origin',new T.InstancedBufferAttribute(Float32Array.from(points),4))
  g.setAttribute('velocity',new T.InstancedBufferAttribute(Float32Array.from(axes),4))
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,premultipliedAlpha:true,
    vertexShader:common+shell,fragmentShader:common+shock
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  mesh.name='Sgr A West • bow shocks around young stars'
  mesh.frustumCulled=false
  mesh.renderOrder=-1701
  return mesh
}
