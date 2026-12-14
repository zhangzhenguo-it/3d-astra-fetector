import { viewport } from './viewport'
import * as T from 'three'
import type { Stage } from './stage'
import { voyagerFinishes,bus,highGain,booms,generators,instruments } from './voyagerModel'
import { GoldenRecord,recordCentre } from './goldenRecord'
import { cameraPose,escortPose } from './encounter'
import { glowTexture } from './pyro'
import { screen,smooth,pulse,mix,halfH,V } from './math'
import { voyagerStart,lookbackStart } from './voyage'

export const encounterIn=voyagerStart-19
export const encounterOut=lookbackStart

export class Voyager {
  readonly root=new T.Group()
  readonly record:GoldenRecord
  readonly ready:Promise<void>
  loaded=false
  readonly spark=new T.Sprite(new T.SpriteMaterial({
    map:glowTexture(),color:0xffedc4,blending:T.AdditiveBlending,transparent:true,depthWrite:false
  }))
  constructor(stage:Stage){
    this.root.name='Voyager 1'
    this.hide()
    const m=voyagerFinishes(stage.paint)
    const {cinema}=stage
    cinema.scene.add(this.root,this.spark)
    this.record=new GoldenRecord(this.root,m)
    // Distribute static mesh generation over the preceding cruise. A direct
    // seek waits on the same promise and never displays an incomplete craft.
    const assemble=async()=>{
      for(const build of [bus,highGain,booms,generators,instruments]){
        await new Promise<void>(done=>setTimeout(done,0))
        build(this.root,m)
      }
    }
    this.ready=Promise.all([this.record.loaded,assemble()]).then(([maps])=>{
      cinema.preflight(this.root,maps)
      this.loaded=true
    })
  }
  hide(){
    this.root.visible=false
    this.spark.visible=false
  }
  update(stage:Stage,sec:number,global:T.Vector3){
    const age=sec-voyagerStart
    const {craft,cinema,sky,aspect:ar}=stage
    const escort=escortPose(age,ar,viewport.height)
    const ship=craft.root,rot=ship.rotation,a=escort.angles
    ship.visible=escort.visible
    if(ship.visible){
      ship.position.lerp(screen(escort.x,escort.y,escort.z,ar),escort.amount)
      rot.set(mix(rot.x,a.x,escort.amount),mix(rot.y,a.y,escort.amount),mix(rot.z,a.z,escort.amount),'ZXY')
    }
    const lens=cameraPose(age,ar,viewport.height)
    const {x,y,z,tilt,yaw,bank,blend}=lens
    const wide=pulse(-9,.5,41.4,46.8,age)
    const close=pulse(10.5,15.2,36.9,40.7,age)
    const root=this.root
    root.rotation.set(tilt,yaw,bank,'ZXY')
    // Near clipping is tuned for planet surfaces. Scale the whole camera-
    // relative coordinate system together for the sub-metre dolly.
    const units=mix(1,16,close)
    const pivot=V(0,.32,0).lerp(recordCentre,blend)
    const target=screen(x,y,z*units,ar)
    root.scale.setScalar(units)
    root.position.copy(target).addScaledVector(pivot.applyQuaternion(root.quaternion),-units)
    root.visible=z<2400
    this.record.update(age)
    // The tiny return and the resolved antenna share one optical axis.
    const brightness=smooth(-12.5,-7,age)*smooth(47,45.4,age)*smooth(96,880,z)
    this.spark.visible=brightness>.0001
    if(this.spark.visible){
      const depth=Math.min(z,12000)
      this.spark.position.copy(screen(x,y,depth,ar))
      this.spark.scale.setScalar((.012+7/cinema.resolution.y)*2*halfH*depth)
      this.spark.material.opacity=brightness*(.76+.23*Math.sin(.78*age))
    }
    if(wide<=0)return
    // The relative sky rotation follows the same orbit as the hardware.
    const ref=cameraPose(-8,ar)
    const initial=new T.Quaternion().setFromEuler(new T.Euler(ref.tilt,ref.yaw,ref.bank,'ZXY'))
    const arc=initial.multiply(root.quaternion.clone().invert())
    const angle=new T.Quaternion().slerp(arc,wide)
    sky.u.attitude.value.multiply(new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(angle)))
    sky.u.skyLight.value*=1-.18*wide
    const key=V(-.58,.82,.49).normalize().applyQuaternion(root.quaternion)
    const direction=global.clone().lerp(key,wide).normalize()
    // Track the active subject with a progressively tighter shadow frustum.
    const focus=pulse(-.8,3.5,41.6,44,age)
    const centre=ship.position.clone().lerp(target,focus)
    const extent=mix(7.3,mix(5.1,.59,close)*units,focus)
    stage.lights(direction,centre,extent)
    stage.sun.intensity=mix(stage.sun.intensity,2.82,wide)
    stage.sun.color.lerp(new T.Color(0xfff0dc),wide)
    stage.kicker.intensity=mix(stage.kicker.intensity,1.64,wide)
    stage.bounce.intensity=mix(stage.bounce.intensity,.44,wide)
    cinema.scene.environmentIntensity=mix(cinema.scene.environmentIntensity,.47,wide)
    cinema.exposure=mix(cinema.exposure,1.03,wide)
  }
}
