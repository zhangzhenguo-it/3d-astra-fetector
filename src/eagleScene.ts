import * as T from 'three'
import {crabLegLY,eagleLegLY} from './astrometry'
import {fit} from './choreography'
import {project} from './cassiopeiaView'
import {crabKeys} from './crab'
import {crabWide} from './crabView'
import {crossingField} from './cygnusGas'
import {bowRange,cluster,eagleKeys,eagleStops,engine,jetAxis,modelAU,modelLY,newborn,pillars,proto} from './eagle'
import {loadEagle} from './eagleData'
import {eaglePopulation} from './eaglePopulation'
import {EagleLayers,screenLayer} from './eagleLayers'
import {eagleGlobules,eagleStreams,eagleWinds,magnetosphere} from './eagleStreams'
import {eagleAxes,eagleFraming,eagleViews,eagleWide,type EagleAxes,type EagleView} from './eagleView'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import {stellarField} from './nebula'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import common from './shaders/eagle.glsl?raw'
import diffraction from './shaders/diffraction.glsl?raw'
import points from './shaders/eagleStars.vert.glsl?raw'
import spots from './shaders/eagleStars.frag.glsl?raw'
import flow from './shaders/photoFlow.vert.glsl?raw'
import ion from './shaders/photoFlow.frag.glsl?raw'
import granulation from './shaders/granulation.glsl?raw'
import nursery from './shaders/nursery.frag.glsl?raw'

const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const warm=new T.Color(0xff9b55),blue=new T.Color(0x91cbff)
const normal=V(.32,.92,.22).normalize()
const disk=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(
  new T.Quaternion().setFromUnitVectors(V(0,1,0),normal)))
