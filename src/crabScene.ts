import * as T from 'three'
import {arcturusLegLY,casLegLY,crabLegLY} from './astrometry'
import {giantFirst} from './arcturus'
import {fit} from './choreography'
import {CrabLayers} from './crabLayers'
import {crabKeys,crabNebula,pulsar} from './crab'
import {jet,magneticLoops,polarArcs,stream,wisps} from './crabGas'
import {crabAxes,crabFraming,crabViews,crabWide,type CrabAxes,type CrabView} from './crabView'
import {crossingField} from './cygnusGas'
import {compact} from './files'
import {convectionField} from './giantGas'
import {halfH,mix,pulse,screen,smooth,TAU,V} from './math'
import {detail,ejectaCloud,stellarField,VolumeSky} from './nebula'
import {rayAngles,raySamples} from './neutronGravity'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import bending from './shaders/bending.glsl?raw'
import gas from './shaders/remnant.glsl?raw'
import cloud from './shaders/crabCloud.vert.glsl?raw'
import grain from './shaders/casCloud.frag.glsl?raw'
import wind from './shaders/crabWind.vert.glsl?raw'
import synchrotron from './shaders/crabWind.frag.glsl?raw'
import star from './shaders/pulsar.frag.glsl?raw'
import loops from './shaders/magnetic.vert.glsl?raw'
import flux from './shaders/magnetic.frag.glsl?raw'
import sweep from './shaders/polarArc.vert.glsl?raw'
import striped from './shaders/striped.vert.glsl?raw'
import current from './shaders/striped.frag.glsl?raw'

