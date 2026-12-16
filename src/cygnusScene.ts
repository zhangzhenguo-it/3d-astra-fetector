import * as T from 'three'
import {redFlux,redTint} from './betelgeuse'
import {redWide} from './betelgeuseView'
import {cygnusLegLY} from './astrometry'
import {fit} from './choreography'
import {cygnus,cygnusKeys,jetPitch,massFraction,orbitView,pairRadii,phaseAt} from './cygnus'
import {crossingField,donorGeometry,jetGeometry,outflow} from './cygnusGas'
import {integrateRayColumns,rayHeight,rayWidth} from './cygnusGravity'
import {cygnusAxes,cygnusFraming,cygnusViews,cygnusWide,type BinaryView} from './cygnusView'
import {compact} from './files'
import {convectionField} from './giantGas'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import {noiseMap} from './workshop'
import stars from './shaders/crossing.vert.glsl?raw'
import point from './shaders/crossing.frag.glsl?raw'
import blue from './shaders/blueGas.glsl?raw'
import stellar from './shaders/supergiant.vert.glsl?raw'
import face from './shaders/supergiant.frag.glsl?raw'
import sphere from './shaders/cygnus.vert.glsl?raw'
import mist from './shaders/blueMist.frag.glsl?raw'
import wind from './shaders/focusedWind.vert.glsl?raw'
import filament from './shaders/focusedWind.frag.glsl?raw'
import jet from './shaders/jet.vert.glsl?raw'
import knots from './shaders/jet.frag.glsl?raw'
import geodesics from './shaders/geodesics.glsl?raw'
import flow from './shaders/accretion.glsl?raw'
import source from './shaders/lensedSky.glsl?raw'
import hole from './shaders/blackHole.frag.glsl?raw'

const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const far=V(.399,.691,1.48),orange=V(...redTint),gold=V(1.51,.664,.255)
const white=new T.Color(0xc8e9ff),blueWhite=new T.Color(0x9fc7ff),hot=new T.Color(0xffaf64)
const rim=V(.25,.85,.319)
const plate=/*glsl*/`
  uniform vec2 field;
  varying vec3 optic;
  void main(){
    optic=vec3(position.xy*field,-1.);
    gl_Position=projectionMatrix*vec4(0.,0.,-7100.,1.);
    gl_Position.xy=position.xy*gl_Position.w;
  }`
async function rayTexture(preload:boolean){
  const data=new Float32Array(rayWidth*rayHeight)
  const batch=preload?128:rayWidth
  for(let i=1;i<rayWidth;i+=batch){
    if(i>1)await new Promise(requestAnimationFrame)
    integrateRayColumns(data,i,Math.min(i+batch,rayWidth))
  }
  const image=new T.DataTexture(data,rayWidth,rayHeight,T.RedFormat,T.FloatType)
  image.magFilter=image.minFilter=T.NearestFilter
  image.needsUpdate=true
  return image
}
const edge=(x:number,y:number)=>smooth(.719,.422,Math.max(Math.abs(x),Math.abs(y)))
function lightCurve(d:number){
  const lg=Math.log2(Math.max(1e-12,d))
  return .044*smooth(-32,-19,lg)+.149*smooth(-18,-9,lg)+.642*smooth(-9,-2,lg)
}

