import {stellarKeyTime} from './stellarClock.ts'
import { viewport } from './viewport'
import * as T from 'three'
import type {Stage} from './stage'
import {fit} from './choreography'
import {stellarTransit} from './centauri'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import {Beacon,setDisc} from './starlight'
import {noiseMap} from './workshop'
import {siriusStars,siriusKeys as stops,type SiriusId} from './sirius'
import {deepSirius,siriusAxes,siriusFraming,siriusViews,type HotView} from './siriusView'
import surfaceVertex from './shaders/world.vert.glsl?raw'
import atmosphere from './shaders/sirius.glsl?raw'
import surface from './shaders/sirius.frag.glsl?raw'
import limb from './shaders/blueLimb.frag.glsl?raw'
import deflection from './shaders/deflection.frag.glsl?raw'

type Film=ReturnType<typeof siriusViews>
const additive={blending:T.AdditiveBlending,transparent:true,depthWrite:false}
const opticalVertex=/* glsl */`
uniform vec2 focus;
uniform vec2 plateScale;
varying vec2 angular;
void main(){
  angular=(position.xy*.5-focus)*plateScale;
  // A is on the far plane of the binary during the entire zoom. Put
  // its optical image just in front of its mesh so that the depth of
  // even a subpixel photosphere cannot erase the approaching image.
  vec4 plane=projectionMatrix*vec4(0.,0.,-13800.,1.);
  gl_Position=vec4(position.xy*plane.w,plane.zw);
}`

// The same comoving atmosphere is sampled on the resolved star and on
// both gravitational images. Only one image of B is ever drawn.
class HotStar{
  readonly group=new T.Group()
  readonly beacon:Beacon
  readonly tint:T.Vector3
  readonly u
  readonly shell:T.Mesh
  readonly lens?:T.Mesh
  constructor(readonly id:SiriusId){
    const dwarf=id==='siriusB'
    this.group.name=id
    this.tint=dwarf?V(.596,.681,1.27):V(.518,.782,1.21)
    this.beacon=new Beacon(this.tint.toArray())
    const gas=dwarf?'#define DEGENERATE\n'+atmosphere:atmosphere
    const uniforms=this.u={
      grain:{value:noiseMap(dwarf?161113:48915,256)},
      age:{value:0},detail:{value:0},power:{value:1},
      stellarFrame:{value:new T.Matrix3()},centre:{value:this.group.position},radius:{value:1}
    }
    const star=new T.Mesh(new T.SphereGeometry(1,288,192),new T.ShaderMaterial({
      vertexShader:surfaceVertex,fragmentShader:gas+surface,uniforms
    }))
    star.name=dwarf?'DA hydrogen photosphere':'A-star photosphere'
    this.shell=new T.Mesh(new T.SphereGeometry(1.34,120,84),new T.ShaderMaterial({
      vertexShader:surfaceVertex,fragmentShader:gas+limb,uniforms,side:T.BackSide,...additive
    }))
    this.shell.name=dwarf?'Compact optical halo':'Blue limb'
    this.shell.renderOrder=-52
    this.group.add(star,this.shell)
    if(!dwarf){
      this.lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        vertexShader:opticalVertex,fragmentShader:gas+deflection,
        uniforms:{...uniforms,focus:{value:new T.Vector2()},plateScale:{value:new T.Vector2()},
          source:{value:new T.Vector2()},sourceRadius:{value:0},opaque:{value:0},power:{value:0}},
        ...additive
      }))
      this.lens.name='Sirius A through the field of Sirius B'
      this.lens.frustumCulled=false
      this.lens.renderOrder=-74
      this.lens.visible=false
    }
  }
  draw(v:HotView|null,film:Film,t:number,ar:number,height:number){
    this.group.visible=this.beacon.mesh.visible=false
    if(this.lens)this.lens.visible=false
    if(!v)return 0
    const {ring,q,telescope}=film
    const dwarf=this.id==='siriusB',px=v.d*height
    const age=t-(dwarf?stops.siriusB:stops.siriusA)
    const lens=ring&&!dwarf?pulse(1713,1718,1750,1756,t)*smooth(.84,4.8,px):0
    const power=smooth(.92,5.2,px)
    this.group.visible=power>0&&lens<1
    this.u.detail.value=smooth(18,136,px)
    this.u.age.value=age
    this.u.power.value=power*(1-lens)
    this.shell.visible=this.u.detail.value>0
    // Accelerated rotation of each star in the fixed three-dimensional
    // sky, independent of the orbiting camera and of the seek history.
    this.group.quaternion.setFromEuler(new T.Euler(dwarf?.77:-.36,age*(dwarf?-.012:.019),dwarf?-.38:.94,'ZXY'))
      .premultiply(q.clone().invert())
    this.u.stellarFrame.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(this.group.quaternion)).transpose()
    if(this.group.visible){
      setDisc(this.group,v,ar)
      this.u.radius.value=this.group.scale.x
    }
    if(ring&&this.lens&&lens>0){
      this.lens.visible=true
      const u=(this.lens.material as T.ShaderMaterial).uniforms
      u.focus.value.set(ring.x,ring.y)
      u.plateScale.value.set(ar/ring.radius,1/ring.radius)
      u.source.value.set(ring.dx,ring.dy)
      u.sourceRadius.value=ring.source
      u.opaque.value=ring.opaque
      u.power.value=power*lens
    }
    // Integrate the unresolved point into the first few pixels of disc.
    // Suppress optical ghosts while the telephoto exposure resolves arcs.
    // Fade out the geometric centre of A as its two displaced images
    // come into focus, to avoid producing a spurious third image.
    this.beacon.show(lens>0?{...v,flux:v.flux*(1-lens)}:v,ar,height)
    const fade=smooth(.39,.74,Math.max(Math.abs(v.x),Math.abs(v.y)))
    const log=Math.log2(Math.max(v.d,1.e-12))
    const level=.04*smooth(-25,-15,log)+.173*smooth(-14,-7,log)+.51*smooth(-7,-2.6,log)
    return (1-fade)*level*smooth(1.12,.277,v.d)*(1-.968*smooth(.36,.95,telescope))*v.flux*(1-lens)
  }
}

