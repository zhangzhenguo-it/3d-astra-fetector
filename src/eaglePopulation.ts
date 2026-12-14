import * as T from 'three'
import {cloudField,fieldSize,protostars,type Embryo} from './eagleFactory'
import {modelAU,proto} from './eagle'
import {strip} from './nebula'
import {V} from './math'
import common from './shaders/eagle.glsl?raw'
import field from './shaders/filaments.glsl?raw'
import sources from './shaders/embryos.vert.glsl?raw'
import diskShader from './shaders/embryos.frag.glsl?raw'
import youngJets from './shaders/youngJets.frag.glsl?raw'
import capture from './shaders/youngInfall.vert.glsl?raw'
import infall from './shaders/infall.frag.glsl?raw'

// Draw resolved disks with premultiplied absorption, back to front.
// Only the few systems with a collimated outflow need the longer bounds.
export async function eaglePopulation(voxels:Uint8Array,uniforms:Record<string,T.IUniform>,preload:boolean){
  const catalogue=protostars(voxels)
  const dust=await cloudField(catalogue,preload)
  const volume=new T.Data3DTexture(dust,fieldSize,fieldSize,fieldSize)
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.needsUpdate=true
  uniforms.filaments.value=volume
  function layer(name:string,items:Embryo[],kind:'disk'|'jet'|'infall'){
    const streams=kind==='infall',jet=kind==='jet',sort=kind==='disk'
    const copies=streams?6:1
    const geometry=strip(streams?44:1)
    const data=new T.InstancedInterleavedBuffer(new Float32Array(items.length*12),12,copies)
    if(sort)data.setUsage(T.DynamicDrawUsage)
    for(const [i,attr] of ['centerRadius','normalSpin','profile'].entries()){
      geometry.setAttribute(attr,new T.InterleavedBufferAttribute(data,4,i*4))
    }
    if(streams){
      // Two loose bundles, each with three filaments, per large disk.
      const inlet=new T.InstancedBufferAttribute(new Float32Array(items.length*3),3,false,copies)
      items.forEach(({root},i)=>root.toArray(inlet.array,i*3))
      geometry.setAttribute('inlet',inlet)
    }
    geometry.instanceCount=items.length*copies
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms,defines:jet?{POLAR:1}:streams?{BUNDLE:1}:{},
      vertexShader:common+field+(streams?capture:sources),
      fragmentShader:common+(streams?infall:jet?youngJets:diskShader),
      side:streams?T.DoubleSide:T.FrontSide,blending:streams?T.AdditiveBlending:T.NormalBlending,
      transparent:true,premultipliedAlpha:true,depthWrite:false,
    }))
    mesh.material.forceSinglePass=true
    mesh.frustumCulled=false
    mesh.renderOrder=jet?-970:streams?-969:-968
    mesh.name=name
    const previous:Embryo[]=[]
    function update(camera:T.Vector3){
      if(!sort&&previous.length)return
      if(sort)items.sort((a,b)=>camera.distanceToSquared(b.offset)-camera.distanceToSquared(a.offset))
      if(items.every((x,i)=>x===previous[i]))return
      for(let i=0;i<items.length;i++){
        const a=previous[i]=items[i]
        a.offset.toArray(data.array,i*12)
        data.array[i*12+3]=a.radius
        a.pole.toArray(data.array,i*12+4)
        data.array[i*12+7]=a.spin
        data.array[i*12+8]=a.phase
        data.array[i*12+9]=a.power
        data.array[i*12+10]=a.burial
        data.array[i*12+11]=a.jet
      }
      data.needsUpdate=true
    }
    return {mesh,update}
  }
  const disks=layer('Pillar 2 • embedded protostars',catalogue,'disk')
  const jets=layer('Pillar 2 • polar flows',catalogue.filter(a=>a.jet>0),'jet')
  const feeding=layer('Pillar 2 • infalling gas',catalogue.filter(a=>a.radius*modelAU>=120),'infall')
  const eye=V()
  function update(observer:T.Vector3,weight:number){
    eye.copy(observer).sub(proto)
    for(const group of [disks,jets,feeding]){
      group.mesh.visible=weight>0
      if(group.mesh.visible)group.update(eye)
    }
  }
  return {volume,disks:disks.mesh,jets:jets.mesh,feeding:feeding.mesh,update}
}
