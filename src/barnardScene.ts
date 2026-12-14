import {stellarKeyTime} from './stellarClock.ts'
import * as T from 'three'
import {barnardPlanets,barnardKeys,barnardStops,barnardWorlds,type BarnardWorld} from './barnard'
import {barnardAxes,barnardDistance,barnardFraming,barnardSky,barnardViews,deepHold,localLegs} from './barnardView'
import {BarnardPlanet} from './barnardWorld'
import {stellarTransit} from './centauri'
import {stellarGlare} from './centauriView'
import {dolly,fit,thrust} from './choreography'
import {halfH,mix,pulse,screen,smooth,TAU,V} from './math'
import {Star} from './starlight'
import type {Stage} from './stage'
import type {quartet} from './quartet'

// The circles share their orbital basis and depth buffer with the four
// spheres. Each trail disappears behind the body on its own orbit.
class PlanetTracks{
  readonly group=new T.Group()
  readonly paths
  constructor(){
    const circle=new T.BufferGeometry().setFromPoints(Array.from({length:384},(_,i)=>{
      const a=i*TAU/384
      return V(Math.cos(a),Math.sin(a),0)
    }))
    this.paths=barnardWorlds.map((id,i)=>{
      const line=new T.LineLoop(circle,new T.LineBasicMaterial({
        color:[0xffdbb0,0xffb47d,0xffdea0,0xaccfff][i],transparent:true,depthWrite:false,blending:T.AdditiveBlending
      }))
      line.name=id+' orbit'
      line.renderOrder=-60
      line.scale.setScalar(barnardPlanets[id].axis/barnardPlanets.barnardE.axis)
      this.group.add(line)
      return line
    })
  }
  draw(system:ReturnType<typeof quartet>,age:number){
    const {X,Y,axis,centre,lines,entrance}=system
    // Wait until the close-range lens has joined the wide camera before
    // tracing the orbits. Both use the same focus and inclination here.
    this.group.visible=entrance===1&&lines>0
    if(!this.group.visible)return
    this.group.position.copy(centre)
    this.group.scale.setScalar(axis)
    this.group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,V().crossVectors(X,Y)))
    this.paths.forEach((line,i)=>line.material.opacity=.099*lines*smooth(8.6+i*.48,10.5+i*.48,age))
  }
}

