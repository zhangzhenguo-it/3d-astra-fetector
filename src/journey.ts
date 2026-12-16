import {stellarKeyTime} from './stellarClock.ts'
import { viewport } from './viewport'
import * as T from 'three'
import { SiriusScene } from './siriusScene'
import { BetelgeuseScene } from './betelgeuseScene'
import { redStops } from './betelgeuse'
import { ArcturusScene } from './arcturusScene'
import { CrabScene } from './crabScene'
import { crabStops } from './crab'
import { GalacticScene } from './galacticScene'
import { centreStops } from './galactic'
import { ArchesScene } from './archesScene'
import { archesStops } from './arches'
import { WRScene } from './wr104Scene'
import { wrStops } from './wr104'
import { EagleScene } from './eagleScene'
import { eagleStops } from './eagle'
import { CassiopeiaScene } from './cassiopeiaScene'
import { casStops } from './cassiopeia'
import { CygnusScene } from './cygnusScene'
import { cygnusStops } from './cygnus'
import { siriusStops } from './sirius'
import { BarnardScene } from './barnardScene'
import { barnardStops } from './barnard'
import { CentauriScene,deepSpaceStart } from './centauriScene'
import { World } from './worlds'
import { Debris,Parallax } from './debris'
import { Eruption } from './plumes'
import { Frontier } from './frontier'
import { Voyager,encounterIn,encounterOut } from './voyager'
import { Solar } from './solar'
import { glowTexture } from './pyro'
import { dolly, thrust } from './choreography'
import { positions,lightDir } from './orbits'
import { sourceTime,transitAt } from './voyage'
import { viewFromShip,passage,transferImpulse } from './cruise'
import { stormPass,probePass,ioPass } from './jovianPass'
import type { Body } from './epoch'
import { screen, halfH, smooth, mix, pulse, track, V, type Track } from './math'
import type { Stage } from './stage'

const illumination:Track=[
  [49,-102,22],[56,-29,29],[62,78,15],[68,159,1],[73,245,16],[78,341,24],[84,416,19],[91,482,24],
  [98,516,14],[105,536,4],[113,595,0],[121,562,3],[127,654,22],[133,686,19],[143,776,28],[151,811,14],
  [161,681,17],[174,613,14],[183,664,21],[195,694,27],[207,643,14],[217,657,28],[225,637,15],
  [236,689,18],[248,633,18],[262,686,14],[269,658,12],[277,697,21],[287,610,18],[294,565,24],[303,447,19],
  [314,480,19],[323,420,17],[338,409,18],[347,463,5],[356,643,17],[366,681,21],[374,659,14],
  [383,688,16],[391,636,22],[404,672,8],[414,658,14],[422,694,10],[430,633,15],
  [440,744,24],[452,772,16],[465,809,-7],[476,766,27],[486,610,14],[495,544,18],[502,673,31],[515,728,10],[524,737,11]
]

const solarCameraTime=(sec:number)=>sourceTime(stellarKeyTime(sec))
const windows=Object.entries(positions).map(([name,keys])=>({name,start:keys[0][0],end:keys.at(-1)![0]}))

