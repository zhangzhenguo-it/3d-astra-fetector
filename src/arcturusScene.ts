import {stellarKeyTime} from './stellarClock.ts'
import { viewport } from './viewport'
import * as T from 'three'
import {giantDays,giantFirst,molecularRadii,oscillation} from './arcturus'
import {giantAxes,giantFraming,giantViews,giantWide,giantPullback,type GiantView} from './arcturusView'
import {arcturusLegLY,lightYear} from './astrometry'
import {fit} from './choreography'
import {convectionField,windGeometry} from './giantGas'
import {halfH,mix,pulse,rad,screen,smooth,V} from './math'
import type {Stage} from './stage'
import {Beacon,setDisc} from './starlight'
import bulk from './shaders/giant.glsl?raw'
import swell from './shaders/giant.vert.glsl?raw'
import disc from './shaders/giant.frag.glsl?raw'
import body from './shaders/world.vert.glsl?raw'
import gas from './shaders/giantAir.frag.glsl?raw'
import flow from './shaders/giantWind.vert.glsl?raw'
import wind from './shaders/giantWind.frag.glsl?raw'

const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const honey=V(1.369,.602,.247),ice=V(.518,.782,1.21)
const cold=new T.Color(0xb4d7ff),warm=new T.Color(0xffba79)
const bounce=new T.Color(0xff8841),fill=new T.Color(0xc8e9ff)
const rim=V(.25,.85,.319)
type Film=ReturnType<typeof giantViews>

// Integrate a subpixel core, a resolved photosphere and a wide angle
// diffraction pattern with independent, overlapping exposure shoulders.
function diffraction(v:Pick<GiantView,'x'|'y'|'flux'|'d'>){
  const log=Math.log2(Math.max(1e-12,v.d))
  const edge=smooth(.74,.39,Math.max(Math.abs(v.x),Math.abs(v.y)))
  const power=.04*smooth(-25,-15,log)+.173*smooth(-14,-7,log)+.51*smooth(-7,-2.6,log)
  return edge*power*smooth(1.12,.277,v.d)*v.flux
}

