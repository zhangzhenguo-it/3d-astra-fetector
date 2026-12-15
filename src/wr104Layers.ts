import * as T from 'three'
import {screenLayer} from './eagleLayers'
import {compact} from './files'
import {halfH,mix,pulse,rng,smooth,TAU,V} from './math'
import {apex,carbon,carbonRadius,extent,ob,obRadius,pitch} from './wr104'
import {angleAt,bend,coneAngle,launchTurn,trailDistance,trailRim} from './wr104Flow'
import type {WRView} from './wr104View'
import flow from './shaders/wrFlow.glsl?raw'
import cells from './shaders/granulation.glsl?raw'
import surface from './shaders/wrStars.frag.glsl?raw'
import curtain from './shaders/wrSheet.vert.glsl?raw'
import shock from './shaders/wrSheet.frag.glsl?raw'
import clumps from './shaders/wrMotes.vert.glsl?raw'
import smoke from './shaders/wrMotes.frag.glsl?raw'
import threads from './shaders/wrWind.vert.glsl?raw'
import wind from './shaders/wrWind.frag.glsl?raw'

type Uniforms=Record<string,T.IUniform>
type Batch=()=>void
// Split creation of the seeded fields across the last seconds of M16.
// A direct seek runs the same batches immediately, in the same order.
function batches(queue:Batch[],n:number,chunk:number,fill:(start:number,end:number)=>void){
  for(let i=0;i<n;i+=chunk)queue.push(()=>fill(i,Math.min(n,i+chunk)))
}
export function turbulence(queue:Batch[],seed=104){
  const n=64,random=rng(seed)
  const bytes=new Uint8Array(n*n*n*4)
  batches(queue,bytes.length,131072,(start,end)=>{
    for(let j=start;j<end;j++)bytes[j]=random()*256
  })
  const texture=new T.Data3DTexture(bytes,n,n,n)
  texture.format=T.RGBAFormat
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
function layer(name:string,geometry:T.BufferGeometry,uniforms:Uniforms,vertex:string,fragment:string,order:number){
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,premultipliedAlpha:true,
    side:T.DoubleSide,vertexShader:flow+vertex,fragmentShader:flow+fragment})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geometry,mat)
  mesh.frustumCulled=false
  mesh.name=name
  mesh.renderOrder=order
  return mesh
}