export class BarnardScene{
  readonly root=new T.Group()
  readonly star=new Star('barnard')
  readonly planets={} as Record<BarnardWorld,BarnardPlanet>
  readonly paths=new PlanetTracks()
  private readonly windows=localLegs.map(({to,end},i)=>({
    id:to,start:end-13,end:(localLegs[i+1]?.start??barnardStops.quartet)+7
  }))
  private readonly overview:Promise<void>
  private loaded=false
  private aspect=0
  private axes!:ReturnType<typeof barnardAxes>
  constructor(private readonly stage:Stage){
    this.root.name='Barnard’s Star'
    this.root.visible=false
    this.root.add(this.star.group,this.star.beacon.mesh,this.paths.group)
    stage.cinema.scene.add(this.root)
    const planets=barnardWorlds.map(id=>{
      const body=this.planets[id]=new BarnardPlanet(id)
      this.root.add(body.group,body.beacon.mesh)
      return body
    })
    this.overview=Promise.all(planets.map(p=>p.ready)).then(()=>{
      stage.cinema.preflight(this.root,[this.star.noise,...planets.flatMap(p=>p.maps)])
      this.loaded=true
    })
  }
  ready(t:number){
    return this.loaded&&this.windows.every(w=>t<w.start||t>=w.end||this.planets[w.id].detailed)
  }
  async prepare(t:number,ahead:number){
    const arrivals=this.windows.filter(w=>t+ahead>=w.start&&t<w.end)
    await Promise.all([this.overview,...arrivals.map(w=>this.planets[w.id].prepare(this.stage.cinema))])
  }
  prune(t:number){
    for(const w of this.windows)if(t<w.start-32||t>w.end+10)this.planets[w.id].release(this.stage.cinema)
  }
  draw(sec:number){
    const t=stellarKeyTime(sec)
    const {stage}=this
    const {craft,sky,journey,aspect:ar,cinema}=stage
    const {root:ship}=craft,height=cinema.resolution.y
    const {dust}=journey
    this.root.visible=true
    if(this.aspect!==ar){
      this.axes=barnardAxes(ar)
      this.aspect=ar
    }
    const f=stellarTransit(sec),distance=barnardDistance(sec,f)
    const nominal=Math.min(528,499+t-barnardKeys.outbound)
    const base=dolly(nominal,ar)
    const next=barnardFraming(sec,ar)
    // Continue the same deployed spacecraft, attitude, motion and pitch
    // of the starfield from the previous frame, including after a seek.
    const handover=smooth(barnardKeys.transfer,1134,t)
    const x=mix(base.x,next.x,handover),y=mix(base.y,next.y,handover)
    const pitch=mix(base.rx,next.rx,handover),bank=mix(base.rz,next.rz,handover)
    const yaw=mix(base.ry+6*TAU,next.ry,handover)
    const z=fit(x,y,mix(base.z,next.z,handover),ar,pitch,yaw,bank)
    ship.position.copy(screen(x,y,z,ar))
    ship.rotation.set(pitch,yaw,bank,'ZXY')
    const cruise=deepHold(t)
    const power=(f?.surge??0)*(f?.leg.from==='centauri'?.98:.824)+.94*pulse(1452,1459,1469,1475,t)
    const impulse=mix(thrust(nominal),power,handover)
    craft.deploy(1)
    craft.thrust(impulse,t,cruise*2*z*halfH*Math.max(.01,6.5/height))
    if(nominal<528)journey.frontier?.drift(nominal)
    const view=barnardSky(sec,ar,this.axes.axis)
    const slew=smooth(barnardKeys.transfer,1142,t)
    for(let i=0;i<4;i++)view[i]=mix(base.sky[i]+(i===0?TAU:0),view[i],slew)
    sky.aim(ar,height,t,view[0],view[1],view[2])
    sky.u.baseline.value.copy(this.axes.start).addScaledVector(this.axes.axis,distance)
    sky.u.skyLight.value=view[3]
    sky.u.colorDrift.value=mix(.52,.735+.193*Math.sin((t-1151)*.037),slew)
    const {list,system}=barnardViews(sec,ar,f,this.axes,view)
    dust.update(nominal,impulse,height,t+distance*10.5,(f?.surge??0)*.823)
    dust.u.level.value*=1-.843*cruise
    if(f){
      const aim=list.find(v=>v.id===f.leg.to)
      const pull=f.leg.from==='centauri'?pulse(1139,1147,1185,1198,t):pulse(.63,.742,.85,.99,f.u)
      if(aim) dust.u.focus.value.set(aim.x*ar,aim.y).multiplyScalar(2*halfH*pull)
    }
    this.star.hide()
    this.paths.group.visible=false
    if(system)this.paths.draw(system,t-barnardKeys.quartet)
    for(const body of Object.values(this.planets))body.hide()
    for(const v of list){
      if(v.id==='barnard')this.star.show(v,t,ar,height)
      else{
        const near=this.windows.some(w=>w.id===v.id&&sec>=w.start&&sec<w.end)
        this.planets[v.id].show(v,t,ar,height,near)
      }
    }
    const red=list.find(v=>v.id==='barnard')
    const main=journey.lightAt(nominal)
    const systemLight=pulse(1193,1201,1453,1464,t)
    const key=V(-.763,.315,.54).normalize()
    const closest=list.filter(v=>v.id!=='barnard').sort((a,b)=>b.d-a.d)[0]
    if(closest)key.lerp(closest.light,.81*smooth(.024,.249,closest.d)).normalize()
    let glow=0
    if(red){
      const {x:fx,y:fy,d,flux}=red
      const visibility=flux*smooth(.733,.48,Math.max(Math.abs(fx),Math.abs(fy)))
      const aperture=stellarGlare(d)*visibility
      cinema.flares[1].set(fx,fy,.87*aperture)
      cinema.glowColors[1].set(1,.272,.088)
      glow=smooth(.003,.487,d)*visibility
      const sun=V((fx-x)*ar*2.8,(fy-y)*2.9,-.51).normalize()
      key.lerp(sun,.896*glow).normalize()
    }
    main.lerp(key,slew).normalize()
    stage.lights(main,ship.position,7.3)
    stage.sun.intensity=3.16+.933*glow
    stage.sun.color.setHex(0xffebd5).lerp(new T.Color(0xff9865),.594*systemLight+.341*glow)
    stage.kicker.intensity=1.227+.772*glow
    stage.bounce.intensity=.394+.065*glow
    cinema.scene.environmentIntensity=.31+.085*glow
    cinema.exposure=1.057-.203*glow
  }
}