const cold=new T.Color(0x82dcff),orange=new T.Color(0xffaa62),violet=new T.Color(0x9c93ff)
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const plate=/*glsl*/`
uniform vec2 field;
varying vec3 optic;
void main(){
  optic=vec3(position.xy*field,-1.);
  gl_Position=projectionMatrix*vec4(0.,0.,-9300.,1.);
  gl_Position.xy=position.xy*gl_Position.w;
}`
function table(){
  const t=new T.DataTexture(rayAngles(pulsar.compactness),raySamples,1,T.RGFormat,T.FloatType)
  t.needsUpdate=true
  return t
}
const cue=crabKeys.crab-crabKeys.crabFlight
const fieldAngle=pulsar.obliquity
const pole=new T.Quaternion().setFromAxisAngle(V(1,0,0),fieldAngle)
const north=V(0,1,0)
const beam=V(.46,1.04,1.97)
export class CrabScene {
  readonly root=new T.Group()
  readonly volume=new T.Group()
  readonly inside=new VolumeSky()
  private axes!:CrabAxes
  private aspect=0
  private rotation=new T.Matrix4()
  readonly u={
    age:{value:0},turbulence:{value:null as T.Data3DTexture|null},years:{value:0},
    scaleLy:{value:1},focal:{value:1},lens:{value:1},level:{value:1},density:{value:1},
    wind:{value:1},shockR:{value:crabNebula.ring},wispLight:{value:1},knots:{value:1},
    table:{value:table()},inside:{value:null as T.CubeTexture|null},galaxy:{value:null as T.Texture|null},
    frameLight:{value:1},field:{value:new T.Vector2()},pixel:{value:1},
    sensor:{value:new T.Matrix3()},magnetic:{value:new T.Matrix3()},sidereal:{value:new T.Matrix3()},
    eye:{value:V()},r:{value:1},limb:{value:1},compactness:{value:pulsar.compactness},lapse:{value:pulsar.lapse},
    discPower:{value:1},lensPower:{value:1},beamPower:{value:1},crossing:{value:0},
    fullTurn:{value:1},spinBlur:{value:0},wake:{value:0},
    cylinder:{value:pulsar.lightCylinder/pulsar.radius},angle:{value:0},tilt:{value:fieldAngle},sheetPower:{value:1}
  }
  private layer(name:string,g:T.BufferGeometry,order:number,vertexShader:string,fragmentShader:string,mode=''){
    const mat=new T.ShaderMaterial({
      uniforms:this.u,vertexShader,fragmentShader,defines:mode?{[mode]:1}:{},side:T.DoubleSide,
      ...order===-76?{transparent:true,depthWrite:false,premultipliedAlpha:true}:add
    })
    mat.forceSinglePass=true
    const mesh=new T.Mesh(g,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=order
    mesh.name=name
    return mesh
  }
  private plasma(name:string,g:T.BufferGeometry,order:number,mode:string){
    return this.layer(name,g,order,'#define GAS_VERTEX\n'+gas+wind,gas+synchrotron,mode)
  }
  readonly shell=new T.Group()
  readonly bands=['Filaments','Knots','Continuum'].map((name,i)=>{
    const mesh=this.layer('M1 • '+name,new T.BufferGeometry(),-104,'#define GAS_VERTEX\n'+gas+cloud,gas+grain)
    mesh.layers.set(i)
    mesh.material.uniforms={...this.u,gasSamples:{value:V()}}
    return mesh
  })
  readonly layers:CrabLayers
  readonly outflow=new T.Group()
  readonly torus=new T.Group()
  readonly jets=[-1,1].map(sign=>this.plasma('Polar jet '+sign,jet(sign),-98,'POLAR'))
  readonly particles=this.plasma('Pairs in the equatorial outflow',stream(),-97,'STREAM')
  readonly star=this.layer('PSR B0531+21 • two magnetic poles',new T.PlaneGeometry(2,2),-76,plate,star.replace('#include <bending>',bending))
  readonly fieldLines=this.layer('Co-rotating magnetosphere',magneticLoops(),-74,loops,flux)
  readonly trails=this.layer('Swept polar emission',polarArcs(),-75,sweep,flux)
  readonly sheet=this.layer('Striped wind',new T.PlaneGeometry(2,2,compact?170:340,compact?48:92),-75,striped,current)
  readonly glint=new Beacon(beam.toArray())
  readonly remote=new Beacon([1.14,.695,.47])
  readonly past=stellarField()
  readonly field=stellarField()
  loaded=false
  readonly ready:Promise<void>
  constructor(private stage:Stage,preload:boolean){
    this.root.name='M1 • Crab Pulsar'
    this.volume.name='Pulsar wind nebula'
    this.layers=new CrabLayers(stage.cinema.renderer,this.volume,this.u.focal)
    this.shell.add(...this.bands)
    this.torus.name='Termination shock and wisps'
    wisps().forEach((g,i)=>{
      const arc=this.plasma(i?'Wisp glow':'Wisp strands',g,-99,'WISPS')
      arc.layers.set(i)
      this.torus.add(arc)
    })
    this.outflow.add(this.torus,...this.jets,this.particles)
    this.volume.add(this.shell,this.outflow)
    this.root.add(this.past,this.field,this.layers.image,this.star,this.fieldLines,this.trails,this.sheet,this.glint.mesh,this.remote.mesh)
    this.root.visible=false
    stage.cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    if(preload)await new Promise(requestAnimationFrame)
    const [knots,texture]=await Promise.all([ejectaCloud('crab',preload),convectionField(preload,53121)])
    knots.forEach((g,i)=>this.bands[i].geometry=g)
    this.u.turbulence.value=texture
    const {cinema}=this.stage
    cinema.queueTexture(this.root,this.u.table.value)
    cinema.queueTexture(this.root,texture)
    if(preload)await new Promise(requestAnimationFrame)
    const batches:(()=>void)[]=[]
    this.orient(cinema.camera.aspect,preload?batches:undefined)
    for(const populate of batches){
      await new Promise(requestAnimationFrame)
      populate()
    }
    if(preload)await new Promise(requestAnimationFrame)
    await cinema.primeShaders(this.layers.scene,this.root)
    this.loaded=true
  }
  private orient(ar:number,batches?:(()=>void)[]){
    this.aspect=ar
    this.axes=crabAxes(ar)
    for(const m of [this.past,this.field])m.geometry.dispose()
    this.past.geometry=crossingField(this.axes.previous.heading,casLegLY,11000,batches)
    this.field.geometry=crossingField(this.axes.heading,crabLegLY,1054,batches)
  }
  private backdrop(v:CrabView,h:number){
    const sky=this.stage.sky,{t,hand,zoom}=v
    const old=t+crabKeys.crab-2607
    sky.aim(this.aspect,h,t+crabKeys.crab,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.33+.18*Math.sin(.042*old),.37+.19*Math.sin(t*.033),hand)
    const swap=smooth(-251,-124,t)
    for(const m of [this.past,this.field]){
      const first=m===this.past,u=m.material.uniforms
      u.attitude.value.copy(sky.u.attitude.value)
      u.height.value=h
      u.zoom.value=zoom
      u.cruise.value.copy(v.sky).sub(first?this.axes.previous.previous.target:this.axes.previous.target)
      u.pulseTime.value=first?old:t
      u.starPower.value=(first?1-swap:swap)*Math.min(1,v.skyLight)
      m.visible=u.starPower.value>.001
    }
    if(t< -236)this.stage.journey.cassiopeia!.depart(old,v.sky,v.q,zoom)
  }
  private nebula(t:number,scale:number,zoom:number,focal:number,diameter:number){
    const u=this.u
    const xray=pulse(191,204,336,368,t)
    const emergence=pulse(-56,-41,185,194,t)
    // One year of nebular motion every 11.2 screen seconds. Hold a single
    // surrounding sky through the entire slow, kilometre-scale close-up.
    u.years.value=(Math.min(0,t+38)+Math.max(0,t-190))*.089
    u.scaleLy.value=scale
    u.focal.value=focal
    u.lens.value=zoom
    u.level.value=smooth(3,38,diameter)*(.723-.57*xray-.311*emergence)
    u.density.value=.762+.47*pulse(339,350,376,397,t)
    u.wind.value=smooth(19,135,diameter)*(.285+.57*xray+.161*emergence)
    this.outflow.visible=u.wind.value>0
    // The approaching side fills the frame on the pass through the
    // wisps. Shorten its exposure without dimming the jets behind it.
    u.wispLight.value=1-.65*pulse(226,251,281,300,t)
    u.knots.value=.57+1.43*pulse(235,254,273,290,t)
    for(const band of this.bands)detail(band,band.material.uniforms.gasSamples.value,.003+1.31*smooth(0,367,diameter))
  }
  private wind(v:CrabView,h:number){
    const {t,zoom,observer,ly}=v
    const {u,volume}=this
    const lens=pulse(-36,-32,189,192,t)
    const focal=h*zoom/(2*halfH)
    const diameter=2*crabNebula.radius*focal/Math.max(1,ly)
    if(t>=-42&&t<192&&!u.inside.value){
      const size=compact?512:1024
      this.nebula(0,2400,1,size*.5,size*6)
      u.inside.value=this.inside.capture(this.stage.cinema.renderer,volume,V(),2400,size,
        Math.min(6,1+Math.floor((t+42)/1.2)))
    }
    u.lensPower.value=lens
    volume.visible=lens<1&&diameter>3&&t> -237
    this.layers.image.visible=volume.visible
    if(volume.visible){
      this.stage.cinema.backdrop=this.layers.render
      const scale=20000/Math.max(ly,8)
      this.nebula(t,scale,zoom,focal,diameter)
      volume.quaternion.copy(v.camera).invert()
      volume.scale.setScalar(scale)
      volume.position.copy(observer).multiplyScalar(-scale).applyQuaternion(volume.quaternion)
    }
  }
  private magneticStar(v:CrabView,h:number){
    const {r,t,eye,limb,zoom,star,spin}=v
    const {u}=this
    this.star.visible=u.lensPower.value>0
    this.fieldLines.visible=this.trails.visible=this.sheet.visible=false
    u.crossing.value=0
    if(!this.star.visible)return
    const turn=spin.phase*TAU
    const magnet=new T.Quaternion().setFromAxisAngle(north,turn).multiply(pole)
    u.magnetic.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(magnet))
    u.angle.value=turn
    u.fullTurn.value=spin.average
    u.spinBlur.value=spin.blur
    // A slower travelling modulation of the plasma brightness breaks the
    // near half-turn symmetry at 60 Hz. The poles use the true angle above.
    u.wake.value=TAU*(spin.turns%8)/8
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.camera))
    u.sidereal.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(this.axes.frame))
    u.eye.value.copy(eye)
    u.r.value=r
    u.limb.value=limb
    u.field.value.set(this.aspect,1).multiplyScalar(halfH/zoom)
    u.pixel.value=2*halfH/(h*zoom)
    u.galaxy.value=this.stage.sky.u.galaxy.value
    u.discPower.value=smooth(.43,3.17,star.d*h)
    u.frameLight.value=.97-.61*pulse(-13,5,160,180,t)
    u.beamPower.value=smooth(.002,.094,star.d)
    const sight=Math.abs(eye.dot(north.clone().applyQuaternion(magnet)))
    u.crossing.value=(1-spin.fast)*smooth(.939,.9999,sight)*u.beamPower.value
    this.fieldLines.visible=spin.average<1&&u.beamPower.value>.001
    this.trails.visible=spin.blur>0&&u.beamPower.value>.001
    u.sheetPower.value=.56*pulse(159,168,180,185,t)
    this.sheet.visible=u.sheetPower.value>.001
  }
  private beacons(v:CrabView,h:number){
    const {t,ly,star}=v,{x,y,d}=star
    this.glint.mesh.visible=this.remote.mesh.visible=false
    if(!star.visible||Math.max(Math.abs(x),Math.abs(y))>.7)return
    const cinema=this.stage.cinema
    if(ly>48){
      const aperture=crabNebula.radius*v.zoom/(halfH*ly)
      const flux=.63*smooth(-243,-220,t)*smooth(.112,.019,aperture)
      this.remote.show({x,y,d:aperture,depth:15800,flux},this.aspect,h)
      cinema.flares[2].set(x,y,.054*flux)
      cinema.glowColors[2].set(1.27,.755,.46)
    }
    // One unresolved emitter throughout the transit. Its optical and
    // wind-nebula flux take over progressively from the whole remnant.
    const log=Math.log2(Math.max(1.e-20,d))
    const active=pulse(-69,-45,373,434,t)
    const flux=active*(.78+.38*smooth(-35,-18,log)+.41*smooth(-20,-6,log))
    this.glint.show({x,y,d,depth:8320,flux},this.aspect,h)
    const base=.122+.191*smooth(-36,-18,log)+.44*smooth(-17,-5,log)
    const crossing=this.u.crossing.value
    const power=flux*base*smooth(.46,.069,d)*(1-.77*v.spin.blur)+crossing*(.14+.96*smooth(.79,.22,d))
    cinema.flares[3].set(x,y,power*smooth(.637,.43,Math.max(Math.abs(x),Math.abs(y))))
    cinema.glowColors[3].copy(beam)
  }
  // Keep M1 in the new camera's sky during the westward turn.
  depart(sec:number,sky:T.Vector3,q:T.Quaternion,zoom:number){
    const {aspect:ar,cinema}=this.stage
    if(ar!==this.aspect)this.orient(ar)
    const {target,frame}=this.axes
    const v=crabViews(sec,ar,this.axes,viewport.height)
    v.camera.copy(frame).invert().multiply(q)
    v.observer.subVectors(sky,target).applyQuaternion(frame.clone().invert())
    v.ly=v.observer.length()
    v.zoom=zoom
    const pos=target.clone().sub(sky).applyQuaternion(q.clone().invert())
    const f=zoom/Math.max(1.e-9,-pos.z*2*halfH)
    v.star={x:pos.x*f/ar,y:pos.y*f,visible:pos.z<0,d:0}
    this.root.visible=true
    this.past.visible=this.field.visible=false
    this.u.age.value=v.t
    const h=cinema.resolution.y
    this.wind(v,h)
    this.magneticStar(v,h)
    this.beacons(v,h)
  }
  draw(sec:number){
    const {stage}=this,{cinema,craft,aspect:ar,journey}=stage
    if(ar!==this.aspect)this.orient(ar)
    const h=cinema.resolution.y
    const v=crabViews(sec,ar,this.axes,viewport.height)
    const {t,star,hand}=v,clock=t+crabKeys.crab
    this.root.visible=true
    this.u.age.value=t
    this.backdrop(v,h)
    this.wind(v,h)
    this.magneticStar(v,h)
    this.beacons(v,h)
    const {x,y,z,rx,ry,rz}=crabFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz),wide=crabWide(sec),ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const drive=mix(.951,.982,hand)*smooth(-1,-26,t)+.57*pulse(154,175,191,211,t)+
      .21*pulse(271,284,304,322,t)+.28*pulse(369,379,394,408,t)+.953*smooth(441,463,t)
    craft.deploy(1)
    craft.thrust(drive,clock,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust,prior=this.axes.previous.previous
    const offset=prior.previous.dustStart+arcturusLegLY*(1-giantFirst)+(clock-1944)*.37+
      v.sky.distanceTo(prior.last.sky)*.013
    dust.update(528,drive,h,clock+offset,drive*.792)
    dust.u.level.value*=1-.76*wide
    if(star.visible)dust.u.focus.value.set(star.x*ar,star.y).multiplyScalar(2*halfH*pulse(-241,-215,-21,-9,t))
    const light=v.eye.clone().negate().applyQuaternion(v.camera.clone().invert())
    const rim=V(.25,.85,.319)
    if(hand<1){
      const previous=this.axes.previous.target.clone().sub(v.sky).normalize().applyQuaternion(v.q.clone().invert())
      light.lerp(previous,1-hand)
    }
    const key=light.addScaledVector(rim,mix(.37,.54,hand))
    const shell=pulse(-92,-70,-54,-36,t)+pulse(346,375,427,474,t)
    key.addScaledVector(V(Math.sin(t*.139),.41,Math.cos(t*.137)),shell*.69).normalize()
    stage.lights(key,ship.position,7.3)
    const {sun,bounce,kicker}=stage
    const close=pulse(-24,0,160,181,t),nebula=pulse(183,201,335,366,t)
    const beam=this.u.crossing.value
    const strength=smooth(.051,.92,star.d)*close
    sun.color.setHex(0x9fc7ff).lerp(orange,.91*shell).lerp(cold,close)
    sun.intensity=2.892+3.07*close+1.82*strength+4.8*beam+.96*nebula
    kicker.color.setHex(0x9fc7ff).lerp(orange,.39).lerp(violet,hand*(1-shell))
    kicker.intensity=1.447+.86*nebula+1.06*close+2.1*beam
    bounce.intensity=.332+.084*shell-.113*strength
    cinema.scene.environmentIntensity=.293-.099*close
    cinema.exposure=1.011-.139*strength-.11*shell-.049*beam
  }
}
