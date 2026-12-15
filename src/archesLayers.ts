import * as T from 'three'
import {radiusA,radiusB} from './arches'
import {massive,population} from './archesPopulation'
import type {ArchesView} from './archesView'
import {screenLayer} from './eagleLayers'
import {compact} from './files'
import {halfH,rng,smooth,TAU,V} from './math'
import {strip} from './nebula'
import {turbulence} from './wr104Layers'
import cloud from './shaders/archesCloud.glsl?raw'
import veil from './shaders/archesMedium.frag.glsl?raw'
import rims from './shaders/archesRims.frag.glsl?raw'
import orbit from './shaders/archesPair.glsl?raw'
import granules from './shaders/granulation.glsl?raw'
import stars from './shaders/archesDiscs.frag.glsl?raw'
import plane from './shaders/archesShock.vert.glsl?raw'
import plasma from './shaders/archesShock.frag.glsl?raw'
import wind from './shaders/archesStreams.vert.glsl?raw'
import gas from './shaders/archesGas.vert.glsl?raw'
import thread from './shaders/archesStream.frag.glsl?raw'

type Work=(()=>void)[]
type Uniforms=Record<string,T.IUniform>
function layer(name:string,geometry:T.BufferGeometry,uniforms:Uniforms,vertexShader:string,fragmentShader:string,order:number){
  const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,
    blending:T.AdditiveBlending,depthWrite:false})
  m.premultipliedAlpha=true
  m.forceSinglePass=true
  const mesh=new T.Mesh(geometry,m)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.renderOrder=order
  return mesh
}
function bow(){
  const g=new T.InstancedBufferGeometry()
  const grid=new T.PlaneGeometry(2,2,compact?96:188,compact?132:280)
  g.setAttribute('position',grid.getAttribute('position'))
  g.setIndex(grid.index)
  g.instanceCount=3
  grid.dispose()
  return g
}

function streamlines(queue:Work,local:boolean){
  const n=local?(compact?5300:12100):(compact?8700:20800)
  const random=rng(local?4821:9806)
  const geometry=strip(local?6:5)
  geometry.instanceCount=n
  const pos=new Float32Array(4*n),detail=new Float32Array(4*n),emit=new Float32Array(4*n)
  const attribute=(name:string,v:Float32Array)=>geometry.setAttribute(name,new T.InstancedBufferAttribute(v,4))
  attribute(local?'nozzle':'edge',pos)
  attribute(local?'trail':'wave',detail)
  if(!local)attribute('source',emit)
  for(let start=0;start<n;start+=3000)queue.push(()=>{
    for(let i=start;i<Math.min(start+3000,n);i++){
      const j=4*i,theta=random()*TAU,h=random()*2-1,r=Math.sqrt(1-h*h)
      pos[j]=Math.cos(theta)*r
      pos[j+1]=Math.sin(theta)*r
      pos[j+2]=h
      const star=massive[i%massive.length]
      if(local)pos[j+3]=i%2
      else{
        star.pos.toArray(emit,j)
        emit[j+3]=.69+1.59*random()+star.power
        pos[j+3]=star.power*1.93+.19
      }
      for(let k=0;k<4;k++)detail[j+k]=random()
      if(!local)detail[j+3]+=.56
    }
  })
  return geometry
}