// The meridians are fine at the rounded apex, coarser downstream and
// equally spaced in launch phase on the old coils. Index near to far
// so the driver can omit entire turns in close-up.
function shell(u:Uniforms,queue:Batch[]){
  const g=new T.BufferGeometry(),distances:number[]=[]
  const n=compact?36:64,steps=(compact?104:176)*30
  for(let j=0;j<=88;j++)distances.push(2.2*(j/88)**2)
  for(let j=1;j<=149;j++)distances.push(2.2+47.8*(j/149)**1.48)
  for(let j=1;j<=steps;j++)distances.push(50+(extent-50)*j/steps)
  // Allocate the GPU buffers directly. Growing JS arrays for two
  // million indices during playback caused a long frame on departure.
  const data=new Float32Array(distances.length*n*3)
  const indices=new Uint32Array((distances.length-1)*n*6)
  batches(queue,distances.length,1024,(start,end)=>{
    let m=Math.max(0,start-1)*n*6
    for(let i=start;i<end;i++)for(let j=0;j<n;j++){
      const x=i*n+j,k=x*3
      data[k]=distances[i]
      data[k+1]=i?data[j*3+1]:Math.cos(j*TAU/n)
      data[k+2]=i?data[j*3+2]:Math.sin(j*TAU/n)
      if(i){
        const y=i*n+(j+1)%n
        indices[m++]=x-n;indices[m++]=y-n;indices[m++]=x
        indices[m++]=y-n;indices[m++]=y;indices[m++]=x
      }
    }
  })
  g.setAttribute('position',new T.BufferAttribute(data,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  // Three still needs a centre for transparent sorting with culling off.
  // The input is (distance, cos θ, sin θ). Bound this unit cylinder
  // once, so jumping to 2 ly never scans the full buffer three times.
  g.boundingSphere=new T.Sphere(V(extent/2,0,0),extent/2+1)
  // Partition at shared rows. The bow and the first bright turns
  // benefit from full-resolution MSAA. Old folds behind them accumulate
  // on a separate sensor, with no duplicate triangles at the join.
  const section=()=>{
    const part=new T.BufferGeometry()
    part.setIndex(g.index)
    part.setAttribute('position',g.getAttribute('position'))
    part.boundingSphere=g.boundingSphere
    return part
  }
  const inner=layer('WR 104 • shocked sheet and inner spiral',section(),u,curtain,shock,-1471)
  // Beyond two pitches the gas has already condensed and the tracked
  // clump has faded. Both outer bands share the dust-only shader.
  const mesh=layer('WR 104 • warm folds',g,u,curtain,shock,-1470)
  mesh.material.defines={WR_DUST_ONLY:1}
  const outer=new T.Mesh(section(),mesh.material)
  outer.name='WR 104 • cold folds'
  outer.frustumCulled=false
  outer.renderOrder=-1469
  const split=distances.findIndex(s=>s>=2*pitch)
  const cold=distances.findIndex(s=>s>=9*pitch)
  return {mesh,inner,outer,limit:(s:number)=>{
    let lo=0,hi=distances.length-1
    while(lo<hi){
      const k=(lo+hi)>>1
      if(distances[k]<s)lo=k+1
      else hi=k
    }
    const first=Math.min(split,lo),last=Math.min(cold,lo)
    inner.geometry.setDrawRange(0,first*n*6)
    g.setDrawRange(first*n*6,(last-first)*n*6)
    outer.geometry.setDrawRange(last*n*6,(lo-last)*n*6)
    inner.visible=true
    mesh.visible=last>first
    outer.visible=lo>last
  }}
}

function strip(sections:number,quad=false){
  const g=new T.InstancedBufferGeometry()
  const p=[],ix=[]
  for(let i=0;i<=sections;i++){
    const x=quad?2*i/sections-1:i/sections
    p.push(x,-1,0,x,1,0)
    const k=2*i
    if(i)ix.push(k-2,k-1,k,k-1,k+1,k)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(ix)
  return g
}

function particles(u:Uniforms,queue:Batch[],name:string,lifetime:number,count:number,mode:number,seed:number){
  const g=strip(1,true),random=rng(seed)
  const n=compact?Math.round(count*.54):count
  const spawn=new Float32Array(n*4),offset=new Float32Array(n*4)
  const normal=()=>random()+random()+random()-1.5,tracer=mode===2
  batches(queue,spawn.length,48000,(start,end)=>{
    for(let j=start;j<end;j+=4){
      spawn[j]=tracer?normal():lifetime*random()
      spawn[j+1]=tracer?normal()*.118:TAU*random()
      spawn[j+2]=random()
      spawn[j+3]=random()
      offset[j]=normal()*(tracer?.49:1)
      offset[j+1]=normal()
      offset[j+2]=random()
      offset[j+3]=normal()
    }
  })
  g.instanceCount=n
  g.setAttribute('birth',new T.InstancedBufferAttribute(spawn,4))
  g.setAttribute('offsetWR',new T.InstancedBufferAttribute(offset,4))
  return layer(name,g,{...u,modeWR:{value:mode},lifetime:{value:lifetime},population:{value:n}},clumps,smoke,-1400+mode)
}

function winds(u:Uniforms,queue:Batch[]){
  const random=rng(2415),g=strip(5),n=compact?14000:32000
  const nozzle=new Float32Array(n*4),emission=new Float32Array(n*4)
  batches(queue,nozzle.length,48000,(start,end)=>{
    for(let j=start;j<end;j+=4){
      const z=2*random()-1,r=Math.sqrt(1-z*z),a=random()*TAU
      nozzle[j]=Math.cos(a)*r
      nozzle[j+1]=Math.sin(a)*r
      nozzle[j+2]=z
      nozzle[j+3]=random()
      for(let k=0;k<4;k++)emission[j+k]=random()
    }
  })
  g.instanceCount=n
  g.setAttribute('nozzle',new T.InstancedBufferAttribute(nozzle,4))
  g.setAttribute('emission',new T.InstancedBufferAttribute(emission,4))
  return layer('WR 104 • WC9 and OB winds',g,{...u,windCount:{value:32000/n},
    speedRatio:{value:ob.speed/carbon.speed}},threads,wind,-1440)
}

// The cold folds and the soft clumps overlap dozens of times in a
// side view. Accumulate their premultiplied light without the four
// depth samples used by the spacecraft. Thin winds, individual grains,
// the tracked parcel and both photospheres stay on the main sensor.
class PlumePass {
  readonly scene=new T.Scene()
  readonly image:T.Mesh
  readonly target:T.WebGLRenderTarget
  constructor(renderer:T.WebGLRenderer,order:number,name:string,...objects:T.Mesh[]){
    this.scene.add(...objects)
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.target=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
    this.image=screenLayer(name,{layer:{value:this.target.texture}},`
      uniform sampler2D layer;
      varying vec2 q;
      void main(){gl_FragColor=texture2D(layer,q);}`,order)
  }
  size(width:number,height:number,pixels:number){
    const scale=Math.min(1,Math.sqrt(pixels/(width*height)))
    this.target.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
  }
}

export class WRLayers {
  private rotation=new T.Matrix4()
  readonly queue:Batch[]=[]
  readonly texture=turbulence(this.queue)
  readonly u={
    sensor:{value:new T.Matrix3()},field:{value:new T.Vector2()},eye:{value:V()},focal:{value:1},
    cells:{value:this.texture},axis:{value:V()},primary:{value:V()},secondary:{value:V()},
    radiusA:{value:carbonRadius},radiusB:{value:obRadius},age:{value:0},turns:{value:0},
    angle:{value:0},pitch:{value:pitch},apex:{value:apex},bend:{value:bend},spread:{value:coneAngle},
    plume:{value:0},nearWind:{value:0},reach:{value:extent},stageLight:{value:1},
    midIR:{value:0},dustExposure:{value:1},launchOrbit:{value:launchTurn},closePass:{value:0},
    tag:{value:0},traceRadius:{value:0},traceRim:{value:trailRim}
  }
  readonly sheet=shell(this.u,this.queue)
  readonly streams=winds(this.u,this.queue)
  readonly bow=particles(this.u,this.queue,'WR 104 • turbulent bow',5.8,12800,0,123)
  readonly birth=particles(this.u,this.queue,'WR 104 • condensation front',84,22400,0,141)
  readonly grains=particles(this.u,this.queue,'WR 104 • carbon grains',128,53000,1,146)
  readonly knot=particles(this.u,this.queue,'WR 104 • moving parcel',120,4300,2,148)
  readonly inner=particles(this.u,this.queue,'WR 104 • warm dust',1200,38500,0,152)
  readonly outer=particles(this.u,this.queue,'WR 104 • infrared envelope',extent,48600,0,158)
  readonly stars=screenLayer('WR 104 • photospheres',this.u,flow+cells+surface,-1330)
  readonly folds:PlumePass
  readonly cold:PlumePass
  readonly haze:PlumePass
  readonly meshes:T.Mesh[]
  constructor(private renderer:T.WebGLRenderer,private quality:()=>number){
    this.folds=new PlumePass(renderer,-1470,'WR 104 • illuminated folds',this.sheet.mesh)
    this.cold=new PlumePass(renderer,-1469,'WR 104 • outer envelope',this.sheet.outer)
    this.haze=new PlumePass(renderer,-1400,'WR 104 • diffuse dust',this.bow,this.birth,this.inner,this.outer)
    this.meshes=[this.sheet.inner,this.folds.image,this.cold.image,this.streams,this.haze.image,this.grains,this.knot,this.stars]
  }
  release(){
    this.folds.target.setSize(1,1)
    this.cold.target.setSize(1,1)
    this.haze.target.setSize(1,1)
  }
  render=(camera:T.PerspectiveCamera)=>{
    const r=this.renderer,{width,height}=r.domElement,{folds,cold,haze}=this
    const old=r.getRenderTarget(),alpha=r.getClearAlpha(),focal=this.u.focal.value
    const fine=this.quality()===2
    try{
      r.setClearAlpha(0)
      for(const pass of [folds,cold,haze]){
        if(!pass.image.visible)continue
        const pixels=pass===folds?(fine?2200000:1350000):pass===cold?(fine?790000:445000):(fine?680000:340000)
        pass.size(width,height,pixels*(compact?.52:1))
        this.u.focal.value=focal*pass.target.height/height
        r.setRenderTarget(pass.target)
        r.clear()
        r.render(pass.scene,camera)
      }
    }finally{
      this.u.focal.value=focal
      r.setRenderTarget(old)
      r.setClearAlpha(alpha)
    }
  }
  update(v:WRView,ar:number,height:number){
    const {u}=this,{t,turns,stars,observer}=v
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.camera))
    u.field.value.set(ar,1).multiplyScalar(halfH/v.zoom)
    u.eye.value.copy(observer)
    u.focal.value=height*v.zoom/(2*halfH)
    u.age.value=t
    u.turns.value=turns
    u.angle.value=angleAt(turns)
    u.axis.value.copy(stars.axis)
    u.primary.value.copy(stars.wr)
    u.secondary.value.copy(stars.ob)
    const d=observer.length(),size=extent*u.focal.value/d
    u.plume.value=smooth(6,89,size)
    u.reach.value=Math.min(extent,Math.max(d*6.4,92))
    u.midIR.value=pulse(3620,14100,26100,165000,d)
    // Keep the stars as a fixed reference as bright ridges expand
    // across the frame. Open the infrared band on the first pullback,
    // then ease its gain down again while passing the shells in profile.
    const approach=.29+.38*smooth(850,12400,d)
    u.dustExposure.value=mix(approach,1,smooth(17,34,t))*(1-.46*pulse(175,192,204,220,t))
    u.stageLight.value=smooth(180,2340,d)
    u.nearWind.value=v.nearWind
    u.closePass.value=v.closePass
    // Keep the tracked material distinct until the binary has completed
    // the full orbit, then let it merge into the surrounding dust.
    u.tag.value=pulse(460,466,592,606,t)
    u.traceRadius.value=trailDistance(turns)
    for(const mesh of this.meshes)mesh.visible=false
    if(u.plume.value<=.00001)return
    this.sheet.limit(u.reach.value)
    this.folds.image.visible=this.sheet.mesh.visible
    this.cold.image.visible=this.sheet.outer.visible
    this.inner.visible=d<26000
    this.outer.visible=d>97&&d<160000
    this.birth.visible=d<2300
    this.grains.visible=d<730
    this.bow.visible=d<147
    this.haze.image.visible=this.bow.visible||this.birth.visible||this.inner.visible||this.outer.visible
    this.knot.visible=u.tag.value>.0001
    this.streams.visible=u.nearWind.value>.0001
    this.stars.visible=d<1+obRadius*u.focal.value*3.5
  }
}
