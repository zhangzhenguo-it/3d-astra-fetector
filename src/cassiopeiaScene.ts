import * as T from 'three'
import {arcturusLegLY,casLegLY,cygnusLegLY,lightYear} from './astrometry'
import {giantFirst} from './arcturus'
import {cco,echoCentre,kick,remnant} from './cassiopeia'
import {curtain,echoLayers,ejectaCloud,fibres,opening,shockFront} from './cassiopeiaGas'
import {casAxes,casFraming,casViews,casWide,localEye,type CasAxes,type CasView} from './cassiopeiaView'
import {fit} from './choreography'
import {hdeRadius} from './cygnus'
import {crossingField} from './cygnusGas'
import {compact} from './files'
import {convectionField} from './giantGas'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import {apparentSine,rayAngles,raySamples} from './neutronGravity'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import gas from './shaders/remnant.glsl?raw'
import cloud from './shaders/casCloud.vert.glsl?raw'
import grain from './shaders/casCloud.frag.glsl?raw'
import rim from './shaders/shock.vert.glsl?raw'
import shock from './shaders/shock.frag.glsl?raw'
import threads from './shaders/filaments.vert.glsl?raw'
import strands from './shaders/filaments.frag.glsl?raw'
import veil from './shaders/veil.vert.glsl?raw'
import lace from './shaders/veil.frag.glsl?raw'
import wake from './shaders/thermalEcho.vert.glsl?raw'
import echo from './shaders/thermalEcho.frag.glsl?raw'
import neutron from './shaders/neutron.frag.glsl?raw'
import stars from './shaders/crossing.vert.glsl?raw'
import point from './shaders/crossing.frag.glsl?raw'

const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const blend={transparent:true,depthWrite:false,premultipliedAlpha:true}
const source=V(.41,.82,1.97),far=V(.399,.691,1.48),shell=V(1.32,.607,.385)
const cold=new T.Color(0x83c9ff),hot=new T.Color(0xffad6d),green=new T.Color(0x90ffda)
const plate=/*glsl*/`
  uniform vec2 field;
  varying vec3 optic;
  void main(){
    optic=vec3(position.xy*field,-1.);
    gl_Position=projectionMatrix*vec4(0.,0.,-9300.,1.);
    gl_Position.xy=position.xy*gl_Position.w;
  }`