export class CygnusScene {
  readonly ready:Promise<void>
  loaded=false
  readonly root=new T.Group()
  readonly binary=new T.Group()
  readonly beacon=new Beacon(far.toArray())
  readonly giant=new Beacon(orange.toArray())
  readonly core=new Beacon(gold.toArray())
  readonly u={
    galaxy:{value:null as T.Texture|null},skyLight:{value:1},colorDrift:{value:0},
    height:{value:1},pixel:{value:1},field:{value:new T.Vector2()},zoom:{value:1},
    gasField:{value:null as T.Data3DTexture|null},donorShape:{value:null as T.Texture|null},
    grain:{value:noiseMap(1972)},atlasStep:{value:new T.Vector2()},
    pulseTime:{value:0},gasTime:{value:0},observer:{value:V()},observerUnit:{value:V()},
    observerR:{value:1},pole:{value:V()},sensor:{value:new T.Matrix3()},sidereal:{value:new T.Matrix3()},
    attitude:{value:new T.Matrix3()},cruise:{value:V()},starPower:{value:0},
    donorPower:{value:1},windPower:{value:1},resolved:{value:1},detail:{value:1},
    pitch:{value:jetPitch},beta:{value:cygnus.jetBeta},orbitalRadius:{value:1-massFraction},rg:{value:1/pairRadii},
    jetPower:{value:1},radio:{value:0},outerR:{value:pairRadii*.095},
    rays:{value:null as T.DataTexture|null},guide:{value:V()},guidePower:{value:1},
    companionPower:{value:1},diskPower:{value:1},coronaPower:{value:1},lensPower:{value:1},haloPower:{value:1}
  }
  readonly photosphere=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:this.u,vertexShader:blue+stellar,fragmentShader:blue+face
  }))
  readonly atmosphere=new T.Mesh(new T.SphereGeometry(1.24,72,48),new T.ShaderMaterial({
    ...additive,uniforms:this.u,vertexShader:sphere,fragmentShader:blue+mist,side:T.BackSide
  }))
  readonly jets=new T.Mesh(jetGeometry(),new T.ShaderMaterial({
    ...additive,uniforms:this.u,vertexShader:jet,fragmentShader:knots,side:T.DoubleSide
  }))
  readonly lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.u,transparent:true,premultipliedAlpha:true,depthWrite:false,
    defines:compact?{LOW_POWER:1}:{},vertexShader:plate,fragmentShader:blue+geodesics+flow+source+hole
  }))
  readonly wind=this.stream(false)
  readonly captured=this.stream(true)
  readonly field:T.Points
  private aspect=0
  private axes!:ReturnType<typeof cygnusAxes>
  private rotation=new T.Matrix4()
  private stream(focused:boolean){
    return new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
      ...additive,uniforms:this.u,defines:focused?{CAPTURE:1}:{},side:T.DoubleSide,
      vertexShader:blue+wind,fragmentShader:blue+filament
    }))
  }
  constructor(private readonly stage:Stage,preload:boolean){
    this.root.name='Cygnus X-1'
    this.binary.name='HDE 226868 and its focused wind'
    this.photosphere.name='Roche surface'
    this.lens.name='Null geodesics through the inner flow'
    this.jets.name='Approaching and receding radio jets'
    this.field=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
      ...additive,uniforms:this.u,vertexShader:stars,fragmentShader:point
    }))
    this.field.renderOrder=-1900
    this.atmosphere.renderOrder=-86
    this.wind.renderOrder=-84
    this.captured.renderOrder=-80
    this.lens.renderOrder=-73
    this.jets.renderOrder=-72
    this.binary.add(this.photosphere,this.atmosphere,this.wind,this.captured)
    this.root.add(this.field,this.binary,this.lens,this.jets,this.beacon.mesh,this.giant.mesh,this.core.mesh)
    for(const m of [this.wind,this.captured,this.jets])m.material.forceSinglePass=true
    for(const m of [this.field,this.wind,this.captured,this.photosphere,this.atmosphere,this.jets,this.lens])m.frustumCulled=false
    this.root.visible=false
    stage.cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    const {u}=this
    const pause=async()=>{if(preload)await new Promise(requestAnimationFrame)}
    const {surface,mesh}=await donorGeometry(preload)
    u.donorShape.value=surface
    u.atlasStep.value.set(1/surface.image.width,1/surface.image.height)
    this.photosphere.geometry=mesh
    await pause()
    this.wind.geometry=outflow(false)
    this.captured.geometry=outflow(true)
    await pause()
    const rays=u.rays.value=await rayTexture(preload)
    await pause()
    const jobs:(()=>void)[]=[]
    this.setAxes(this.stage.cinema.camera.aspect,preload?jobs:undefined)
    for(const fill of jobs){
      await pause()
      fill()
    }
    const gas=u.gasField.value=await convectionField(preload,226868)
    this.stage.cinema.preflight(this.root,[gas,surface,rays,u.grain.value])
    this.loaded=true
  }
  private setAxes(ar:number,deferred?:(()=>void)[]){
    this.aspect=ar
    const {heading,toSky}=this.axes=cygnusAxes(ar)
    this.field.geometry.dispose()
    this.field.geometry=crossingField(heading,cygnusLegLY,6432,deferred)
    // An illustrative background source lies in line with the lens at
    // the start of the close arc. Keep it fixed to the inertial sky.
    this.u.guide.value.copy(orbitView(194).eye).negate().applyAxisAngle(V(0,0,1),phaseAt(194)).applyQuaternion(toSky)
  }
  private sources(f:BinaryView,ar:number,h:number){
    const {cinema}=this.stage
    const {star,orange:old,black,t}=f
    const px=star.d*h
    this.beacon.mesh.visible=this.core.mesh.visible=this.giant.mesh.visible=false
    if(f.toward.z<0&&t< -146){
      const {flux,glare}=redFlux(old.d/f.zoom)
      this.giant.show({...old,depth:15500,flux},ar,h)
      cinema.flares[2].set(old.x,old.y,glare*edge(old.x,old.y))
      cinema.glowColors[2].copy(orange)
    }
    if(f.donor.z<0&&Math.abs(star.x)<.84&&Math.abs(star.y)<.84&&star.d<1.4){
      const {d,x,y}=star
      const log=Math.log2(d)
      const flux=(.812+.19*smooth(-29,-13,log)+.194*smooth(-13,-6,log))*smooth(-163,-150,t)
      this.beacon.show({x,y,d,depth:15100,flux},ar,h)
      const flare=flux*lightCurve(d)*edge(x,y)*smooth(1.35,.38,d)*smooth(59000,121000,black.R)
      cinema.flares[1].set(x,y,flare)
      cinema.glowColors[1].copy(far)
    }
    if(f.hole.z<0&&Math.abs(black.x)<.704&&Math.abs(black.y)<.704){
      const {x,y,R}=black
      const d=.0024*pairRadii/R*f.zoom
      const flux=.96*smooth(8,57,px)*smooth(.12,.005,d)
      this.core.show({x,y,d,depth:7480,flux},ar,h)
      cinema.flares[3].set(x,y,.544*flux*edge(x,y)*lightCurve(d))
      cinema.glowColors[3].copy(gold)
    }
  }
  private renderSystem(f:BinaryView,ar:number,h:number){
    const {u,binary,jets,stage}=this
    const {t,range,phase,zoom,star,observer,frame,camera,black}=f
    const R=black.R,lens=smooth(59000,6700,R),px=star.d*h
    const inv=camera.clone().invert()
    const scale=14600/Math.max(.57,range)
    binary.position.copy(observer).multiplyScalar(-scale).applyQuaternion(inv)
    binary.scale.setScalar(scale)
    binary.quaternion.copy(inv)
    binary.visible=px>.92&&R>13000
    this.atmosphere.visible=this.wind.visible=this.captured.visible=px>8
    u.pulseTime.value=t+.431*phase
    u.gasTime.value=t-152
    u.resolved.value=smooth(.92,5.6,px)
    u.detail.value=smooth(8,124,px)
    u.donorPower.value=(1-.23*smooth(.49,2.57,star.d))*smooth(13000,96000,R)
    u.windPower.value=u.detail.value*u.donorPower.value
    u.observer.value.copy(observer)
    u.observerUnit.value.copy(observer).sub(V(1)).normalize()
    u.pole.value.copy(f.pole)
    u.observerR.value=R
    u.zoom.value=zoom
    u.height.value=h
    u.pixel.value=2*halfH/(h*zoom)
    u.field.value.set(ar,1).multiplyScalar(halfH/zoom)
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(camera))
    u.sidereal.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(frame))
    u.galaxy.value=stage.sky.u.galaxy.value
    u.skyLight.value=f.skyLight
    u.colorDrift.value=stage.sky.u.colorDrift.value
    u.attitude.value.copy(stage.sky.u.attitude.value)
    u.cruise.value.copy(f.sky).sub(this.axes.last.sky)
    u.starPower.value=Math.min(1.,f.skyLight)*smooth(-157,-103,t)
    this.field.visible=u.starPower.value>.001&&lens<1
    this.lens.visible=R<5.4e7
    u.diskPower.value=smooth(5.4e7,1.43e7,R)
    u.lensPower.value=lens
    u.guidePower.value=pulse(137,166,232,259,t)
    u.companionPower.value=lens
    u.haloPower.value=smooth(2600,199,R)
    u.coronaPower.value=smooth(1400,192,R)
    // Centre each ribbon on the hole before converting to GPU precision.
    // The base of a jet is less than a millionth of a separation wide.
    jets.quaternion.copy(inv)
    const nearScale=12700*pairRadii/R
    jets.scale.setScalar(nearScale)
    jets.position.copy(f.hole).multiplyScalar(nearScale)
    u.radio.value=pulse(276,288,302,314,t)
    const launch=.28*smooth(237,245,t)+.72*smooth(247,260,t)
    u.jetPower.value=(.73+.65*u.radio.value)*Math.max(launch,smooth(34,330,R))*
      smooth(58000,6900,range)*smooth(-13,-5,t)
    jets.visible=u.jetPower.value>.001
  }
  draw(sec:number){
    const {stage}=this
    const {cinema,sky,craft,journey,aspect:ar}=stage
    if(ar!==this.aspect)this.setAxes(ar)
    this.root.visible=true
    const h=cinema.resolution.y
    const f=cygnusViews(sec,ar,this.axes,viewport.height)
    const {t,skyLight,hand,star,black}=f
    const cue=t+cygnusKeys.cygnus
    sky.aim(ar,h,cue,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(f.q))
    sky.u.baseline.value.copy(f.sky)
    sky.u.field.value=halfH/f.zoom
    sky.u.skyLight.value=skyLight
    sky.u.colorDrift.value=mix(.77+.118*Math.sin(.042*cue),.45+.26*Math.sin(t*.023),hand)
    this.sources(f,ar,h)
    this.renderSystem(f,ar,h)
    const {x,y,z,rx,ry,rz}=cygnusFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz)
    const ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const wide=mix(redWide(sec),cygnusWide(sec),hand)
    const drive=mix(.89,.971,hand)*smooth(-2,-26,t)+.48*pulse(99,112,126,146,t)+
      .23*pulse(248,266,269,274,t)+.926*smooth(296,308,t)
    craft.deploy(1)
    craft.thrust(drive,cue,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    const drift=mix(this.axes.previous.dustOffset(cue,f.sky),this.axes.dustOffset(cue,f.sky),hand)
    dust.update(528,drive,h,cue+drift,drive*.792)
    dust.u.level.value*=1-mix(.79,.78,hand)*wide
    if(t<0&&t> -148) dust.u.focus.value.set(star.x*ar,star.y).multiplyScalar(2*halfH*pulse(-148,-134,-24,-7,t))
    if(t>=106&&t<144)dust.u.focus.value.set(black.x*ar,black.y).multiplyScalar(2*halfH*pulse(106,113,132,144,t))

    // The dominant light swings from the O star to the inner disc. Move
    // the blue fill across the opposite side of the wing and the antenna.
    const blue=smooth(-169,-120,t),accretion=pulse(92,124,266,276,t)
    const near=smooth(1400,76,black.R)
    const power=smooth(.018,.894,star.d)*(1-accretion)
    const key=f.toward.normalize().lerp(f.donor.clone().normalize(),blue)
      .lerp(f.hole.clone().normalize(),accretion)
      .addScaledVector(rim,mix(.42,.56,hand)-.32*power+.23*near).normalize()
    const {sun,kicker,bounce}=stage
    stage.lights(key,ship.position,7.3)
    sun.color.setHex(0xffba79).lerp(blueWhite,blue).lerp(hot,accretion)
    sun.intensity=2.892+4.46*power+accretion*(2.29+near*(.85+.26*Math.sin(t*2.13)))
    kicker.color.setHex(0x8db6ff).lerp(white,.73).lerp(blueWhite,blue)
    kicker.intensity=1.447+power*1.48+accretion*.51
    if(accretion>0)kicker.position.lerp(ship.position.clone().addScaledVector(f.donor.normalize(),7),accretion)
    bounce.intensity=.332-.17*power-.207*accretion
    cinema.scene.environmentIntensity=.293-.153*power-.134*accretion
    cinema.exposure=1.011-.335*power-.157*accretion+.039*near
  }
}
