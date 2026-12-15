import * as T from 'three'
import {eagleLegLY,lightYear,wrLegLY,AU} from './astrometry'
import {fit} from './choreography'
import {crossingField} from './cygnusGas'
import {eagleKeys} from './eagle'
import {halfH,mix,pulse,screen,smooth} from './math'
import {stellarField} from './nebula'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import {carbonRadius,obRadius,wrKeys,wrStops} from './wr104'
import {third} from './wr104Flow'
import {WRLayers} from './wr104Layers'
import {wrAxes,wrFraming,wrLighting,wrViews,wrWide,type WRAxes,type WRDeparture,type WRView} from './wr104View'

const gold=new T.Color(0xffaf60),blue=new T.Color(0x91cbff)
export class WRScene {
  readonly root=new T.Group()
  private axes!:WRAxes
  private aspect=0
  private rotation=new T.Matrix4()
  readonly layers:WRLayers
  readonly past=stellarField()
  readonly field=stellarField()
  readonly far=new Beacon([1.49,.733,.379])
  readonly carbon=new Beacon([1.37,.864,.513])
  readonly ob=new Beacon([.552,.891,1.51])
  readonly companion=new Beacon([.688,.917,1.26])
  loaded=false
  readonly ready:Promise<void>
  constructor(private stage:Stage,preload:boolean){
    const {cinema}=stage
    this.layers=new WRLayers(cinema.renderer,()=>cinema.quality)
    this.root.name='WR 104 • Pinwheel Nebula'
    this.root.add(this.past,this.field,...this.layers.meshes,this.far.mesh,this.carbon.mesh,this.ob.mesh,this.companion.mesh)
    this.root.visible=false
    cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    const {cinema}=this.stage,batches=this.layers.queue
    this.orient(cinema.camera.aspect,preload?batches:undefined)
    let start=performance.now()
    for(const populate of batches){
      if(preload&&performance.now()-start>2.5){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      populate()
    }
    batches.length=0
    cinema.queueTexture(this.root,this.layers.texture)
    await cinema.primeShaders(this.root,this.layers.folds.scene,this.layers.cold.scene,this.layers.haze.scene)
    this.loaded=true
  }
  private orient(ar:number,batches?:(()=>void)[]){
    this.axes=wrAxes(ar)
    this.aspect=ar
    for(const m of [this.past,this.field])m.geometry.dispose()
    this.past.geometry=crossingField(this.axes.previous.heading,eagleLegLY,6611,batches)
    this.field.geometry=crossingField(this.axes.heading,wrLegLY,104,batches)
  }
  private sky(sec:number,v:WRView,height:number){
    const {sky,journey}=this.stage,{t,hand,zoom}=v
    const old=t+wrKeys.wr104-eagleKeys.eagle
    sky.aim(this.aspect,height,t+wrKeys.wr104,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.46+.16*Math.sin(old*.027),.34+.17*Math.cos(t*.038),hand)
    const swap=smooth(-156,-115,t)
    for(const m of [this.past,this.field]){
      const first=m===this.past,u=m.material.uniforms
      u.attitude.value.copy(sky.u.attitude.value)
      u.zoom.value=zoom
      u.height.value=height
      u.cruise.value.copy(v.sky).sub(first?this.axes.previous.previous.target:this.axes.previous.target)
      u.pulseTime.value=first?old:t
      u.starPower.value=(first?1-swap:swap)*Math.min(1,v.skyLight)
      m.visible=u.starPower.value>.0001
    }
    if(sec<wrStops.wrFlight)journey.eagle!.depart(sec,v.sky,v.q,zoom)
  }
  private lights(v:WRView,h:number){
    const {cinema}=this.stage,{observer,zoom,wr,ob,center}=v
    const d=observer.length(),ly=d*AU/lightYear
    const see=smooth(-149,-121,v.t)
    const rangeLight=see*(.28+.26*smooth(2000,91,ly)+.66*smooth(12,.06,ly))
    const flare=(m:Beacon,j:number,p:typeof center,diameter:number,power:number,glow:number,r:number,g:number,b:number)=>{
      m.mesh.visible=false
      const off=Math.max(Math.abs(p.x),Math.abs(p.y))
      if(!p.visible||off>=.69||power<=0)return
      m.show({...p,d:diameter,depth:12700,flux:power},this.aspect,h)
      cinema.flares[j].set(p.x,p.y,power*glow*smooth(.64,.46,off))
      cinema.glowColors[j].set(r,g,b)
    }
    const gap=wr.visible&&ob.visible?Math.hypot((wr.x-ob.x)*this.aspect,wr.y-ob.y):1
    const split=smooth(.0012,.012,gap)
    const near=smooth(524,18,d)
    const flux=split*(1.34+.26*near)*see
    const a=carbonRadius*zoom/(halfH*observer.distanceTo(v.stars.wr))
    const b=obRadius*zoom/(halfH*observer.distanceTo(v.stars.ob))
    flare(this.far,1,center,.008*smooth(.49,.011,ly),rangeLight*(1.-split),.206,1.28,.587,.264)
    flare(this.carbon,2,wr,a,flux,(.116+.121*near)*smooth(.55,.061,a),1.21,.641,.273)
    flare(this.ob,3,ob,b,.91*flux,(.12+.089*near)*smooth(.54,.055,b),.32,.694,1.33)
    const thirdFlux=smooth(88000,11580,observer.distanceTo(third))*(.58+1.66*pulse(98,114,130,144,v.t))
    flare(this.companion,0,v.b,.0027+.01*pulse(95,114,130,144,v.t),thirdFlux,.169,.437,.704,1.22)
  }
  // Keep the pinwheel on its original sky bearing as the ship turns.
  depart(sec:number,pose:WRDeparture){
    const {aspect,cinema}=this.stage
    if(aspect!==this.aspect)this.orient(aspect)
    const v=wrViews(sec,aspect,this.axes,viewport.height,pose)
    this.root.visible=true
    this.past.visible=this.field.visible=false
    this.layers.update(v,aspect,cinema.resolution.y)
    if(this.layers.folds.image.visible||this.layers.haze.image.visible)cinema.backdrop=this.layers.render
    this.lights(v,cinema.resolution.y)
  }
  draw(sec:number){
    const {stage}=this,{craft,cinema,journey,aspect:ar}=stage
    if(ar!==this.aspect)this.orient(ar)
    const h=cinema.resolution.y,v=wrViews(sec,ar,this.axes,viewport.height)
    const {t,sky,close}=v,clock=t+wrKeys.wr104
    this.root.visible=true
    this.sky(sec,v,h)
    this.layers.update(v,ar,h)
    if(this.layers.folds.image.visible||this.layers.haze.image.visible)cinema.backdrop=this.layers.render
    this.lights(v,h)
    const {x,y,z,rx,ry,rz}=wrFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz),wide=wrWide(sec),ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const drive=.9*smooth(-8,-43,t)+.18*pulse(12,26,36,47,t)+.22*pulse(99,113,124,138,t)+
      .29*pulse(172,190,207,226,t)+.17*pulse(324,339,351,368,t)+.21*pulse(461,478,504,520,t)+
      .84*smooth(674,705,t)
    craft.deploy(1)
    craft.thrust(drive,clock,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    dust.update(528,drive,h,clock+this.axes.previous.dustOffset(clock,sky),drive*.792)
    dust.u.level.value*=1-.76*wide
    if(v.center.visible&&t<0)dust.u.focus.value.set(v.center.x*ar,v.center.y).multiplyScalar(2*halfH*pulse(-140,-119,-24,-10,t))
    const {key,fill,warmth,keyPower,fillPower,lightB}=wrLighting(v,this.axes)
    stage.lights(key,ship.position,7.3)
    const {sun,kicker,bounce}=stage
    sun.color.copy(blue).lerp(gold,warmth)
    sun.intensity=keyPower
    kicker.color.setHex(0xff9b55).lerp(blue,mix(warmth,1,lightB))
    kicker.intensity=fillPower
    kicker.position.copy(ship.position).add(fill)
    bounce.intensity=.332-.11*close
    bounce.color.setHex(0xbfd8ff).lerp(gold,warmth*.43)
    cinema.scene.environmentIntensity=.293-.1*close
    cinema.exposure=1.011-.092*v.nearWind-.104*v.closePass
  }
}