export class ArcturusScene{
  readonly ready:Promise<void>
  loaded=false
  readonly root=new T.Group()
  readonly giant=new T.Group()
  readonly point=new Beacon(honey.toArray())
  readonly blue=new Beacon(ice.toArray())
  readonly sunPoint=new Beacon([1.079,.776,.506])
  readonly u={
    field:{value:null as T.Data3DTexture|null},days:{value:0},mode:{value:0},power:{value:0},detail:{value:0},
    centre:{value:this.giant.position},radius:{value:1},toStar:{value:new T.Matrix3()},
    shells:{value:new T.Vector2(...molecularRadii)}
  }
  readonly photosphere=new T.Mesh(new T.SphereGeometry(1,352,224),new T.ShaderMaterial({
    vertexShader:bulk+swell,fragmentShader:bulk+disc,uniforms:this.u
  }))
  readonly atmosphere=new T.Mesh(new T.SphereGeometry(3.235,96,64),new T.ShaderMaterial({
    vertexShader:body,fragmentShader:bulk+gas,uniforms:this.u,side:T.BackSide,...additive
  }))
  readonly wind=new T.Mesh(windGeometry(),new T.ShaderMaterial({
    vertexShader:bulk+flow,fragmentShader:bulk+wind,uniforms:this.u,side:T.DoubleSide,...additive
  }))
  private aspect=0
  private axes!:ReturnType<typeof giantAxes>
  private rotation=new T.Matrix4()
  constructor(private readonly stage:Stage,preload:boolean){
    this.root.name='From Sirius to Arcturus'
    this.giant.name='Arcturus'
    this.photosphere.name='Rising cells and downflow lanes'
    this.atmosphere.name='Extended outer atmosphere'
    this.wind.name='Accelerating stellar wind'
    this.wind.frustumCulled=false
    this.wind.material.forceSinglePass=true
    this.wind.renderOrder=-51
    this.atmosphere.renderOrder=-52
    this.giant.add(this.photosphere,this.atmosphere,this.wind)
    this.root.add(this.giant,this.point.mesh,this.blue.mesh,this.sunPoint.mesh)
    this.root.visible=false
    stage.cinema.scene.add(this.root)
    this.ready=convectionField(preload).then(field=>{
      this.u.field.value=field
      stage.cinema.preflight(this.root,[field])
      this.loaded=true
    })
  }
  private stars(sec:number,film:Film,ar:number,height:number){
    const t=stellarKeyTime(sec)
    const {cinema}=this.stage
    const {star,sirius,home,q}=film
    this.blue.mesh.visible=this.sunPoint.mesh.visible=false
    this.giant.visible=this.point.mesh.visible=false
    if(home)this.sunPoint.show(home,ar,height)
    if(sirius){
      // When the camera rounds the giant, Sirius lies more than forty
      // light-years behind it and contributes only to the background.
      const fade=smooth(1794,1784,t)+.136*smooth(1910,1927,t)
      this.blue.show({...sirius,flux:sirius.flux*fade},ar,height)
      cinema.flares[1].set(sirius.x,sirius.y,diffraction(sirius)*fade)
      cinema.glowColors[1].copy(ice)
    }
    if(!star)return
    this.point.show(star,ar,height)
    cinema.flares[2].set(star.x,star.y,diffraction(star))
    cinema.glowColors[2].copy(honey)
    const px=star.d*height
    if(px<=.94)return
    const {u,giant}=this
    giant.visible=true
    setDisc(giant,star,ar)
    u.days.value=giantDays(sec)
    u.mode.value=oscillation(sec)
    u.power.value=smooth(.94,5.14,px)
    u.detail.value=smooth(16,134,px)
    u.radius.value=giant.scale.x
    this.wind.visible=this.atmosphere.visible=u.detail.value>0
    giant.quaternion.setFromEuler(new T.Euler(.74,u.days.value*.94*rad,-.52,'ZXY')).premultiply(q.clone().invert())
    u.toStar.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(giant.quaternion)).transpose()
  }
  draw(sec:number){
    const t=stellarKeyTime(sec)
    const {cinema,sky,craft,journey,aspect:ar}=this.stage
    if(ar!==this.aspect){
      this.aspect=ar
      this.axes=giantAxes(ar)
    }
    this.root.visible=true
    const h=cinema.resolution.y
    const film=giantViews(sec,ar,this.axes,viewport.height)
    const {star,hand,skyLight,transit}=film
    sky.aim(ar,h,t,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(film.q))
    sky.u.baseline.value.copy(film.sky)
    sky.u.field.value=halfH/film.zoom
    sky.u.skyLight.value=skyLight
    sky.u.colorDrift.value=mix(.281+.096*Math.sin(.033*t),.77+.118*Math.sin(.042*t),hand)
    this.stars(sec,film,ar,h)

    const ship=craft.root
    const {x,y,z,rx,ry,rz}=giantFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz)
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const wide=giantWide(sec)+giantPullback(t)
    const coast=mix(.986*smooth(1785,1777,t),.96,smooth(1778,1784,t))
    const drive=coast*smooth(1848,1823,t)+.89*smooth(1923,1933,t)
    craft.deploy(1)
    craft.thrust(drive,t,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    // The new course initially takes Astra closer to Barnard's Star.
    // Count distance along the new leg so nearby dust keeps flowing out.
    const coastLY=arcturusLegLY*(1-giantFirst)+(transit?-film.km:film.km)/lightYear
    const dustTime=mix(film.sky.distanceTo(this.axes.previous.start)*9.3,this.axes.dustStart+coastLY,hand)
    dust.update(528,drive,h,t+dustTime,drive*.792)
    dust.u.level.value*=1-.80*wide
    if(star&&transit){
      dust.u.focus.value.set(star.x*ar,star.y).multiplyScalar(2*halfH*pulse(1791,1799,1836,1847,t))
    }
    // Cast shadows with the incident light, handing the cold blue edge to
    // a warm extended source. Hold some fill on the back of the spacecraft.
    const heat=smooth(1783,1828,t)
    const glow=smooth(.001,.75,star?.d??0)
    const near=smooth(.45,3,star?.d??0)
    const key=film.blue.normalize().lerp(film.sight,heat)
      .addScaledVector(rim,.22+.48*hand-.55*heat+.24*near).normalize()
    const {sun,kicker,bounce:ambient}=this.stage
    this.stage.lights(key,ship.position,7.3)
    sun.color.copy(cold).lerp(warm,heat)
    sun.intensity=3.732-.84*hand+glow*(4.52+.54*oscillation(sec))
    kicker.color.setHex(0x8db6ff).lerp(fill,.73).lerp(bounce,glow)
    kicker.intensity=1.447+1.28*glow+.93*near
    ambient.intensity=.332-.18*glow
    cinema.scene.environmentIntensity=.293-.162*glow
    cinema.exposure=1.011-.31*glow-.063*near
  }
}