export class SiriusScene{
  readonly root=new T.Group()
  readonly primary=new HotStar('siriusA')
  readonly dwarf=new HotStar('siriusB')
  readonly sunPoint=new Beacon([1.079,.776,.506])
  private aspect=0
  private axes!:ReturnType<typeof siriusAxes>
  constructor(private readonly stage:Stage){
    this.root.name='Sirius'
    this.root.visible=false
    const {primary,dwarf}=this
    this.root.add(primary.group,primary.beacon.mesh,primary.lens!,dwarf.group,dwarf.beacon.mesh,this.sunPoint.mesh)
    stage.cinema.scene.add(this.root)
    stage.cinema.preflight(this.root,[primary.u.grain.value,dwarf.u.grain.value])
  }
  draw(sec:number){
    const t=stellarKeyTime(sec)
    this.root.visible=true
    const {stage}=this
    const {sky,cinema,craft,journey,aspect:ar}=stage
    const height=cinema.resolution.y
    if(this.aspect!==ar){
      this.aspect=ar
      this.axes=siriusAxes(ar)
    }
    const f=stellarTransit(sec),film=siriusViews(sec,ar,this.axes,f,viewport.height)
    const {primary,dwarf,home,zoom,telescope,hand}=film
    sky.aim(ar,height,t,0,0,0)
    sky.u.attitude.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(film.q))
    sky.u.baseline.value.copy(film.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=film.light
    sky.u.colorDrift.value=mix(.735+.193*Math.sin((t-1151)*.037),.281+.096*Math.sin(.033*t),hand)
    this.sunPoint.mesh.visible=false
    if(home)this.sunPoint.show(home,ar,height)
    const rig=siriusFraming(sec,ar,viewport.height),{rx,ry,rz}=rig
    const focal=Math.max(1,zoom),x=rig.x*focal,y=rig.y*focal
    const z=fit(rig.x,rig.y,rig.z,ar,rx,ry,rz)/focal
    const ship=craft.root
    ship.position.copy(screen(x,y,z,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    // Crossing the gate is geometric. Hide only when the entire spacecraft
    // lies outside it, well before its depth approaches the near plane.
    ship.visible=focal<8
    const far=deepSirius(sec)
    const drive=(f?.surge??0)*.976+.78*pulse(1705,1709,1711,1714,t)+.986*pulse(1755,1762,1777,1785,t)
    craft.deploy(1)
    craft.thrust(drive,t,far*2*z*halfH*Math.max(.0093,6/height))
    const dust=journey.dust
    dust.update(528,drive,height,t+film.sky.distanceTo(this.axes.start)*9.3,drive*.792)
    dust.u.level.value*=(1-.824*far)*(1-smooth(.02,.26,telescope))
    if(f){
      const v=f.leg.to==='siriusA'?primary:dwarf
      const pull=f.leg.to==='siriusA'?pulse(1489,1502,1550,1570,t):pulse(1644,1650,1655,1665,t)
      if(v)dust.u.focus.value.set(v.x*ar,v.y).multiplyScalar(2*halfH*pull)
    }
    const a=this.primary.draw(primary,film,t,ar,height)
    const b=this.dwarf.draw(dwarf,film,t,ar,height)
    if(primary)cinema.flares[1].set(primary.x,primary.y,a)
    if(dwarf)cinema.flares[2].set(dwarf.x,dwarf.y,b)
    cinema.glowColors[1].copy(this.primary.tint)
    cinema.glowColors[2].copy(this.dwarf.tint)
    // While between the stars the light comes from opposite directions.
    // Bring in the second direct source as B overtakes A in irradiance.
    // Hand over the shadow caster while its contribution is zero so its
    // motion cannot sweep a spurious third highlight across the panels.
    const ratio=siriusStars.siriusB.luminosity/siriusStars.siriusA.luminosity
    const contrast=Math.log10(ratio*film.a.lengthSq()/film.b.lengthSq())
    const dominance=smooth(-3,3,contrast)
    const both=pulse(1638,1647,1656,1664,t)
    const takeover=both*pulse(-1.8,-.05,2.3,4.7,contrast)
    const caster=mix(dominance,smooth(-.05,2.3,contrast),both)
    const lightA=film.a.clone().normalize(),lightB=film.b.clone().normalize()
    const vector=lightA.lerp(lightB,caster).addScaledVector(V(.25,.85,.319),.22+.23*both).normalize()
    const key=V(-.763,.315,.54).normalize().lerp(vector,hand).normalize()
    stage.lights(key,ship.position,7.3)
    const glow=smooth(.002,.539,Math.max(primary?.d??0,dwarf?.d??0))
    stage.sun.color.setHex(0xffebd5).lerp(new T.Color(0xb4d7ff).lerp(new T.Color(0xa6baff),dominance),hand)
    const direct=3.16+hand*(.572+glow*3.83)
    stage.sun.intensity=direct*(1-takeover)
    stage.kicker.position.lerp(lightB.multiplyScalar(7).add(ship.position),both)
    stage.kicker.color.setHex(0x8db6ff).lerp(new T.Color(0xc8e9ff),hand*.73).lerp(new T.Color(0xa6baff),both)
    stage.kicker.intensity=1.227+hand*(.22+glow*1.11)+direct*takeover
    stage.bounce.intensity=.394-hand*(.062+glow*.213)
    cinema.scene.environmentIntensity=.31-hand*(.017+glow*.178)
    const stopDown=smooth(.14,.92,dwarf?.d??0)
    cinema.exposure=1.057-hand*(.046+.256*glow+.189*telescope+.148*stopDown)
  }
}