export class ArchesLayers {
  readonly queue:Work=[]
  readonly texture=turbulence(this.queue,4850)
  private matrix=new T.Matrix4()
  readonly u={
    sensor:{value:new T.Matrix3()},orbit:{value:new T.Matrix3()},eye:{value:V()},observer:{value:V()},
    field:{value:new T.Vector2()},resolution:{value:new T.Vector2()},focal:{value:1},zoom:{value:1},
    age:{value:0},level:{value:0},sampleLimit:{value:new T.Vector2()},ambient:{value:0},localLight:{value:1},redness:{value:0},
    cells:{value:this.texture},originA:{value:V()},originB:{value:V()},axis:{value:V()},apex:{value:V()},
    radiusA:{value:radiusA},radiusB:{value:radiusB},gap:{value:0},orbitPhase:{value:0},
    nearPair:{value:0},xray:{value:0},gas:{value:0}
  }
  readonly sky=population(this.u,this.queue)
  readonly discs=screenLayer('F2 • tidal photospheres',this.u,orbit+granules+stars,-1560)
  private readonly shock=bow()
  readonly front=layer('F2 • wind collision',this.shock,this.u,orbit+plane,orbit+plasma,-1540)
  readonly streams=layer('F2 • stellar winds',streamlines(this.queue,true),this.u,orbit+wind,thread,-1530)
  readonly halo=layer('Arches • diffuse X-ray emission',streamlines(this.queue,false),this.u,gas,thread,-1680)
  readonly clouds=screenLayer('Arches • illuminated molecular gas',this.u,cloud+veil,-1800)
  readonly diffuse=new T.Scene()
  readonly filaments=screenLayer('Arches • arched filaments',this.u,cloud+rims,-1790)
  private readonly distant=this.filaments.clone()
  private target:T.WebGLRenderTarget
  readonly image:T.Mesh
  readonly meshes:T.Object3D[]
  constructor(private renderer:T.WebGLRenderer,private quality:()=>number){
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.target=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
    this.clouds.material.defines.DEPTH_SAMPLES=compact?12:20
    this.diffuse.add(this.clouds,this.distant,this.halo)
    this.image=screenLayer('Arches • diffuse light',{dust:{value:this.target.texture}},`
      uniform sampler2D dust;
      varying vec2 q;
      void main(){gl_FragColor=texture2D(dust,q);}`,-1810)
    this.meshes=[...Object.values(this.sky),this.image,this.filaments,this.discs,this.front,this.streams]
  }
  release(){this.target.setSize(1,1)}
  // Integrate the broad emission and the absorbing column offscreen.
  // Point sources and the close binary always use the full sensor.
  render=(camera:T.PerspectiveCamera)=>{
    const r=this.renderer,old=r.getRenderTarget(),alpha=r.getClearAlpha(),f=this.u.focal
    const orig=f.value,{width,height}=r.domElement
    const pixels=(this.quality()===2?1900000:1060000)*(compact?.49:1)
    const scale=Math.min(1,Math.sqrt(pixels/(width*height)))
    this.target.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
    try{
      r.setClearAlpha(0)
      f.value=orig*this.target.height/height
      r.setRenderTarget(this.target)
      r.clear()
      r.render(this.diffuse,camera)
    }finally{
      f.value=orig
      r.setRenderTarget(old)
      r.setClearAlpha(alpha)
    }
  }
  update(v:ArchesView,ar:number,height:number){
    const {u,sky}=this,{t,zoom,eye,stars,observer,near,close}=v
    u.sensor.value.setFromMatrix4(this.matrix.makeRotationFromQuaternion(v.camera))
    u.orbit.value.setFromMatrix4(this.matrix.makeRotationFromQuaternion(v.pairCamera))
    u.eye.value.copy(eye)
    u.observer.value.copy(observer)
    u.field.value.set(ar,1).multiplyScalar(halfH/zoom)
    u.focal.value=height*zoom/(2*halfH)
    u.resolution.value.set(height*ar,height)
    u.zoom.value=zoom
    u.age.value=t
    u.originA.value.copy(stars.a)
    u.originB.value.copy(stars.b)
    u.axis.value.copy(stars.axis)
    u.apex.value.copy(stars.shock)
    u.orbitPhase.value=stars.turns
    u.gap.value=stars.gap
    u.ambient.value=v.ambient
    u.xray.value=v.xray
    u.gas.value=v.gas
    u.localLight.value=(1-.69*near)*(1-.68*close)*(1-.43*v.gas)
    u.redness.value=.54*smooth(4,52,eye.length())
    // The integrated glint gives way to individual members once the
    // cluster spans a few resolution elements.
    const extent=u.focal.value/Math.max(.01,eye.length())
    // Use angular size for the handoff, independent of device pixel
    // ratio. Only the work needed to sample that light is pixel based.
    u.level.value=smooth(1/920,1/96,1/Math.max(.01,eye.length()))
    // Thousands of faint stars in one pixel serialize HDR blending.
    // Stratify the unresolved light before it hits a single tile. The
    // bright spectroscopic members remain independent throughout.
    const count=sky.members.geometry.getAttribute('position').count
    const limit=count*(.009+1.325*smooth(3,Math.max(6,Math.min(254,height*.124)),extent))
    const low=limit*.75,s=Math.max(0,Math.min(1,(count-low)/(limit-low)))
    const total=Math.min(count,low)+(limit-low)*(s-s**3+.5*s**4)
    u.sampleLimit.value.set(limit,count/total)
    sky.members.geometry.setDrawRange(0,Math.min(count,Math.ceil(limit)))
    u.nearPair.value=smooth(23,4,observer.length())
    sky.members.visible=sky.bright.visible=u.level.value>.00001
    this.image.visible=v.ambient>.00001
    sky.bulge.visible=this.image.visible&&u.level.value>.00001
    // When exposing for the pair, the distant infrared ridges are
    // faint behind the wind. Composite them with the broader medium.
    // On approach and departure, resolve them at the sensor pitch.
    this.distant.visible=near===1&&this.quality()!==2
    this.filaments.visible=this.image.visible&&!this.distant.visible
    this.halo.visible=v.gas>0
    this.shock.instanceCount=v.xray>0?3:1
    this.front.visible=this.streams.visible=u.nearPair.value>.00001
    this.discs.visible=Math.min(v.dA,v.dB)<3.4*u.focal.value
  }
}
