import * as T from 'three'
import {project} from './cassiopeiaView'
import {Beacon} from './starlight'
import {fit} from './choreography'
import {propulsion} from './outboundView'
import {centreStops,giantAU,farewell} from './galactic'
import {GalacticLayers} from './galacticLayers'
import {centreAxes,centreFraming,centreView,centreWide,type CentreAxes,type CentreView} from './galacticView'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import type {Stage} from './stage'
import {stellarKeyTime} from './stellarClock'
import {viewport} from './viewport'

const ice=new T.Color(0x9ecbff),gold=new T.Color(0xff9b55),ember=new T.Color(0xff793a)
const white=new T.Color(0xffdfad),blue=new T.Color(0x86beff)
export class GalacticScene {
  readonly root=new T.Group()
  readonly layers:GalacticLayers
  readonly glimmer=new Beacon([.61,1.24,2.3])
  readonly red=new Beacon([2.54,.68,.09])
  private axes!:CentreAxes
  private ar=0
  private rotation=new T.Matrix4()
  loaded=false
  readonly ready:Promise<void>
  constructor(private stage:Stage,preload:boolean){
    const {cinema}=stage
    this.layers=new GalacticLayers(cinema.renderer,()=>cinema.quality)
    this.root.name='Galactic center • the final survey'
    this.root.add(...this.layers.meshes,this.glimmer.mesh,this.red.mesh)
    this.root.visible=false
    cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    const {cinema}=this.stage,{layers}=this
    let start=performance.now()
    for(const fill of layers.queue){
      if(preload&&performance.now()-start>2){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      fill()
    }
    layers.queue.length=0
    cinema.queueTexture(this.root,layers.texture)
    cinema.queueTexture(this.root,layers.rays)
    await cinema.primeShaders(this.root,layers.stars.shells,layers.cloudScene,layers.glowScene,layers.galaxy.distribution,layers.galaxy.medium)
    this.loaded=true
  }
  private lights(v:CentreView){
    const {stage}=this,{craft,sun,kicker,bounce,cinema}=stage,{t,hand,flare}=v
    const ship=craft.root,hot=v.young,red=v.giantLight
    const glass=pulse(373,413,601,665,t),core=smooth(798,869,t)
    const flyby=pulse(713,736,743,768,t)+pulse(786,797,800,807,t)
    const cloud=pulse(-44,0,141,189,t),shade=pulse(61,84,93,118,t)
    const warm=smooth(619,474,t)*.25+core*.94
    const inv=v.camera.clone().invert()
    const key=V(.25,.85,.319).lerp(V(.73,.42,-.37),hand).normalize()
    key.lerp(v.giantEye.clone().negate().applyQuaternion(inv).normalize(),red)
    key.lerp(v.hot.clone().applyQuaternion(inv).normalize(),hot*.84)
    key.lerp(V(-.76,.26,-.42),glass*.74)
    if(flyby>0){
      const star=v.group[t<780?0:4].position
      const hot=star.clone().sub(v.inner).normalize().applyQuaternion(inv)
      key.lerp(hot,.78*flyby)
    }
    key.lerp(V(.59,.23+.56*flare,-.75),core)
    stage.lights(key.normalize(),ship.position,7.3)
    sun.color.copy(ice).lerp(white,hand*.86).lerp(ember,red).lerp(blue,hot+.56*glass+.84*flyby)
      .lerp(gold,core).lerp(white,flare*.53)
    sun.intensity=2.89+.52*hand+red*3.28+hot*2.04-.45*cloud-1.75*shade+core*.77+flare*4.3+flyby*3.86
    // Follow the arriving light across the bus and the back of the dish.
    const stars=pulse(-55,-43,-30,-17,t)+pulse(145,165,207,228,t)
    const fill=V(4,3,-5).lerp(V(-6,-2,-1),hand)
    if(stars>0)fill.lerp(v.eye.clone().negate().applyQuaternion(inv).normalize().multiplyScalar(6),stars)
    kicker.color.copy(gold).lerp(blue,hand).lerp(gold,glass*.87).lerp(ember,.74*core).lerp(white,stars)
    kicker.position.copy(ship.position).add(fill)
    kicker.intensity=1.447+.94*hand-1.1*shade+.72*glass-.59*core+.81*flare+1.47*flyby+2.2*stars
    bounce.color.setHex(0xbfd8ff).lerp(ice,hand).lerp(ember,warm*.61)
    bounce.intensity=.332+.29*hand-.42*shade-.23*red-.4*core
    cinema.scene.environmentIntensity=.293+.158*hand-.19*shade-.15*red-.29*core
    cinema.exposure=1.011-.04*hand-.176*red-.093*hot+.014*glass
  }
  draw(sec:number){
    const {stage,layers}=this,{craft,cinema,journey,sky,aspect:ar}=stage
    if(this.ar!==ar){this.ar=ar;this.axes=centreAxes(ar)}
    const h=cinema.resolution.y,age=stellarKeyTime(sec),v=centreView(sec,ar,this.axes,viewport.height)
    const {t,zoom}=v
    this.root.visible=true
    layers.update(v,ar,h)
    sky.aim(ar,h,age,0,0,0,v.rise)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.56+.14*Math.cos(706*.031),.67,v.hand)
    if(sec<centreStops.centreFlight){
      journey.arches!.depart(sec,v)
      const previous=cinema.backdrop
      cinema.backdrop=camera=>{previous?.(camera);layers.render(camera)}
    }else cinema.backdrop=layers.render
    const {x,y,z,rx,ry,rz}=centreFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz),wide=centreWide(sec),ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const {thrust,burn,coast,departure,beacon}=propulsion(t)
    // Below one optical resolution element, integrate the probe as a
    // point. Remove the solid geometry too, even on a direct end seek.
    ship.visible=t<farewell.gone&&depth<14500
    this.glimmer.show({x,y,d:.001,depth,flux:wide*1.78+beacon*2.64},ar,h)
    this.red.mesh.visible=false
    const apparent=giantAU*v.zoom/(halfH*v.giantEye.length())
    if(t>158&&t<325&&v.giant.visible){
      const power=smooth(158,226,t)*smooth(.033,.001,apparent)
      this.red.show({...v.giant,d:apparent,depth:12800,flux:power*1.73},ar,h)
      const gate=smooth(.58,.43,Math.max(Math.abs(v.giant.x),Math.abs(v.giant.y)))
      cinema.flares[1].set(v.giant.x,v.giant.y,gate*power*.53)
      cinema.glowColors[1].set(1.84,.351,.064)
    }
    // The camera picks up a short blue streak when each approaching
    // star sweeps past. Use the source's actual place on the sensor.
    if(t>=680&&t<808){
      const pick=t<780?0:4,star=v.group[pick]
      const d=star.position.clone().sub(v.inner).applyQuaternion(v.camera.clone().invert())
      const p=project(d,ar,zoom)
      p.y+=v.rise
      if(p.visible){
        const gate=smooth(.58,.41,Math.max(Math.abs(p.x),Math.abs(p.y)))
        const power=pick===0?pulse(680,723,745,771,t)*(.044+.167*smooth(1610,125,star.radius)):
          pulse(786,796,798,808,t)*(.019+.124*smooth(48,12,star.radius))
        cinema.flares[1].set(p.x,p.y,power*gate)
        cinema.glowColors[1].set(.49,.85,1.64)
      }
    }
    craft.deploy(1)
    const drive=mix(.91*smooth(679,711,706),.94,v.hand)*smooth(-5,-21,t)+
      .26*pulse(6,34,142,172,t)+.36*pulse(180,215,239,260,t)+.22*pulse(293,317,366,400,t)+
      .17*pulse(451,498,627,656,t)+.25*pulse(775,792,814,844,t)+thrust
    craft.thrust(drive,age,(wide+beacon)*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    dust.update(528,drive,h,age+this.axes.previous.previous.previous.dustOffset(age,v.sky),drive*.792)
    dust.u.level.value*=1-.76*wide
    this.lights(v)
    if(t>1105){
      const {sun,kicker,bounce}=stage
      const w=smooth(1105,1125,t),escape=smooth(1150,1198,t)
      const distant=smooth(1237,1318,t),turn=smooth(farewell.turn,farewell.aligned,t)
      const key=V(.72,.51,-.48).lerp(V(-.79,.34,-.61),smooth(1130,1157,t))
        .lerp(V(.6,.47,-.7),smooth(1195,1221,t)).lerp(V(-.61,.32,.79),turn)
      const direction=sun.position.clone().sub(ship.position).normalize().lerp(key,w)
      const fill=kicker.position.clone()
      stage.lights(direction.normalize(),ship.position,7.3)
      sun.color.lerp(white,escape).lerp(gold,.45*distant).lerp(ice,.69*turn)
      sun.intensity+=w*(1.07+burn*3.05-1.74*distant)
      const motor=V(0,0,-3.6).applyQuaternion(ship.quaternion)
      const jet=burn+departure
      kicker.position.copy(fill).lerp(ship.position.clone().add(motor),jet)
      kicker.color.lerp(blue,w)
      kicker.intensity+=w*(.76+4*jet+.58*distant)
      bounce.intensity+=.116*w
      cinema.scene.environmentIntensity+=.123*w
      dust.u.level.value=.37*coast
      dust.u.time.value=2*(1192-t)
      dust.mesh.visible=coast>.001
      if(jet>0){
        const source=ship.position.clone().addScaledVector(motor,.64)
        const p=project(source,ar,1)
        cinema.flares[1].set(p.x,p.y,jet*(.038*burn+.08*departure))
        cinema.glowColors[1].set(.24,.68,1.59)
      }
    }
  }
}