function chart(){
  const texture=new T.DataTexture(rayAngles(),raySamples,1,T.RGFormat,T.FloatType)
  texture.needsUpdate=true
  return texture
}
function outside(x:number,y:number){
  return smooth(.69,.417,Math.max(Math.abs(x),Math.abs(y)))
}
function field(){
  const uniforms={
    attitude:{value:new T.Matrix3()},cruise:{value:V()},height:{value:1},
    zoom:{value:1},pulseTime:{value:0},starPower:{value:0}
  }
  const m=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({uniforms,
    vertexShader:stars,fragmentShader:point,...add}))
  m.frustumCulled=false
  m.renderOrder=-1900
  return m
}
export class CassiopeiaScene {
  readonly root=new T.Group()
  readonly gas=new T.Group()
  readonly u={
    gasSamples:{value:V()},fibreSamples:{value:V()},
    age:{value:0},years:{value:0},lens:{value:1},level:{value:1},density:{value:1},
    turbulence:{value:null as T.Data3DTexture|null},oxygen:{value:1},shock:{value:1},sheetLight:{value:1},
    opening:{value:opening},echoCentre:{value:echoCentre},scaleLy:{value:1},focal:{value:1},
    sensor:{value:new T.Matrix3()},sidereal:{value:new T.Matrix3()},eye:{value:V()},
    pixel:{value:1},r:{value:8},field:{value:new T.Vector2()},limb:{value:1},
    compactness:{value:cco.compactness},lapse:{value:cco.lapse},skyLight:{value:1},
    lensPower:{value:1},surfacePower:{value:1},starLight:{value:1},shine:{value:1},
    reference:{value:localEye(336).negate()},reference2:{value:localEye(354).negate()},
    table:{value:chart()},galaxy:{value:null as T.Texture|null},nebula:{value:1},
    remnantSky:{value:null as T.CubeTexture|null}
  }
  readonly binary=new Beacon(far.toArray())
  readonly distant=new Beacon(shell.toArray())
  readonly xray=new Beacon(source.toArray())
  readonly past=field()
  readonly field=field()
  readonly core=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.u,vertexShader:plate,fragmentShader:neutron,...blend
  }))
  private mist(geometry:T.BufferGeometry,name:string,order:number,vertex:string,frag:string,absorb=false,layer?:number){
    const mat=new T.ShaderMaterial({uniforms:this.u,side:T.DoubleSide,
      vertexShader:'#define GAS_VERTEX\n'+gas+vertex,fragmentShader:gas+frag,
      defines:layer===undefined?{}:{FRONT:layer},...absorb?blend:add})
    mat.forceSinglePass=true
    const mesh=new T.Mesh(geometry,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=order
    mesh.name=name
    return mesh
  }
  readonly ejecta=this.mist(new T.BufferGeometry(),'Cas A • Webb emission knots',-97,cloud,grain)
  readonly web=this.mist(new T.BufferGeometry(),'Oxygen web and ejecta fingers',-96,threads,strands)
  readonly sheet=this.mist(curtain(),'Perforated circumstellar sheet',-93,veil,lace,true)
  readonly reflection=this.mist(echoLayers(),'Thermal echo • 170 ly behind Cas A',-105,wake,echo)
  readonly layers=['Forward shock','Heated dust','Reverse shock'].map((name,i)=>
    this.mist(shockFront(i),name,-101+i,rim,shock,true,i))
  readonly ready:Promise<void>
  private capture?:{scene:T.Scene,camera:T.CubeCamera,face:number}
  private aspect=0
  private axes!:CasAxes
  private rotation=new T.Matrix4()
  loaded=false
  constructor(private stage:Stage,preload:boolean){
    this.root.name='Cassiopeia A'
    this.gas.name='The expanding remnant'
    this.core.name='Carbon atmosphere and Schwarzschild lens'
    this.core.frustumCulled=false
    this.core.renderOrder=-72
    this.gas.add(...this.layers,this.ejecta,this.web,this.sheet)
    this.root.add(this.past,this.field,this.gas,this.reflection,this.core,this.binary.mesh,this.distant.mesh,this.xray.mesh)
    this.root.visible=false
    stage.cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    const [parcels,texture]=await Promise.all([ejectaCloud(),convectionField(preload,232327)])
    this.ejecta.geometry=parcels
    this.u.turbulence.value=texture
    if(preload)await new Promise(requestAnimationFrame)
    this.web.geometry=fibres()
    this.stage.cinema.preflight(this.root,[texture,this.u.table.value])
    this.loaded=true
  }
  private setAxes(ar:number){
    this.aspect=ar
    const {heading,previous}=this.axes=casAxes(ar)
    this.past.geometry.dispose()
    this.field.geometry.dispose()
    this.past.geometry=crossingField(previous.heading,cygnusLegLY)
    this.field.geometry=crossingField(heading,casLegLY,11000)
  }
  private backdrop(v:CasView,h:number){
    const {sky}=this.stage
    sky.aim(this.aspect,h,v.t+2607,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/v.zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.45+.26*Math.sin((494+v.t)*.023),.33+.18*Math.sin(v.t*.042),v.hand)
    const swap=smooth(-173,-69,v.t)
    for(const stars of [this.past,this.field]){
      const first=stars===this.past
      const u=stars.material.uniforms
      u.attitude.value.copy(sky.u.attitude.value)
      u.cruise.value.copy(v.sky).sub(first?this.axes.previous.last.sky:this.axes.previous.target)
      u.height.value=h
      u.zoom.value=v.zoom
      u.pulseTime.value=v.t+(first?494:0)
      u.starPower.value=(first?1-swap:swap)*Math.min(1,v.skyLight)
      stars.visible=u.starPower.value>.001
    }
  }
  private lights(v:CasView,h:number){
    const {t,star,shell:sn,binary,ly,oldVector}=v
    const {cinema}=this.stage
    this.binary.mesh.visible=this.distant.mesh.visible=this.xray.mesh.visible=false
    if(binary.visible&&t< -156){
      const d=v.zoom*hdeRadius/(oldVector.length()*lightYear*halfH)
      const log=Math.log2(d)
      const flux=(.812+.19*smooth(-29,-13,log)+.194*smooth(-13,-6,log))*smooth(-156,-175,t)
      this.binary.show({...binary,d,flux,depth:15100},this.aspect,h)
      const power=.044*smooth(-32,-19,log)+.149*smooth(-18,-9,log)+.642*smooth(-9,-2,log)
      cinema.flares[1].set(binary.x,binary.y,power*flux*outside(binary.x,binary.y))
      cinema.glowColors[1].copy(far)
    }
    if(sn.visible&&ly>130){
      const d=v.zoom*remnant.shell/(halfH*ly)
      const flux=.71*smooth(-173,-154,t)*smooth(.079,.014,d)
      this.distant.show({...sn,d,flux,depth:15900},this.aspect,h)
      cinema.flares[2].set(sn.x,sn.y,.072*flux*outside(sn.x,sn.y))
      cinema.glowColors[2].copy(shell)
    }
    if(star.visible&&Math.max(Math.abs(star.x),Math.abs(star.y))<.77){
      const {d,x,y}=star
      const log=Math.log2(Math.max(1e-19,d))
      // A radio-quiet CCO. Fade into the X-ray band only after crossing
      // the foreground, then resolve the same point into the thermal disc.
      const gain=pulse(166,189,390,402,t)
      const flux=gain*(.54+.29*smooth(-36,-19,log)+.56*smooth(-21,-6,log))
      this.xray.show({...star,depth:8900,flux},this.aspect,h)
      const power=.046+.093*smooth(-33,-16,log)+.36*smooth(-16,-6,log)+.28*smooth(-6,-3,log)
      cinema.flares[3].set(x,y,power*flux*outside(x,y)*smooth(.54,.083,d))
      cinema.glowColors[3].copy(source)
    }
  }
  private detail(mesh:T.Mesh,uniform:T.Vector3,fraction:number){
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
  private shellState(t:number,scale:number,zoom:number,focal:number,level:number){
    const u=this.u
    // Accumulate about twenty years of differential expansion as the
    // probe approaches. Near the CCO, motion on a light-year scale stops.
    u.years.value=(Math.min(210,Math.max(-9,t))-149)*.103+Math.max(0,t-384)*.16
    const size=2*remnant.shell*focal*scale/18000
    const lod=smooth(0,304,size)
    this.detail(this.ejecta,u.gasSamples.value,.005+lod*1.32)
    this.detail(this.web,u.fibreSamples.value,.004+lod*1.32)
    u.age.value=t
    u.scaleLy.value=scale
    u.focal.value=focal
    u.lens.value=zoom
    u.level.value=level*(.72-.29*pulse(68,84,130,155,t))
    u.density.value=1-.32*smooth(163,190,t)+.32*smooth(391,409,t)
    u.oxygen.value=.204+1.13*pulse(136,157,194,211,t)+.37*pulse(385,393,399,403,t)
    u.shock.value=.91+.58*pulse(72,88,106,121,t)
    u.sheetLight.value=.55+.71*pulse(114,136,154,161,t)
  }
  // Once the last 0.002 ly has gone by, the same filaments remain fixed
  // to well below a pixel throughout the km pass. Render all directions
  // once, from the actual kicked position. Sampling this radiance cube
  // along bent rays preserves knots well outside the camera's field.
  private surround(t:number){
    if(this.u.remnantSky.value||t<193||t>=387)return
    // Spread the six directions across the approach. A seek directly
    // into the lens shot still builds every missing face before display.
    const end=Math.min(6,1+Math.floor((t-193)/2))
    if(this.capture&&this.capture.face>=end)return
    const r=this.stage.cinema.renderer
    const size=compact?512:1024
    if(!this.capture){
      const cube=new T.WebGLCubeRenderTarget(size,{
        type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
        generateMipmaps:false,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
      const scene=new T.Scene(),camera=new T.CubeCamera(1,150000,cube)
      camera.coordinateSystem=r.coordinateSystem
      camera.updateCoordinateSystem()
      camera.updateMatrixWorld()
      const volume=this.gas.clone()
      volume.visible=true
      volume.position.copy(kick).multiplyScalar(-1800)
      volume.scale.setScalar(1800)
      volume.quaternion.identity()
      scene.add(volume)
      this.capture={scene,camera,face:0}
    }
    const {camera,scene}=this.capture,cube=camera.renderTarget
    this.shellState(236,1800,1,size/2,1)
    const clear=r.autoClear,target=r.getRenderTarget(),side=r.getActiveCubeFace(),level=r.getActiveMipmapLevel()
    try{
      r.autoClear=true
      while(this.capture.face<end){
        const face=this.capture.face
        cube.texture.generateMipmaps=face===5
        r.setRenderTarget(cube,face)
        r.render(scene,camera.children[face] as T.PerspectiveCamera)
        this.capture.face++
      }
    }finally{
      r.setRenderTarget(target,side,level)
      r.autoClear=clear
    }
    if(this.capture.face===6){
      this.u.remnantSky.value=cube.texture
      this.capture=undefined
    }
  }
  private survey(v:CasView,h:number){
    const {t,r,ly,observer,zoom,star}=v
    const {u,gas,reflection,core}=this
    const lens=pulse(209,217,381,387,t)
    const focal=zoom*h/(2*halfH)
    const diameter=2*remnant.shell*focal/Math.max(1.,ly)
    this.surround(t)
    const scale=18000/Math.max(ly,12)
    gas.visible=lens<1&&diameter>4&&t> -162
    reflection.visible=t>15&&t<91
    const level=smooth(4,36,diameter)*smooth(-162,-132,t)
    this.shellState(t,scale,zoom,focal,level)
    for(const m of [gas,reflection]){
      if(!m.visible)continue
      const s=m===gas?scale:141
      m.quaternion.copy(v.camera).invert()
      m.scale.setScalar(s)
      m.position.copy(observer).multiplyScalar(-s).applyQuaternion(m.quaternion)
    }
    core.visible=lens>0
    u.surfacePower.value=smooth(.36,3.4,star.d*h)
    if(!core.visible)return
    u.field.value.set(this.aspect,1).multiplyScalar(halfH/zoom)
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.camera))
    u.sidereal.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.frame))
    u.eye.value.copy(v.eye)
    u.pixel.value=1/focal
    u.r.value=r
    u.limb.value=apparentSine(r)
    u.galaxy.value=this.stage.sky.u.galaxy.value
    u.skyLight.value=v.skyLight
    u.shine.value=smooth(.002,.057,star.d)
    u.lensPower.value=lens
    u.nebula.value=1-.67*pulse(220,247,307,325,t)-.44*pulse(307,325,365,383,t)
    u.starLight.value=.86*pulse(309,326,360,371,t)
  }
  draw(sec:number){
    const {stage}=this
    const {cinema,craft,journey,aspect:ar}=stage
    if(ar!==this.aspect)this.setAxes(ar)
    this.root.visible=true
    const h=cinema.resolution.y
    const v=casViews(sec,ar,this.axes,viewport.height)
    const {t,hand,star}=v,cue=t+2607
    this.backdrop(v,h)
    this.lights(v,h)
    this.survey(v,h)
    const {x,y,z,rx,ry,rz}=casFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz)
    const ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const wide=casWide(sec)+smooth(309,323,t+494)*(1-hand)
    const drive=mix(.926,.976,hand)*smooth(-2,-29,t)+.23*pulse(64,72,78,91,t)+
      .146*pulse(103,114,120,135,t)+.53*pulse(168,191,210,234,t)+
      .64*pulse(361,375,384,395,t)+.951*smooth(400,422,t)
    craft.deploy(1)
    craft.thrust(drive,cue,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust,prev=this.axes.previous
    const drift=prev.previous.dustStart+arcturusLegLY*(1-giantFirst)+
      (t+663)*.37+v.sky.distanceTo(prev.last.sky)*.013
    dust.update(528,drive,h,cue+drift,drive*.792)
    dust.u.level.value*=1-.78*wide
    if(star.visible) dust.u.focus.value.set(star.x*ar,star.y).multiplyScalar(2*halfH*
      (pulse(-154,-131,-25,-9,t)+pulse(182,191,216,228,t)))
    const close=pulse(206,236,375,395,t),interior=pulse(69,88,176,203,t)+pulse(384,396,405,419,t)
    const light=v.eye.clone().negate().applyQuaternion(v.camera.clone().invert())
    const rim=V(.25,.85,.319)
    const key=v.oldVector.clone().normalize().lerp(light,hand).addScaledVector(rim,mix(.56,.37,hand))
    key.addScaledVector(V(Math.cos(t*.153),.29,Math.sin(t*.14)),interior*.73).normalize()
    const {sun,kicker,bounce}=stage
    stage.lights(key,ship.position,7.3)
    const hydrogen=pulse(26,66,122,143,t)+pulse(392,402,415,442,t)
    const teal=pulse(117,142,171,202,t)
    const power=close*smooth(.05,.791,star.d)
    sun.color.setHex(0x9fc7ff).lerp(hot,hydrogen).lerp(green,teal).lerp(cold,close)
    sun.intensity=2.892+1.83*interior+3.38*close+2.84*power
    kicker.color.setHex(0x9fc7ff).lerp(hot,.39*hand+.43*interior)
    kicker.intensity=1.447+.694*interior+1.12*power
    bounce.intensity=.332+.094*interior-.18*power
    cinema.scene.environmentIntensity=.293-.107*close
    cinema.exposure=1.011-.11*interior-.183*power
  }
}