export class EagleScene {
  readonly root=new T.Group()
  private axes!:EagleAxes
  private aspect=0
  private rotation=new T.Matrix4()
  readonly u={
    sensor:{value:new T.Matrix3()},field:{value:new T.Vector2()},eye:{value:V()},age:{value:0},
    cluster:{value:cluster},proto:{value:proto},newborn:{value:newborn},axis:{value:jetAxis},engine:{value:engine},
    modelLY:{value:modelLY},modelAU:{value:modelAU},focal:{value:1},range:{value:0},infrared:{value:0},
    resolution:{value:new T.Vector2()},inside:{value:0},fade:{value:1},stellar:{value:1},exposureM16:{value:1},
    stir:{value:null as T.Data3DTexture|null},cloud:{value:null as T.Data3DTexture|T.DataArrayTexture|null},
    bank:{value:null as T.Data3DTexture|null},
    filaments:{value:null as T.Data3DTexture|null},factory:{value:0},
    medium:{value:null as T.DataTexture|null},ridges:{value:null as T.DataTexture|null},
    diskEye:{value:V()},diskTravel:{value:0},disk:{value:disk},tubes:{value:magnetosphere},forming:{value:0},reservoir:{value:0},
    outflow:{value:0},knot:{value:0},bowRange:{value:bowRange}
  }
  readonly layers:EagleLayers
  readonly disk=screenLayer('M16 • accretion and protostar',this.u,common+granulation+nursery,-960)
  winds!:ReturnType<typeof eagleWinds>
  population!:Awaited<ReturnType<typeof eaglePopulation>>
  readonly streams=eagleStreams(this.u)
  readonly eggs=eagleGlobules(this.u)
  readonly past=stellarField()
  readonly field=stellarField()
  readonly far=new Beacon([1.06,.61,.83])
  readonly red=new Beacon([2.42,.159,.025])
  readonly emerging=new Beacon([1.91,1.34,.823])
  readonly stars=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    ...add,uniforms:this.u,vertexShader:common+points,fragmentShader:common+diffraction+spots
  }))
  readonly plumes=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    ...add,uniforms:this.u,side:T.DoubleSide,vertexShader:common+flow,fragmentShader:common+ion
  }))
  loaded=false
  readonly ready:Promise<void>
  constructor(private stage:Stage,preload:boolean){
    this.root.name='M16 • Eagle Nebula'
    const {cinema}=stage
    this.layers=new EagleLayers(cinema.renderer,this.u,this.u.focal,()=>cinema.quality)
    this.stars.frustumCulled=this.plumes.frustumCulled=false
    this.stars.name='NGC 6611 • stellar field'
    this.stars.renderOrder=-1060
    this.plumes.name='Photoevaporative flow'
    this.plumes.material.forceSinglePass=true
    this.plumes.renderOrder=-1030
    this.root.add(this.past,this.field,this.layers.gas,this.stars,this.layers.pillars,this.plumes,this.disk,
      this.eggs.mesh,this.far.mesh,this.red.mesh,this.emerging.mesh,...Object.values(this.streams))
    this.root.visible=false
    cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    if(preload)await new Promise(requestAnimationFrame)
    const {shape,bank,noise,nebula,relief,points,plumes}=await loadEagle(this.layers.pairedSlices,preload)
    const {cinema}=this.stage
    this.u.cloud.value=shape
    this.u.bank.value=bank
    this.u.stir.value=noise
    this.u.medium.value=nebula
    this.u.ridges.value=relief
    this.population=await eaglePopulation(shape.image.data as Uint8Array,this.u,preload)
    this.winds=eagleWinds(points,this.u)
    this.root.add(this.winds.mesh,this.population.disks,this.population.jets,this.population.feeding)
    this.stars.geometry=points
    this.plumes.geometry=plumes
    for(const map of [shape,bank,noise,nebula,relief,this.population.volume])cinema.queueTexture(this.root,map)
    const batches:(()=>void)[]=[]
    this.orient(cinema.camera.aspect,preload?batches:undefined)
    for(const populate of batches){
      await new Promise(requestAnimationFrame)
      populate()
    }
    await cinema.primeShaders(this.layers.far,this.layers.close,this.root)
    this.loaded=true
  }
  private orient(ar:number,batches?:(()=>void)[]){
    this.aspect=ar
    this.axes=eagleAxes(ar)
    for(const m of [this.past,this.field])m.geometry.dispose()
    this.past.geometry=crossingField(this.axes.previous.heading,crabLegLY,1054,batches)
    this.field.geometry=crossingField(this.axes.heading,eagleLegLY,6611,batches)
  }
  private sky(sec:number,v:EagleView,h:number){
    const {sky,journey}=this.stage,{t,zoom,hand}=v
    const old=t+eagleKeys.eagle-crabKeys.crab
    sky.aim(this.aspect,h,t+eagleKeys.eagle,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.37+.19*Math.sin(old*.033),.46+.16*Math.sin(t*.027),hand)
    const swap=smooth(-284,-224,t)
    for(const m of [this.past,this.field]){
      const first=m===this.past,u=m.material.uniforms
      u.attitude.value.copy(sky.u.attitude.value)
      u.height.value=h
      u.zoom.value=zoom
      u.cruise.value.copy(v.sky).sub(first?this.axes.previous.previous.target:this.axes.previous.target)
      u.pulseTime.value=first?old:t
      u.starPower.value=(first?1-swap:swap)*Math.min(1,v.skyLight)
      m.visible=u.starPower.value>.001
    }
    if(sec<eagleStops.eagleFlight+16)journey.crab!.depart(sec,v.sky,v.q,zoom)
  }
  private clouds(v:EagleView){
    const {cinema}=this.stage,{u,layers}=this
    const {t,zoom,observer,camera,ir,inside}=v
    const range=observer.distanceTo(pillars),ly=range*modelLY
    u.age.value=t
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(camera))
    u.eye.value.copy(observer)
    u.diskEye.value.copy(v.diskEye)
    u.diskTravel.value=v.diskTravel
    u.knot.value=v.knot
    u.range.value=range
    layers.focusRange=v.r
    u.infrared.value=ir
    u.inside.value=inside
    u.factory.value=pulse(328,334,352,358,t)
    this.population.update(observer,u.factory.value)
    u.forming.value=pulse(225,238,352,360,t)
    this.disk.visible=u.forming.value>.0001
    const au=v.diskEye.length()
    this.streams.feeding.visible=this.disk.visible&&au>1
    this.streams.funnels.visible=this.disk.visible&&au<192
    this.streams.arches.visible=this.disk.visible&&au<1.15
    u.outflow.value=pulse(56,82,189,205,t)*.31+pulse(358,390,477,506,t)
    this.streams.jets.visible=this.streams.shocks.visible=u.outflow.value>.0001
    this.streams.tails.visible=this.streams.shocks.visible
    u.reservoir.value=pulse(219,238,270,294,t)+pulse(307,322,352,361,t)
    u.field.value.set(this.aspect,1).multiplyScalar(halfH/zoom)
    u.resolution.value.copy(cinema.resolution)
    u.focal.value=zoom*cinema.resolution.y/(2*halfH)
    const size=70*u.focal.value/Math.max(1,ly)
    u.exposureM16.value=smooth(10,73,size)*smooth(-141,-72,t)
    u.stellar.value=u.exposureM16.value*(1-inside)*(.67+.36*ir)
    u.fade.value=smooth(77,263,size)*(1-inside)
    this.eggs.update(observer,u.fade.value)
    layers.gas.visible=u.exposureM16.value>.0001
    layers.pillars.visible=u.fade.value>.0001
    this.plumes.visible=layers.pillars.visible&&range<1200
    this.stars.visible=u.stellar.value>.0001
    this.winds.mesh.visible=this.stars.visible&&(t> -40&&t<72||t>360&&t<402)
    if(layers.gas.visible||layers.pillars.visible)cinema.backdrop=layers.render
  }
  private lights(v:EagleView,h:number){
    const {t,center,core,young}=v,{cinema}=this.stage
    this.far.mesh.visible=this.red.mesh.visible=this.emerging.mesh.visible=false
    const onScreen=(p:typeof center)=>p.visible&&Math.max(Math.abs(p.x),Math.abs(p.y))<.68
    if(onScreen(center)){
      const aperture=35*v.zoom/(halfH*this.u.range.value*modelLY)
      const flux=smooth(-268,-246,t)*smooth(.104,.016,aperture)
      this.far.show({...center,d:aperture*.32,depth:15200,flux},this.aspect,h)
      cinema.flares[2].set(center.x,center.y,.038*flux)
      cinema.glowColors[2].set(1.18,.54,.65)
    }
    if(t>19&&t<62){
      const source=this.winds.key.clone().sub(v.observer).applyQuaternion(v.camera.clone().invert())
      const spot=project(source,this.aspect,v.zoom)
      const edge=smooth(.53,.39,Math.max(Math.abs(spot.x),Math.abs(spot.y)))
      const flux=spot.visible?pulse(19,39,46,62,t)*edge:0
      cinema.flares[2].set(spot.x,spot.y,flux*.094)
      cinema.glowColors[2].set(.34,.715,1.42)
    }
    if(onScreen(core)){
      const flux=pulse(205,223,230,240,t)+pulse(354,360,363,368,t)+pulse(470,485,491,504,t)*.62
      const d=.027/Math.max(1,v.diskEye.length())
      this.red.show({...core,d,depth:8400,flux:flux*1.22},this.aspect,h)
      cinema.flares[1].set(core.x,core.y,flux*.188)
      cinema.glowColors[1].set(1.84,.152,.032)
      if(this.disk.visible){
        const dust=smooth(.035,.237,Math.abs(v.diskEye.clone().normalize().dot(normal)))
        const scale=1-.82*this.u.factory.value
        cinema.flares[1].z+=scale*this.u.forming.value*(.034+.195*dust)*smooth(.062,.51,v.diskEye.length())
        cinema.glowColors[1].lerp(V(1.75,.762,.28),this.u.forming.value)
      }
    }
    if(onScreen(young)){
      const flux=.58*pulse(60,74,105,123,t)+2.06*pulse(366,378,389,399,t)+.9*pulse(469,481,498,506,t)
      this.emerging.show({...young,d:.001,depth:8930,flux},this.aspect,h)
      cinema.flares[3].set(young.x,young.y,.096*flux)
      cinema.glowColors[3].set(1.53,1.06,.692)
    }
  }
  // Keep the original cloud volumes in the sky during the turn to
  // Sagittarius. Use the departing camera, including its new baseline.
  depart(sec:number,sky:T.Vector3,q:T.Quaternion,zoom:number){
    const ar=this.stage.aspect
    if(ar!==this.aspect)this.orient(ar)
    const v=eagleViews(sec,ar,this.axes,viewport.height)
    const inverse=this.axes.frame.clone().invert()
    v.observer.copy(sky).sub(this.axes.target).applyQuaternion(inverse).divideScalar(modelLY).add(pillars)
    v.camera.copy(inverse).multiply(q)
    v.zoom=zoom
    v.r=v.observer.distanceTo(pillars)
    this.root.visible=true
    this.past.visible=this.field.visible=false
    this.far.mesh.visible=this.red.mesh.visible=this.emerging.mesh.visible=false
    this.clouds(v)
  }
  draw(sec:number){
    const {stage}=this,{cinema,craft,journey,aspect:ar}=stage
    if(ar!==this.aspect)this.orient(ar)
    const h=cinema.resolution.y,v=eagleViews(sec,ar,this.axes,viewport.height)
    const {hand,sky,t,camera,observer,inside}=v,clock=t+eagleKeys.eagle
    this.root.visible=true
    this.sky(sec,v,h)
    this.clouds(v)
    this.lights(v,h)
    const {x,y,z,rx,ry,rz}=eagleFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz),ship=craft.root
    const wide=mix(crabWide(sec),eagleWide(sec),hand)
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const drive=.953*smooth(-7,-38,t)+.49*pulse(17,34,51,66,t)+.24*pulse(123,147,159,176,t)+
      .33*pulse(313,327,329,339,t)+.29*pulse(347,357,367,378,t)+
      .48*pulse(411,421,438,446,t)+.95*smooth(474,514,t)
    craft.deploy(1)
    craft.thrust(drive,clock,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    dust.update(528,drive,h,clock+this.axes.dustOffset(clock,sky),drive*.792)
    dust.u.level.value*=1-.76*wide
    if(v.center.visible&&t<0)dust.u.focus.value.set(v.center.x*ar,v.center.y).multiplyScalar(2*halfH*pulse(-263,-238,-24,-9,t))
    const warmLight=inside+.64*pulse(361,375,390,404,t)+.41*pulse(411,426,451,466,t)
    const inverse=camera.clone().invert()
    const light=cluster.clone().sub(observer).normalize().applyQuaternion(inverse)
    light.lerp(v.aim.clone().sub(observer).normalize().applyQuaternion(inverse),warmLight)
    if(hand<1){
      const old=this.axes.previous.target.clone().sub(sky).normalize().applyQuaternion(v.q.clone().invert())
      light.lerp(old,1-hand)
    }
    const rim=V(.25,.85,.319)
    stage.lights(light.addScaledVector(rim,mix(.54,.43,hand)).normalize(),ship.position,7.3)
    const {sun,bounce,kicker}=stage
    const hot=pulse(273,290,314,325,t)
    sun.color.setHex(0x9fc7ff).lerp(blue,hand).lerp(warm,warmLight)
    sun.intensity=2.892+.79*v.ir+2.76*hot
    kicker.color.setHex(0x9c93ff).lerp(warm,hand*(1-warmLight)).lerp(blue,warmLight)
    kicker.intensity=1.447+.94*inside+.62*hot
    bounce.intensity=.332-.13*inside
    bounce.color.setHex(0xbfd8ff).lerp(warm,warmLight)
    cinema.scene.environmentIntensity=.293-.152*inside
    cinema.exposure=1.011-.113*hot-.062*inside
  }
}