export class Journey {
  readonly cache=new Map<string,World>()
  solar?:Solar
  centauri?:CentauriScene
  barnard?:BarnardScene
  sirius?:SiriusScene
  arcturus?:ArcturusScene
  betelgeuse?:BetelgeuseScene
  cygnus?:CygnusScene
  cassiopeia?:CassiopeiaScene
  crab?:CrabScene
  eagle?:EagleScene
  wr?:WRScene
  arches?:ArchesScene
  galactic?:GalacticScene
  frontier?:Frontier
  voyager?:Voyager
  eruption:Eruption
  debris?:Debris
  dust:Parallax
  readonly glint=new T.Sprite(new T.SpriteMaterial({
    map:glowTexture(),blending:T.AdditiveBlending,transparent:true,depthWrite:false
  }))
  constructor(readonly stage:Stage){
    this.cache.set('earth',stage.earth)
    this.glint.visible=false
    stage.cinema.scene.add(this.glint)
    this.dust=new Parallax(stage.cinema.scene)
    this.eruption=new Eruption(stage.cinema.scene)
  }
  active(time:number,extra=0){
    return windows.filter(w=>w.start<=time+extra&&w.end>=time)
  }
  inBelt(t:number,ahead=0){
    return (t+ahead>=171&&t<230)||(t+ahead>=299&&t<311)||(t+ahead>=426&&t<461)
  }
  ready(sec:number){
    if(sec>=archesStops.toGalactic)return !!this.galactic?.loaded&&(sec>=centreStops.centreFlight||!!this.arches?.loaded)
    if(sec>=wrStops.toArches)return !!this.arches?.loaded&&(sec>=archesStops.archesFlight||!!this.wr?.loaded)
    if(sec>=eagleStops.toWR104)return !!this.wr?.loaded&&(sec>=wrStops.wrFlight||!!this.eagle?.loaded)
    if(sec>=eagleStops.eagleFlight)return !!this.eagle?.loaded&&(sec>=eagleStops.eagleFlight+16||!!this.crab?.loaded)
    if(sec>=crabStops.crabFlight)return !!this.crab?.loaded&&(sec>=crabStops.crabFlight+16||!!this.cassiopeia?.loaded)
    if(sec>=casStops.casFlight)return !!this.cassiopeia?.loaded
    if(sec>=cygnusStops.cygnusFlight)return !!this.cygnus?.loaded
    if(sec>=redStops.betelgeuseFlight)return !!this.betelgeuse?.loaded
    if(sec>=siriusStops.arcturusFlight)return !!this.arcturus?.loaded
    if(sec>=siriusStops.siriusFlight)return !!this.sirius
    if(sec>=barnardStops.transfer)return !!this.barnard?.ready(sec)
    if(sec>=deepSpaceStart)return !!this.centauri?.loaded
    const t=solarCameraTime(sec)
    if(sec>=encounterIn&&sec<encounterOut&&!this.voyager?.loaded)return false
    if(this.inBelt(t)&&!this.debris?.u.surface.value)return false
    if(t>=447&&!this.frontier?.ready(t))return false
    return this.active(t).every(w=>w.name==='sun'?this.solar?.loaded:this.cache.get(w.name)?.loaded)
  }
  async prepare(sec:number,lookAhead=0){
    const t=solarCameraTime(sec),extra=lookAhead?solarCameraTime(sec+lookAhead)-t:0
    const promises:Promise<unknown>[]=[]
    for(const w of this.active(t,extra)){
      if(w.name==='sun'){
        const sun=this.solar??=new Solar(this.stage.cinema.scene)
        if(!sun.resident&&t<w.start)promises.push(sun.ready.then(()=>this.stage.cinema.preflight(sun.group,[sun.u.solarMap.value!,sun.u.grain.value])))
        promises.push(sun.ready)
      }else{
        let world=this.cache.get(w.name)
        if(!world){
          world=new World(w.name,this.stage.cinema.scene)
          this.cache.set(w.name,world)
        }
        if(!world.resident&&t<w.start){
          const body=world
          promises.push(body.ready.then(()=>{
            const textures=Object.values(body.u).map(v=>v.value).filter((v): v is T.Texture=>v instanceof T.Texture&&!v.isRenderTargetTexture)
            if(body.weather)this.stage.cinema.preflight(body.weather.field)
            this.stage.cinema.preflight(body.group,textures)
          }))
        }
        promises.push(world.ready)
      }
    }
    if(this.inBelt(t,extra)){
      if(!this.debris){
        const rocks=this.debris=new Debris(this.stage.cinema.scene)
        if(extra>0)promises.push(rocks.ready.then(()=>this.stage.cinema.preflight(rocks.group,[rocks.u.surface.value!])))
      }
      promises.push(this.debris.ready)
    }
    if(t+extra>=447){
      this.frontier??=new Frontier(this.stage)
      promises.push(this.frontier.prepare(t,sec,lookAhead))
    }
    if(sec+lookAhead>=encounterIn&&sec<encounterOut){
      this.voyager??=new Voyager(this.stage)
      promises.push(this.voyager.ready)
    }
    if(sec+lookAhead>=deepSpaceStart&&sec<barnardStops.transfer){
      this.centauri??=new CentauriScene(this.stage)
      promises.push(this.centauri.ready)
    }
    if(sec+lookAhead>=barnardStops.transfer&&sec<siriusStops.siriusFlight){
      this.barnard??=new BarnardScene(this.stage)
      promises.push(this.barnard.prepare(sec,lookAhead))
    }
    if(sec+lookAhead>=siriusStops.siriusFlight&&sec<siriusStops.arcturusFlight)this.sirius??=new SiriusScene(this.stage)
    if(sec+lookAhead>=siriusStops.arcturusFlight&&sec<redStops.betelgeuseFlight){
      this.arcturus??=new ArcturusScene(this.stage,sec<siriusStops.arcturusFlight)
      promises.push(this.arcturus.ready)
    }
    if(sec+lookAhead>=redStops.betelgeuseFlight&&sec<cygnusStops.cygnusFlight){
      this.betelgeuse??=new BetelgeuseScene(this.stage,sec<redStops.betelgeuseFlight)
      promises.push(this.betelgeuse.ready)
    }
    if(sec+lookAhead>=cygnusStops.cygnusFlight&&sec<casStops.casFlight){
      this.cygnus??=new CygnusScene(this.stage,sec<cygnusStops.cygnusFlight)
      promises.push(this.cygnus.ready)
    }
    if(sec+lookAhead>=casStops.casFlight&&sec<crabStops.crabFlight+16){
      this.cassiopeia??=new CassiopeiaScene(this.stage,sec<casStops.casFlight)
      promises.push(this.cassiopeia.ready)
    }
    if(sec+lookAhead>=crabStops.crabFlight&&sec<eagleStops.eagleFlight+16){
      this.crab??=new CrabScene(this.stage,sec<crabStops.crabFlight)
      promises.push(this.crab.ready)
    }
    if(sec+lookAhead>=eagleStops.eagleFlight&&sec<wrStops.wrFlight){
      this.eagle??=new EagleScene(this.stage,sec<eagleStops.eagleFlight)
      promises.push(this.eagle.ready)
    }
    if(sec+lookAhead>=eagleStops.toWR104&&sec<archesStops.archesFlight){
      this.wr??=new WRScene(this.stage,sec<eagleStops.toWR104)
      promises.push(this.wr.ready)
    }
    if(sec+lookAhead>=wrStops.toArches&&sec<centreStops.centreFlight){
      this.arches??=new ArchesScene(this.stage,sec<wrStops.toArches)
      promises.push(this.arches.ready)
    }
    if(sec+lookAhead>=archesStops.toGalactic){
      this.galactic??=new GalacticScene(this.stage,sec<archesStops.toGalactic)
      promises.push(this.galactic.ready)
    }
    await Promise.all(promises)
  }
  prune(sec:number){
    this.barnard?.prune(sec)
    if(sec<redStops.betelgeuseFlight-25||sec>cygnusStops.cygnusFlight+5)this.betelgeuse?.release()
    if(sec<casStops.casFlight-25||sec>crabStops.crabFlight+20)this.cassiopeia?.emission.release()
    if(sec<crabStops.crabFlight-25||sec>eagleStops.eagleFlight+20)this.crab?.layers.release()
    if(sec<eagleStops.eagleFlight-25||sec>wrStops.wrFlight+5)this.eagle?.layers.release()
    if(sec<eagleStops.toWR104-25||sec>archesStops.archesFlight+5)this.wr?.layers.release()
    if(sec<wrStops.toArches-25||sec>centreStops.centreFlight+5)this.arches?.layers.release()
    if(sec<archesStops.toGalactic-25)this.galactic?.layers.release()
    const t=solarCameraTime(sec)
    // Keep meshes and compiled materials across seeks. Deleting programs while
    // the driver is linking them can invalidate an in-flight shader query.
    // Evict only the large, immutable maps and any queued uploads.
    for(const w of windows){
      if(w.name==='earth'||(w.start<t+36&&w.end>t-25))continue
      const body=w.name==='sun'?this.solar:this.cache.get(w.name)
      if(!body?.loaded)continue
      this.stage.cinema.cancelUploads(body.group)
      body.releaseMaps()
    }
  }
  hide(){
    if(this.galactic)this.galactic.root.visible=false
    if(this.arches)this.arches.root.visible=false
    if(this.wr)this.wr.root.visible=false
    if(this.eagle)this.eagle.root.visible=false
    if(this.crab)this.crab.root.visible=false
    if(this.cassiopeia)this.cassiopeia.root.visible=false
    if(this.cygnus)this.cygnus.root.visible=false
    if(this.betelgeuse)this.betelgeuse.root.visible=false
    if(this.arcturus)this.arcturus.root.visible=false
    if(this.sirius)this.sirius.root.visible=false
    if(this.centauri)this.centauri.root.visible=false
    if(this.barnard)this.barnard.root.visible=false
    this.glint.visible=false
    if(this.debris)this.debris.group.visible=false
    this.dust.mesh.visible=false
    this.frontier?.hide()
    this.voyager?.hide()
    this.eruption.group.visible=false
    for(const body of this.cache.values())body.group.visible=false
    if(this.solar)this.solar.group.visible=false
  }
  lightAt(t:number){
    const [az,el]=track(t,illumination)
    return lightDir(az,el)
  }
  draw(sec:number){
    if(sec>=archesStops.toGalactic)return this.galactic!.draw(sec)
    if(sec>=wrStops.toArches)return this.arches!.draw(sec)
    if(sec>=eagleStops.toWR104)return this.wr!.draw(sec)
    if(sec>=eagleStops.eagleFlight)return this.eagle!.draw(sec)
    if(sec>=crabStops.crabFlight)return this.crab!.draw(sec)
    if(sec>=casStops.casFlight)return this.cassiopeia!.draw(sec)
    if(sec>=cygnusStops.cygnusFlight)return this.cygnus!.draw(sec)
    if(sec>=redStops.betelgeuseFlight)return this.betelgeuse!.draw(sec)
    if(sec>=siriusStops.arcturusFlight)return this.arcturus!.draw(sec)
    if(sec>=siriusStops.siriusFlight)return this.sirius!.draw(sec)
    if(sec>=barnardStops.transfer)return this.barnard!.draw(sec)
    if(sec>=deepSpaceStart)return this.centauri!.draw(sec)
    // The opening of the first interstellar crossing still uses the
    // Solar System camera, including the receding Sun and local dust.
    sec=stellarKeyTime(sec)
    const t=sourceTime(sec)
    const trip=transitAt(sec),surge=passage(trip)
    const {stage}=this
    const {sky,cinema,craft,aspect:ar}=stage
    const rig=dolly(t,ar),narrow=smooth(1.15,.49,ar)
    const transit=transferImpulse(trip,thrust(t)),hot=pulse(99,105,118,127,t)
    this.debris?.update(t,sec)
    this.dust.update(t,transit,cinema.resolution.y,sec,surge)
    const deep=smooth(330,495,t)
    const bank=trip?surge*Math.sin((trip.u-.5)*Math.PI*2):0
    sky.aim(ar,cinema.resolution.y,sec,rig.sky[0]+bank*.24,rig.sky[1]+surge*.107,rig.sky[2]-bank*.127)
    sky.u.skyLight.value=rig.sky[3]+.092*surge
    sky.u.colorDrift.value=smooth(190,321,t)*.52
    probePass(t,ar,rig)
    craft.root.position.copy(screen(rig.x,rig.y,rig.z,ar))
    craft.root.rotation.set(rig.rx,rig.ry,rig.rz,'ZXY')
    craft.deploy(1)
    craft.thrust(transit,sec)
    const global=this.lightAt(t)
    for(const w of this.active(t)){
      const base=viewFromShip(t,w.name as Body,trip)
      const moving=w.name==='earth'?smooth(49,54,t):1
      base.diameter*=1-.285*narrow*moving
      const {x,y,diameter:d,spin,tilt,roll,light}=w.name==='jupiter'?stormPass(base,t,ar,viewport.height):
        w.name==='io'?ioPass(base,t,ar):base
      // A destination with a subpixel disc first resolves as a point. Cross
      // fade the lens response into the same line of sight as the mesh.
      const iceMoon=w.name==='enceladus'
      if(trip&&(!trip.leg.host||iceMoon)&&w.name===trip.leg.to&&w.name!=='sun'&&d>.000004&&d<.0056){
        const flux=iceMoon
          ?smooth(.045,.32,trip.u)*smooth(.0056,.0015,d)*.68
          :pulse(.000004,.00026,.0019,.0056,d)
        const depth=15000
        this.glint.visible=true
        this.glint.position.copy(screen(x,y,depth,ar))
        this.glint.scale.setScalar(2*halfH*depth*Math.max(.0085,6/cinema.resolution.y))
        this.glint.material.opacity=flux*(.71+.25*light.z)
        this.glint.material.color.setHex(iceMoon||w.name==='neptune'||w.name==='uranus'?0xc5e6ff:0xffebd2)
      }
      if(d<.00018)continue
      if(w.name==='sun'){
        this.solar?.pose(ar,t,x,y,d,spin,tilt,roll)
        const sun=screen(x,y,1,ar).sub(screen(rig.x,rig.y,1,ar))
        sun.z=-1.12
        global.lerp(sun.normalize(),pulse(92.24,98.74,120,126,t)*.86).normalize()
        cinema.flare.set(x,y,pulse(90.9,94,125,132,t)*(.27+.99*smooth(.003,.19,d)+.2*smooth(.17,.4,d))*smooth(.001,.007,d))
        cinema.glowColor.set(1,.395,.078)
      }else{
        const body=this.cache.get(w.name)
        body?.pose(ar,t,x,y,d,spin,tilt,roll,light)
        body?.weather?.evolve(cinema.renderer,t)
      }
    }
    if(t>234.47&&t<253){
      const giant=this.cache.get('jupiter'),moon=this.cache.get('io')?.group
      if(giant?.group.visible&&moon?.visible){
        const planet=giant.group,R=planet.scale.x
        // Keep angular size, place the moon ahead of the nearest cloud
        // top, and cast from that very same centre along the solar rays.
        const z=.79*(planet.position.length()-R)
        moon.scale.multiplyScalar(z/moon.position.length())
        moon.position.setLength(z)
        giant.u.shadow.value.subVectors(moon.position,planet.position).divideScalar(R)
        giant.u.shadowR.value=moon.scale.x/R*pulse(234.65,235.6,248.5,251.5,t)
      }
    }
    if(t>64&&t<72){
      const s=pulse(64.3,67.7,68.55,71.79,t)
      if(s>.001)stage.sunrise(-.047+.106*smooth(65,71,t),s)
    }
    this.eruption.update(t,this.cache.get(t<300?'io':'enceladus'),cinema.resolution.y)
    this.frontier?.update(t,sec,global)
    const inSpace=smooth(49,53,t)
    stage.lights(global,craft.root.position,mix(8.6,7.3,inSpace))
    stage.sun.intensity=mix(3.12,3.56,inSpace)+hot*2.33-deep*.4
    stage.sun.color.setHex(0xffebd5).lerp(new T.Color(0xff8e3a),hot)
    stage.bounce.intensity=.329+.065*inSpace
    stage.kicker.intensity=.79+.437*inSpace
    cinema.scene.environmentIntensity=.305+.184*inSpace-.179*deep
    cinema.exposure=.88+.138*inSpace-.191*hot+.039*deep
    if(sec>=encounterIn&&sec<encounterOut){
      this.dust.u.level.value*=1-pulse(encounterIn+9,encounterIn+18,encounterOut-5,encounterOut,sec)
      this.voyager?.update(stage,sec,global)
    }
  }
}
