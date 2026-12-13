import * as T from 'three'
import { mix, pulse, rad, screen, smooth, track, V } from './math'
import { altitudeKm, ascentCamera, horizonPose, fairingTime, upperTime } from './ascent'
import { orbitStart, sourceTime } from './voyage'
import { CloudDeck } from './clouds'
import { Rocket } from './vehicle'
import { Pad } from './pad'
import { Engine, Sparks, Steam } from './pyro'
import type { Stage } from './stage'

export const insertion=[49,-.148,.084,26,-.354,-.968,.224]

export class Launch {
  readonly clouds:CloudDeck
  readonly rocket:Rocket
  readonly pad:Pad
  readonly steam:Steam
  readonly sparks:Sparks
  readonly primary:Engine
  readonly side:Engine[]
  readonly upper:Engine
  readonly plumeLight=new T.PointLight(0xff6e13,0,56,1.72)
  readonly spot=new T.PointLight(0xffedc6,0,110,1.655)
  readonly ready:Promise<void>
  constructor(readonly stage:Stage){
    this.clouds=new CloudDeck(stage.cinema.scene)
    const rocket=this.rocket=new Rocket(stage.paint)
    const pad=this.pad=new Pad(stage.paint)
    rocket.stack.add(pad.root)
    this.primary=new Engine(rocket.main,2.07,47,.159)
    this.side=rocket.boosters.map(g=>new Engine(g,1.303,42,.108))
    this.upper=new Engine(rocket.second,1.174,29.3,39.41,true)
    this.steam=new Steam(rocket.stack)
    this.sparks=new Sparks(rocket.stack)
    this.ready=this.steam.ready
    rocket.stack.add(this.plumeLight,pad.root)
    // Keep the same set of light sources when the pad slips out of view.
    // The work light fades out long before that, without a new GPU program.
    rocket.stack.add(this.spot)
    this.spot.position.set(2,8.21,22.3)
    rocket.frame.visible=false
    stage.cinema.scene.add(rocket.frame)
  }
  draw(sec:number){
    const {stage,rocket,pad}=this
    const {cinema,earth,sky,craft}=stage
    const ar=stage.aspect
    // Burn envelopes follow the mission cues. Turbulence, vibration, the
    // chase camera and detached parts all move in real playback seconds.
    const t=sourceTime(sec)
    const [ref,dist,x,y,rx,ry,rz]=track(sec,ascentCamera)
    const dx=rx*rad,dy=ry*rad
    const km=altitudeKm(sec),metres=km*1000
    const power=pulse(4.051,5.18,23.43,23.89,t)
    const sidePower=pulse(4.34,5.15,17.77,18.3,t)
    const secondPower=pulse(26.049,26.56,35.47,36.28,t)
    const shake=power*(.036+.187*pulse(4,5.35,6.8,10.4,sec))+.071*pulse(25.9,26.28,26.5,27.59,t)
    const blend=smooth(42,49,t),narrow=smooth(1.27,.46,ar)
    const mobile=mix(1+smooth(1,.44,ar)*(.176+.842*smooth(31,61,sec)),1+narrow*(.27+8/dist),blend)
    rocket.frame.visible=sec<orbitStart
    rocket.frame.position.copy(screen(x*(1-.24*narrow*blend),y,dist*mobile,ar))
    rocket.frame.position.x+=Math.sin(sec*78.5)*shake*.65
    rocket.frame.position.y+=Math.cos(sec*64.54)*shake
    rocket.frame.rotation.set(dx,dy,rz*rad,'ZXY')
    rocket.stack.position.y=-ref
    rocket.animate(sec)
    pad.root.position.y=-metres
    pad.root.visible=km<.3
    pad.animate(sec)
    const expansion=smooth(1.5,38,km)
    this.primary.update(sec,power,expansion)
    this.side.forEach((m,i)=>m.update(sec+i*.11,sidePower,expansion))
    this.upper.update(sec,secondPower)
    this.steam.update(sec,metres,dx,dy)
    this.sparks.update(sec)
    this.spot.intensity=17*smooth(10,5,sec)
    this.spot.position.y=8.21-metres
    this.plumeLight.intensity=(340*power+290*sidePower+91*secondPower)*(1+.06*Math.cos(57*sec))
    this.plumeLight.position.set(0,sec>=upperTime?38.1:-1.67,1.35)
    this.plumeLight.color.setHex(sec>=upperTime?0x80b8ff:0xff7119)

    const ship=craft.root
    ship.visible=sec>fairingTime-.48
    if(ship.visible){
      ship.position.set(0,59.35-ref,0).applyQuaternion(rocket.frame.quaternion).add(rocket.frame.position)
      ship.quaternion.copy(rocket.frame.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI*.5))
      const turn=smooth(38,49,t)
      ship.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(insertion[4],insertion[5],insertion[6],'ZXY')),turn)
      craft.deploy(smooth(40.13,47.88,t))
      craft.thrust(0)
    }
    const air=.74*smooth(44,3,km)+.26*smooth(93,12,km)
    const panel=smooth(17.8,12.9,sec)
    const u=sky.u
    u.air.value=air
    u.plate.value=panel
    const base=.967-.162*smooth(1,5.49,sec)+.128*smooth(6,14,sec)
    const h=Math.min(1,2.31/ar)*base
    const w=h*ar/2.31
    u.plateMove.value.set(.494+.016*Math.cos(sec*.4),.488-.06*smooth(2,5.12,sec)+.34*smooth(5.28,12.8,sec)-.205*smooth(12.8,18,sec),w,h)
    if(sec<17.8){
      const p=u.plateMove.value
      const fx=(.23-p.x)/p.z,fy=(.382-p.y)/p.w
      cinema.flare.set(fx,fy,.636*panel*smooth(1.05,.47,Math.abs(fx)))
      cinema.glowColor.set(1,.357,.091)
    }
    const {axis,d,spin,tilt,roll,light:earthLight,tangent}=horizonPose(sec,ar,km)
    this.clouds.update(sec,ar,km,axis,tangent,dy,air)
    if(sec>=33){
      earth.pose(ar,t,0,0,d,spin,tilt,roll,earthLight)
      // Keep the globe behind the vehicle, the wake and the cloud pass.
      // Scaling the centre and radius together leaves its limb unchanged.
      const depth=earth.group.position.length()
      const scale=mix(Math.max(1,720/(depth-earth.desc.r)),1,smooth(55,74,sec))
      earth.group.position.copy(axis).multiplyScalar(depth*scale)
      earth.group.scale.multiplyScalar(scale)
    }
    sky.aim(ar,cinema.resolution.y,sec,-2.426+dy*.73,-.43-dx*.93,-.55-rz*rad*.424)
    u.skyLight.value=.39
    const vac=smooth(.07,45,km)
    const light=V(-.82,.138,-.62).lerp(V(-.94,.39,-.2),vac).normalize()
    stage.lights(light,rocket.frame.position,mix(53,8.6,smooth(30,41.7,t)))
    stage.sun.color.setHex(0xffbe74).lerp(new T.Color(0xffebd5),vac)
    stage.sun.intensity=3.61-.49*vac+panel*.52
    stage.bounce.intensity=.329+air*.016
    stage.kicker.intensity=.18+vac*.61
    cinema.scene.environmentIntensity=.305-air*.092
    cinema.exposure=.821-.247*power*pulse(4.2,5.39,7.87,10,sec)+.059*vac
  }
}
