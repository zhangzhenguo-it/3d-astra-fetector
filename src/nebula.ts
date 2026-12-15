import * as T from 'three'
import {asset,base64Bytes,compact} from './files'
import {rng,V} from './math'
import stars from './shaders/crossing.vert.glsl?raw'
import point from './shaders/crossing.frag.glsl?raw'

export function strip(segments:number){
  const plane=new T.PlaneGeometry(2,2,1,segments)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',plane.getAttribute('position'))
  geo.setIndex(plane.index)
  plane.dispose()
  return geo
}

// Use the same permutation for the volume and the ribbon meshes. A
// prefix should represent the whole remnant even at subpixel scale.
function shuffle(n:number,swap:(i:number,j:number)=>void){
  const random=rng(2323)
  for(let i=n-1;i>0;i--)swap(i,Math.floor(random()*(i+1)))
}

export function stratify(g:T.InstancedBufferGeometry){
  const arrays=Object.values(g.attributes).filter(a=>a instanceof T.InstancedBufferAttribute)
  shuffle(g.instanceCount,(i,j)=>{
    for(const a of arrays){
      for(let k=0;k<a.itemSize;k++){
        const p=i*a.itemSize+k,q=j*a.itemSize+k,tmp=a.array[p]
        a.array[p]=a.array[q]
        a.array[q]=tmp
      }
    }
  })
  g.userData.samples=g.instanceCount
  return g
}

// Shuffle the compact record offsets, then decode each ellipsoid directly
// into the buffer that will draw it. No second copy of the full cloud.
export async function ejectaCloud(name:'cassiopeia'|'crab',preload:boolean){
  const url=asset('media/'+name+'.bin')
  let bytes:Uint8Array
  if(url.startsWith('data:')){
    bytes=base64Bytes(url.slice(url.indexOf(',')+1))
  }else{
    const r=await fetch(url)
    if(!r.ok)throw new Error(name+' '+r.status)
    bytes=new Uint8Array(await r.arrayBuffer())
  }
  if(!bytes.length||bytes.length%16)throw new Error('Invalid '+name+' cloud')
  const buffer=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  // Preserve the mobile subset and its original radiance per solid angle.
  const step=compact?2:1,n=Math.ceil(bytes.length/(step*16))
  const offsets=new Uint32Array(n)
  const sizes=Float32Array.from({length:256},(_,i)=>2**(i/24-10))
  const power=Float32Array.from({length:256},(_,i)=>2*step*(i/255)**2)
  // Fine strands, intermediate knots and diffuse gas. Cas A's fourth
  // population contains the narrowest strands. In the Crab the two
  // narrow populations are distinguished by their physical size.
  const count=[0,0,0]
  function band(k:number){
    if(bytes[k+7]===0)return 2
    if(name==='cassiopeia')return bytes[k+7]===3?0:1
    return sizes[bytes[k+6]]>.035?1:0
  }
  if(preload)await new Promise(requestAnimationFrame)
  let start=performance.now()
  for(let i=0;i<n;i++){
    const k=i*step*16
    offsets[i]=k
    count[band(k)]++
  }
  shuffle(n,(i,j)=>{
    const tmp=offsets[i]
    offsets[i]=offsets[j]
    offsets[j]=tmp
  })
  const bins=count.map(total=>({
    parcel:new Float32Array(total*4),axis:new Float32Array(total*4),
    emission:new Float32Array(total*4),next:0
  }))
  for(let i=0;i<n;i++){
    if(preload&&i%8192===0&&performance.now()-start>2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const k=offsets[i],bin=bins[band(k)],j=bin.next
    for(let a=0;a<3;a++){
      bin.parcel[j+a]=buffer.getInt16(k+a*2,true)/2048
      bin.axis[j+a]=buffer.getInt8(k+12+a)/127
      bin.emission[j+a]=power[bytes[k+8+a]]
    }
    bin.parcel[j+3]=sizes[bytes[k+6]]
    bin.axis[j+3]=1+bytes[k+11]*.04
    bin.emission[j+3]=bytes[k+7]+.99*bytes[k+15]/255
    bin.next+=4
  }
  return bins.map(({parcel,axis,emission},i)=>{
    const g=strip(1)
    for(const [key,a] of Object.entries({parcel,axis,emission})){
      g.setAttribute(key,new T.InstancedBufferAttribute(a,4))
    }
    g.instanceCount=g.userData.samples=count[i]
    return g
  })
}

export function detail(mesh:T.Mesh,uniform:T.Vector3,fraction:number){
  const g=mesh.geometry as T.InstancedBufferGeometry,n=g.userData.samples
  // Smoothly introduce each parcel and compensate for the energy of
  // the omitted ones. Slightly broaden the remaining unresolved knots.
  const count=n*fraction/.83
  g.instanceCount=Math.min(n,Math.ceil(count))
  const full=count*.66
  const s=Math.max(0,Math.min(1,(n-full)/(count-full)))
  const integral=Math.min(full,n)+(count-full)*(s-s*s*s+.5*s**4)
  uniform.set(count,n/integral,Math.min(4.7,Math.sqrt(n/integral)))
}

export function stellarField(){
  const uniforms={
    attitude:{value:new T.Matrix3()},cruise:{value:V()},height:{value:1},
    zoom:{value:1},pulseTime:{value:0},starPower:{value:0}
  }
  const m=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({uniforms,
    vertexShader:stars,fragmentShader:point,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  m.frustumCulled=false
  m.renderOrder=-1900
  return m
}

// A compact-object close-up reuses six actual views of the surrounding
// volume. Incremental captures and direct chapter seeks use the same origin.
export class VolumeSky {
  private batch?:{scene:T.Scene,camera:T.CubeCamera,face:number}
  capture(r:T.WebGLRenderer,source:T.Group,origin:T.Vector3,scale:number,size:number,end:number){
    if(this.batch&&this.batch.face>=end)return null
    if(!this.batch){
      const cube=new T.WebGLCubeRenderTarget(size,{
        type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
        generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
      const scene=new T.Scene(),camera=new T.CubeCamera(1,150000,cube)
      camera.coordinateSystem=r.coordinateSystem
      camera.updateCoordinateSystem()
      camera.updateMatrixWorld()
      const volume=source.clone()
      volume.visible=true
      volume.position.copy(origin).multiplyScalar(-scale)
      volume.scale.setScalar(scale)
      volume.quaternion.identity()
      scene.add(volume)
      this.batch={scene,camera,face:0}
    }
    const {camera,scene}=this.batch,cube=camera.renderTarget
    const clear=r.autoClear,target=r.getRenderTarget(),side=r.getActiveCubeFace(),level=r.getActiveMipmapLevel()
    try{
      r.autoClear=true
      while(this.batch.face<end){
        const face=this.batch.face
        cube.texture.generateMipmaps=face===5
        r.setRenderTarget(cube,face)
        const view=camera.children[face] as T.PerspectiveCamera
        // A cube face contains every band at its native capture scale.
        view.layers.enableAll()
        r.render(scene,view)
        this.batch.face++
      }
    }finally{
      r.setRenderTarget(target,side,level)
      r.autoClear=clear
    }
    if(this.batch.face===6){
      this.batch=undefined
      return cube.texture
    }
    return null
  }
}
