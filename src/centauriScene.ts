import {stellarKeyTime} from './stellarClock.ts'
import * as T from 'three'
import {barnardKeys} from './barnard'
import {fit,dolly,thrust} from './choreography'
import {binaryLY,starIds,stellarTransit,centauriKeys,stops,worldIds,type Target} from './centauri'
import {binaryProgress,centauriAxis,crossingAxis,crossingDistance,stellarFraming,stellarGlare,heatPulse,stellarSky,targetViews,type View} from './centauriView'
import {Star} from './starlight'
import {Exoplanet} from './exoplanet'
import {halfH,mix,pulse,screen,smooth,TAU,track,V} from './math'
import type {Stage} from './stage'
import type {trinity} from './trinity'

const warmth={
  rigil:0xffedd5,toliman:0xffba70,proxima:0xff7452,
  proximaB:0x94b3d9,proximaD:0xf49756
}
const aperture={rigil:[1,.768,.496],toliman:[1,.521,.137],proxima:[1,.213,.096]}
const radiance={rigil:1,toliman:.72,proxima:.32}
const irradiance=(d:number,flux:number)=>smooth(.002,.475,d)+.004*flux
const keyBlend=(amount:number)=>smooth(.019,.4,amount)

// Thin 3D ellipses are projected by the same camera and depth-tested
// against the stars. They only appear in the scale-compressed view.
class BinaryTracks{
  readonly group=new T.Group()
  readonly curves=(['rigil','toliman'] as const).map(id=>{
    const geo=new T.BufferGeometry()
    const attr=new T.BufferAttribute(new Float32Array(256*3),3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',attr)
    const line=new T.LineLoop(geo,new T.LineBasicMaterial({
      color:id==='rigil'?0xffeba2:0xffb973,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending
    }))
    line.name=id+' barycentric orbit'
    line.frustumCulled=false
    line.renderOrder=-60
    this.group.add(line)
    return {id,line,attr}
  })
  draw(system:ReturnType<typeof trinity>){
    this.group.visible=system.lines>0
    if(!this.group.visible)return
    for(const {id,line,attr} of this.curves){
      for(let i=0;i<attr.count;i++){
        const p=system.at(id,i*TAU/attr.count)
        attr.setXYZ(i,p.x,p.y,p.z)
      }
      attr.needsUpdate=true
      line.material.opacity=system.lines*.109
    }
  }
}

export const deepSpaceStart=stops.deepSpace
export class CentauriScene{
  readonly root=new T.Group()
  readonly bodies={} as Record<Target,Star|Exoplanet>
  readonly paths=new BinaryTracks()
  readonly ready:Promise<void>
  private axis=V()
  private pair=V()
  private arrivalBlend=0
  private aspect=0
  loaded=false
  constructor(private readonly stage:Stage){
    this.root.name='Alpha Centauri'
    this.root.visible=false
    this.root.add(this.paths.group)
    stage.cinema.scene.add(this.root)
    const stars=starIds.map(id=>this.bodies[id]=new Star(id))
    const planets=worldIds.map(id=>this.bodies[id]=new Exoplanet(id))
    for(const body of [...stars,...planets])this.root.add(body.group,body.beacon.mesh)
    this.ready=Promise.all(planets.map(p=>p.ready)).then(()=>{
      stage.cinema.preflight(this.root,[...stars.map(s=>s.noise),...planets.flatMap(p=>p.maps)])
      this.loaded=true
    })
  }
  draw(sec:number){
    const t=stellarKeyTime(sec)
    const stage=this.stage
    const {craft,aspect:ar,sky,cinema,journey}=stage
    const {root:ship}=craft
    const height=cinema.resolution.y
    this.root.visible=true
    const incoming=smooth(centauriKeys.deepSpace,806,t),outgoing=smooth(1100,1106,t)
    const mixRig=incoming*(1-outgoing)
    // Match the original camera on either side, including its end-of-leg
    // bank and thrust. No cuts or screen fades between the two systems.
    const ending=t>=centauriKeys.triad
    const nominal=ending?Math.max(494,499+t-barnardKeys.outbound):Math.min(528,512+t-centauriKeys.deepSpace)
    const base=dolly(nominal,ar)
    const next=stellarFraming(sec,ar)
    const x=mix(base.x,next.x,mixRig),y=mix(base.y,next.y,mixRig)
    const yaw=mix(base.ry+(ending?6:11)*TAU,next.ry,mixRig)
    const tilt=mix(base.rx,next.rx,mixRig),bank=mix(base.rz,next.rz,mixRig)
    const z=fit(x,y,mix(base.z,next.z,mixRig),ar,tilt,yaw,bank)
    ship.position.copy(screen(x,y,z,ar))
    ship.rotation.set(tilt,yaw,bank,'ZXY')
    const f=stellarTransit(sec)
    const surge=f?.surge??0
    const impulse=mix(thrust(nominal),surge*(f?.leg.from==='sol'?.98:.88),mixRig)
    const coast=pulse(814,821,830,837,t)
    craft.deploy(1)
    // Resolve the engine glow even when the bus is only a few pixels
    // across. The jet and the probe still recede in perspective.
    const blur=coast*z*2*halfH*Math.max(.0105,6.4/height)
    craft.thrust(impulse,t,blur)
    const distance=crossingDistance(sec,f)
    if(this.aspect!==ar){
      this.aspect=ar
      this.axis.copy(crossingAxis(ar))
      this.pair.copy(centauriAxis(ar)).multiplyScalar(binaryLY)
      const arrival=targetViews(stops.proxima,ar).list.find(v=>v.id==='proxima')!
      this.arrivalBlend=keyBlend(irradiance(arrival.d,arrival.flux))
    }
    sky.u.baseline.value.copy(this.axis).multiplyScalar(distance).lerp(this.pair,binaryProgress(sec,f))
    const crossing=f?.leg.from==='sol'
    // A fast foreground crossing, a long quiet interval in the open
    // field and a final wave of nearby motes as the lens catches up.
    const travel=crossing?distance*12:0
    const dust=journey.dust
    dust.update(nominal,impulse,height,t+travel,surge*.89)
    dust.u.level.value*=1-.85*coast
    const [a,b,c,l]=track(t,stellarSky)
    sky.aim(ar,height,t,mix(base.sky[0]+(ending?TAU:0),a,mixRig),mix(base.sky[1],b,mixRig),mix(base.sky[2],c,mixRig))
    sky.u.skyLight.value=mix(base.sky[3],l,mixRig)
    sky.u.colorDrift.value=mix(.52,.69+.22*Math.sin((t-816)*.034),mixRig)
    const original=journey.lightAt(nominal)
    const ambient=V(-.763,.315,.54).normalize()
    const color=new T.Color(0xffebd5)
    const {list,system}=targetViews(sec,ar,f)
    if(crossing){
      const aim=list.find(v=>v.id==='proxima')
      if(aim){
        const pull=pulse(800,810,838,849,t)
        dust.u.focus.value.set(aim.x*ar,aim.y).multiplyScalar(2*halfH*pull)
      }
    }
    this.paths.group.visible=false
    if(system)this.paths.draw(system)
    for(const body of Object.values(this.bodies))body.hide()
    // Illuminate the bus from the same bearings as the stellar discs.
    // Inside the Proxima system reflected red light remains dominant.
    let amount=0,totalLight=0
    const key=V(),tint=new T.Color(0,0,0)
    const directionOf=(view:View)=>V((view.x-x)*ar*2.8,(view.y-y)*2.9,-.51).normalize()
    for(const view of list){
      this.bodies[view.id].show(view,t,ar,height)
      const {id,x:fx,y:fy,d,flux}=view
      if(id==='proximaB'||id==='proximaD')continue
      // On narrow screens the distant AB glint re-enters the projection
      // just outside the gate as the Proxima flyby begins. Fade its fill
      // in with its screen position so the shadow cannot jump at the join.
      const fill=id==='rigil'?flux*smooth(.74,.5,Math.abs(fx)):flux
      const strength=irradiance(d,fill)
      // Share the aperture by apparent area instead of switching the
      // entire lens from one star to another as the binary opens up.
      const light=starIds.indexOf(id)+1
      const weight=d*d*radiance[id]*flux
      totalLight+=weight
      cinema.flares[light].set(fx,fy,weight*stellarGlare(d)*smooth(0,.5,flux))
      cinema.glowColors[light].fromArray(aperture[id])
      const direction=directionOf(view)
      key.addScaledVector(direction,strength)
      const colour=new T.Color(warmth[view.id])
      tint.r+=colour.r*strength;tint.g+=colour.g*strength;tint.b+=colour.b*strength
      amount+=strength
    }
    const passage=pulse(849,860,958,966,t),flash=heatPulse(t)
    const blend=keyBlend(amount)
    if(amount>0)color.lerp(tint.multiplyScalar(1/amount),.89*blend)
    color.lerp(new T.Color(0xffad82),passage*(1-blend)*.77)
    color.lerp(new T.Color(0xb9dbff),flash*.65)
    // The sky fill and Proxima shine from almost opposite directions.
    // Rotate the shadow across the arrays over the last 3.5 seconds,
    // ending at the same incidence as the flyby on this screen.
    key.normalize()
    if(crossing){
      const u=smooth(stops.proxima-3.5,stops.proxima,sec)
      if(u>0){
        const arrival=ambient.clone().lerp(key,.872*this.arrivalBlend).normalize()
        const turn=new T.Quaternion().setFromUnitVectors(ambient,arrival)
        ambient.applyQuaternion(new T.Quaternion().slerp(turn,u))
      }
    }else ambient.lerp(key,.872*blend).normalize()
    // Use the existing shadow key, rim light and hemispherical fill as
    // three distinct bearings. A, B and C now sweep different reflections
    // over the dish and foil as Astra banks past the binary.
    const wide=pulse(centauriKeys.triad+2,centauriKeys.triad+11,1097,1104,t)
    const A=wide&&list.find(v=>v.id==='rigil')
    const B=wide&&list.find(v=>v.id==='toliman')
    const C=wide&&list.find(v=>v.id==='proxima')
    if(A){
      ambient.lerp(directionOf(A),wide).normalize()
      color.lerp(new T.Color(warmth.rigil),wide)
    }
    const main=original.lerp(ambient,mixRig).normalize()
    if(nominal>500&&nominal<528)journey.frontier?.drift(nominal)
    stage.lights(main,ship.position,7.3)
    stage.sun.intensity=3.16+1.25*blend+flash*4.881
    stage.sun.color.copy(color)
    stage.kicker.intensity=1.227+blend*.985
    stage.bounce.intensity=.394+.071*blend
    if(B){
      const rim=directionOf(B).multiplyScalar(7).add(ship.position)
      stage.kicker.position.lerp(rim,wide)
      stage.kicker.color.lerp(new T.Color(warmth.toliman),wide)
    }
    if(C){
      const red=wide*system!.third
      stage.bounce.position.lerp(directionOf(C),red).normalize()
      stage.bounce.color.lerp(new T.Color(warmth.proxima),.78*red)
      stage.bounce.intensity+=.24*red
    }
    cinema.scene.environmentIntensity=.31+.084*blend
    cinema.exposure=1.057-.247*blend+.085*flash
    if(totalLight>0)for(let i=1;i<cinema.flares.length;i++)cinema.flares[i].z/=totalLight
    if(flash>0){
      // Proxima's short blue-white eruption is separate from the lens
      // response to the underlying star.
      const region=(this.bodies.proxima as Star).activeRegion
      const k=-1/(2*halfH*region.z)
      cinema.flare.set(region.x*k/ar,region.y*k,flash*.86)
      cinema.glowColor.fromArray(aperture.proxima).lerp(V(.58,.76,1),flash)
    }
  }
}
