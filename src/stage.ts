import * as T from 'three'
import { Journey } from './journey'
import { Launch } from './launch'
import { Cinema, reflector } from './cinema'
import { palette } from './finishes'
import { Probe } from './probe'
import { Sky } from './sky'
import { World } from './worlds'
import { halfH, rad, V, screen, smooth } from './math'
import { compact } from './files'
import { orbitStart } from './voyage'

export class Stage {
  launch!:Launch
  private loading?:Promise<void>
  launchReady=false
  readonly journey:Journey
  readonly cinema:Cinema
  readonly sky:Sky
  readonly earth:World
  readonly paint=palette()
  readonly craft=new Probe(this.paint)
  readonly sun=new T.DirectionalLight(0xffebce,3.24)
  readonly bounce=new T.HemisphereLight(0xbfd8ff,0x58729f,.57)
  readonly kicker=new T.DirectionalLight(0x8db6ff,1.9)
  readonly ready:Promise<void>
  aspect=1
  constructor(canvas:HTMLCanvasElement){
    const rig=this.cinema=new Cinema(canvas)
    this.sky=new Sky(rig.scene)
    this.earth=new World('earth',rig.scene)
    this.journey=new Journey(this)
    rig.scene.add(this.craft.root,this.sun,this.sun.target,this.bounce,this.kicker,this.kicker.target)
    rig.scene.environment=reflector()
    rig.scene.environmentIntensity=.62
    this.sun.castShadow=true
    this.sun.shadow.mapSize.setScalar(compact?1024:2048)
    this.sun.shadow.bias=-.00018
    this.sun.shadow.normalBias=.006
    this.sun.shadow.radius=2
    this.ready=Promise.all([this.earth.ready,this.sky.ready]).then(()=>{})
  }
  lights(dir:T.Vector3,target:T.Vector3,extent=7){
    this.sun.position.copy(target).addScaledVector(dir,extent*3.2)
    this.sun.target.position.copy(target)
    this.kicker.target.position.copy(target)
    this.kicker.position.copy(target).add(V(4,3,-5))
    const cam=this.sun.shadow.camera
    if(cam.right!==extent){
      Object.assign(cam,{left:-extent,right:extent,top:extent,bottom:-extent,near:.15,far:extent*8})
      cam.updateProjectionMatrix()
    }
  }
  loadLaunch(){
    return this.loading??=this.prepareLaunch()
  }
  private async prepareLaunch(){
    this.launch=new Launch(this)
    await this.launch.ready
    this.start()
    this.launch.draw(22)
    this.cinema.primeLaunch()
    this.start()
    this.launch.draw(5.63)
    this.cinema.primeLaunch()
    this.start()
    this.launchReady=true
  }
  fly(t:number){
    this.start()
    if(t<orbitStart)this.launch.draw(t)
    else this.journey.draw(t)
    this.cinema.draw(t)
  }
  start(){
    this.cinema.backdrop=undefined
    if(this.launch){
      this.launch.rocket.frame.visible=false
      this.launch.clouds.mesh.visible=false
    }
    this.aspect=this.cinema.camera.aspect
    this.sun.color.setHex(0xffeddb)
    this.sun.intensity=3.2
    this.bounce.intensity=.48
    this.bounce.position.set(0,1,0)
    this.bounce.color.setHex(0xbfd8ff)
    this.kicker.intensity=1.48
    this.kicker.color.setHex(0x8db6ff)
    this.cinema.scene.environmentIntensity=.56
    this.cinema.exposure=1
    for(const light of this.cinema.flares)light.set(0,0,0)
    this.cinema.glowColor.set(1,.72,.43)
    this.sky.u.plate.value=this.sky.u.air.value=this.sky.u.solar.value=0
    this.sky.u.skyLight.value=1
    this.sky.u.colorDrift.value=0
    this.sky.u.baseline.value.set(0,0,0)
    this.journey.hide()
    this.craft.root.visible=true
  }
  // Intersect a ray from the lens with the apparent limb. The flare rides
  // that tangent even on portrait displays and when the camera drifts.
  sunrise(y:number,power:number){
    const center=this.earth.group.position
    const a=this.aspect
    let lo=-1,hi=center.x/(-center.z*2*a*halfH)
    for(let i=0;i<18;i++){
      const x=(lo+hi)/2
      const b=screen(x,y,1,a).normalize().cross(center).length()
      if(b>this.earth.desc.r)lo=x
      else hi=x
    }
    this.sky.u.sunPos.value.set(lo,y,.013)
    this.sky.u.solar.value=power
    this.cinema.flare.set(lo,y,power*1.38)
    this.cinema.glowColor.set(1,.492,.198)
  }
  title(t:number,px:number,py:number,space:{top:number,bottom:number}){
    this.start()
    const ar=this.aspect, mob=ar<=.96
    const {cinema,sky,earth}=this, ship=this.craft.root
    const bob=Math.sin(t*.27),roll=Math.sin(t*.151)
    const light=V(-.78,.34,-.475).normalize()
    // In portrait, leave 2% of the screen at each edge for the probe's
    // motion. Its deployed wings span roughly 11.8 / z screen heights.
    const room=Math.max(.06,space.bottom-space.top-.04)
    const z=mob?Math.max(15.8/ar,11.8/room):Math.max(16.2,17.26*(1.68/ar)**.7)
    const center=mob?.5-(space.top+space.bottom)*.5:.109
    ship.position.copy(screen(mob?.065:.191+px*.007,center+bob*.007+py*.006,z,ar))
    ship.rotation.set(-.306+.027*bob+py*.041,-.928+.057*roll+px*.032,(mob?.17:.215)+.029*roll,'ZXY')
    this.craft.deploy(1)
    this.craft.thrust(0)
    this.sun.intensity=3.7
    this.sun.color.setHex(0xffd29a)
    this.kicker.intensity=.89
    this.bounce.intensity=.274
    cinema.scene.environmentIntensity=.536
    this.lights(light,ship.position)
    const x=mob?.77:.424,y=mob?-.67:-.949
    earth.pose(ar,t,x,y,mob?1.45:1.773,-169+t*.16,32,-25,V(-.585,.094,-1))
    sky.aim(ar,cinema.resolution.y,t,-1.94+px*.004+t*.0013,.045,-.39)
    sky.u.skyLight.value=.248
    this.sunrise(mob?.084:-.174,.982)
    cinema.draw(t)
  }
}
