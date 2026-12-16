import * as T from 'three'
import {giantRadius} from './arcturus'
import {giantPullback} from './arcturusView'
import {betelgeuseLegLY,lightYear} from './astrometry'
import {redActivity,redFlux,redKeys,redTint} from './betelgeuse'
import {ejection,turbulence,winds} from './betelgeuseGas'
import {redAxes,redFraming,redViews,redWide,type RedView} from './betelgeuseView'
import {fit} from './choreography'
import {crossingField} from './cygnusGas'
import {compact} from './files'
import {convectionField} from './giantGas'
import {halfH,mix,pulse,screen,smooth,TAU,V} from './math'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import {terrainGeo} from './worlds'
import common from './shaders/betelgeuse.glsl?raw'
import relief from './shaders/betelgeuse.vert.glsl?raw'
import disc from './shaders/betelgeuse.frag.glsl?raw'
import threads from './shaders/redWind.vert.glsl?raw'
import silk from './shaders/redWind.frag.glsl?raw'
import jet from './shaders/redEjection.vert.glsl?raw'
import strands from './shaders/redEjection.frag.glsl?raw'
import gas from './shaders/redEnvelope.frag.glsl?raw'
import plume from './shaders/redPlume.frag.glsl?raw'
import stars from './shaders/crossing.vert.glsl?raw'
import point from './shaders/crossing.frag.glsl?raw'

const vertex='#define SURFACE_VERTEX\n'+common+'\n'
const additive={blending:T.AdditiveBlending,transparent:true,depthWrite:false}
const warm=new T.Color(0xffba79),red=new T.Color(0xff7935),cold=new T.Color(0xc8e9ff)
const flare=new T.Color(0xffdaa1),crimson=V(...redTint),orange=V(1.369,.602,.247)
const ray=/*glsl*/`
  uniform vec2 gate;
  uniform mat3 sensor;
  varying vec3 line;
  void main(){
    line=sensor*vec3(position.xy*gate,-1.);
    gl_Position=vec4(position.xy,0.,1.);
  }`
function column(map:T.Texture,order:number,lightOnly=false){
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{light:{value:map}},transparent:true,depthWrite:false,premultipliedAlpha:true,
    vertexShader:`varying vec2 q;
      void main(){
        q=uv;
        gl_Position=projectionMatrix*vec4(0.,0.,-510.,1.);
        gl_Position.xy=position.xy*gl_Position.w;
      }`,
    blending:lightOnly?T.AdditiveBlending:T.NormalBlending,
    fragmentShader:lightOnly?`varying vec2 q;
      uniform sampler2D light;
      void main(){gl_FragColor=texture2D(light,q);}`:`varying vec2 q;
      uniform sampler2D light;
      void main(){
        // Resolve interleaved optical depths before magnifying the
        // column. Bilinear taps share the samples of adjacent rays.
        vec2 dx=.73/vec2(textureSize(light,0));
        gl_FragColor=.25*(texture2D(light,q+dx)+texture2D(light,q-dx)+
          texture2D(light,q+vec2(dx.x,-dx.y))+texture2D(light,q+vec2(-dx.x,dx.y)));
      }`
  }))
  plane.renderOrder=order
  plane.frustumCulled=false
  return plane
}
const edge=(x:number,y:number)=>smooth(.72,.42,Math.max(Math.abs(x),Math.abs(y)))

export class BetelgeuseScene{
  readonly root=new T.Group()
  readonly ready:Promise<void>
  loaded=false
  private aspect=0
  private axes!:ReturnType<typeof redAxes>
  private rotation=new T.Matrix4()
  readonly u={
    turbulence:{value:null as T.Data3DTexture|null},cells:{value:null as T.Data3DTexture|null},
    eye:{value:V()},sensor:{value:new T.Matrix3()},gate:{value:new T.Vector2()},zoom:{value:1},
    age:{value:0},pulse:{value:0},event:{value:new T.Vector4()},scale:{value:1},
    resolved:{value:1},detail:{value:1},attitude:{value:new T.Matrix3()},cruise:{value:V()},
    pulseTime:{value:0},height:{value:1},starPower:{value:0}
  }
  readonly star=new Beacon(crimson.toArray())
  readonly giant=new Beacon(orange.toArray())
  readonly field=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    ...additive,uniforms:this.u,vertexShader:stars,fragmentShader:point
  }))
  readonly face=new T.Mesh(terrainGeo,new T.ShaderMaterial({
    vertexShader:vertex+relief,fragmentShader:common+disc,uniforms:this.u
  }))
  readonly stream=new T.Mesh(winds(),new T.ShaderMaterial({
    ...additive,vertexShader:vertex+threads,fragmentShader:common+silk,uniforms:this.u,side:T.DoubleSide
  }))
  private readonly flareMesh=ejection()
  readonly burst=new T.Mesh(this.flareMesh.fine,new T.ShaderMaterial({
    ...additive,vertexShader:vertex+jet,fragmentShader:common+strands,uniforms:this.u,side:T.DoubleSide
  }))
  readonly sheets=new T.Mesh(this.flareMesh.sheets,this.burst.material)
  readonly sheetScene=new T.Scene()
  readonly sheetLight:T.WebGLRenderTarget
  readonly integrated:ReturnType<typeof column>
  private volume(shading:string){
    const scene=new T.Scene()
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:this.u,vertexShader:ray,fragmentShader:common+shading,depthWrite:false,depthTest:false,
      defines:{AIR_STEPS:compact?9:16,PLUME_STEPS:compact?32:58}
    }))
    mesh.frustumCulled=false
    scene.add(mesh)
    return scene
  }
  readonly atmosphere=this.volume(gas)
  readonly outburst=this.volume(plume)
  readonly veil:T.WebGLRenderTarget
  readonly wind:T.WebGLRenderTarget
  readonly emission:ReturnType<typeof column>
  readonly ejecta:ReturnType<typeof column>
  constructor(private readonly stage:Stage,preload:boolean){
    const {cinema}=stage
    const type=cinema.renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.wind=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
    this.veil=this.wind.clone()
    this.sheetLight=new T.WebGLRenderTarget(1,1,{type})
    this.integrated=column(this.sheetLight.texture,-63,true)
    // Use the displaced limb itself for occultation in both passes.
    const limb=new T.Mesh(terrainGeo,new T.ShaderMaterial({
      uniforms:this.u,vertexShader:vertex+relief,colorWrite:false,
      fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
    }))
    const sheets=new T.Mesh(this.sheets.geometry,this.sheets.material)
    limb.frustumCulled=sheets.frustumCulled=false
    this.sheetScene.add(limb,sheets)
    this.burst.add(this.integrated,this.sheets)
    this.emission=column(this.wind.texture,-68)
    this.ejecta=column(this.veil.texture,-64)
    this.field.renderOrder=-1900
    this.stream.renderOrder=-66
    this.stream.material.forceSinglePass=this.burst.material.forceSinglePass=true
    this.burst.renderOrder=this.sheets.renderOrder=-63
    this.burst.frustumCulled=this.sheets.frustumCulled=false
    for(const m of [this.face,this.stream,this.field])m.frustumCulled=false
    this.root.name='Betelgeuse • the Great Dimming'
    this.face.name='Convective upwellings'
    this.stream.name='Red supergiant wind'
    this.ejecta.name='Surface mass ejection and dust'
    this.root.add(this.star.mesh,this.giant.mesh,this.face,this.stream,this.field,this.emission,this.ejecta,this.burst)
    this.root.visible=false
    cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private setAxes(ar:number,deferred?:(()=>void)[]){
    this.aspect=ar
    this.axes=redAxes(ar)
    this.field.geometry.dispose()
    this.field.geometry=crossingField(this.axes.heading,betelgeuseLegLY,39801,deferred)
  }
  private async build(preload:boolean){
    const {cinema}=this.stage
    if(preload)await new Promise(requestAnimationFrame)
    const primed=cinema.primeShaders(this.root,this.atmosphere,this.outburst,this.sheetScene)
    // Assemble the parallax catalogue before the first frame of the turn.
    // A direct seek or a viewport change can still populate it immediately.
    const jobs:(()=>void)[]=[]
    this.setAxes(cinema.camera.aspect,preload?jobs:undefined)
    for(const fill of jobs){
      await new Promise(requestAnimationFrame)
      fill()
    }
    this.u.cells.value=await convectionField(preload,39801)
    cinema.queueTexture(this.root,this.u.cells.value)
    this.u.turbulence.value=await turbulence(preload)
    cinema.queueTexture(this.root,this.u.turbulence.value)
    await primed
    this.loaded=true
  }
  release(){
    this.wind.setSize(1,1)
    this.veil.setSize(1,1)
    this.sheetLight.setSize(1,1)
  }
  // Bound the cost of integrating diffuse gas and overlapping sheets.
  // The contours, photosphere, wind strands and probe stay at native size.
  private render=(camera:T.PerspectiveCamera)=>{
    const {renderer,quality}=this.stage.cinema
    const {width,height}=renderer.domElement,previous=renderer.getRenderTarget()
    function integrate(layer:T.Scene,target:T.WebGLRenderTarget,limit:number){
      const scale=Math.min(1,Math.sqrt(limit/(width*height)))
      target.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
      renderer.setRenderTarget(target)
      if(target.depthBuffer)renderer.clear()
      renderer.render(layer,camera)
    }
    try{
      const budget=compact?.46:quality===2?1:.71
      if(this.emission.visible)integrate(this.atmosphere,this.wind,budget*1120000)
      if(this.ejecta.visible)integrate(this.outburst,this.veil,budget*975000)
      if(this.burst.visible){
        const limit=budget*2650000
        this.integrated.visible=width*height>limit
        this.sheets.visible=!this.integrated.visible
        if(this.integrated.visible)integrate(this.sheetScene,this.sheetLight,limit)
      }
    }finally{renderer.setRenderTarget(previous)}
  }
  private sources(v:RedView,ar:number,h:number){
    const {cinema}=this.stage,{t,star,old,toward}=v
    const {x,y,d}=star,px=d*h
    this.star.mesh.visible=this.giant.mesh.visible=false
    if(old.visible&&t< -111&&edge(old.x,old.y)>0){
      const a=v.zoom/(halfH*Math.sqrt(Math.max(.01,(toward.length()*lightYear/giantRadius)**2-1)))
      const log=Math.log2(a),flux=(.62+.393*smooth(-23,-14,log)+.296*smooth(-14,-7,log))*smooth(-111,-125,t)
      this.giant.show({...old,d:a,depth:15910,flux},ar,h)
      cinema.flares[2].set(old.x,old.y,(.04*smooth(-25,-15,log)+.173*smooth(-14,-7,log))*edge(old.x,old.y)*flux)
      cinema.glowColors[2].copy(orange)
    }
    if(star.visible&&d<.7&&edge(x,y)>0){
      const {flux,glare}=redFlux(d/v.zoom)
      this.star.show({x,y,d,depth:15500,flux},ar,h)
      cinema.flares[1].set(x,y,glare*edge(x,y))
      cinema.glowColors[1].copy(crimson)
    }
    const {u}=this
    u.resolved.value=smooth(.87,5.7,px)
    u.detail.value=smooth(11,137,px)
    this.face.visible=u.resolved.value>0
    this.stream.visible=this.emission.visible=u.detail.value>0
    this.ejecta.visible=t>82&&t<235
    this.burst.visible=t>80&&t<159
    if(this.emission.visible)cinema.backdrop=this.render
  }
  draw(sec:number){
    const {stage}=this,{cinema,craft,journey,sky,aspect:ar}=stage
    if(this.aspect!==ar)this.setAxes(ar)
    const h=cinema.resolution.y,v=redViews(sec,ar,this.axes,viewport.height)
    const {u}=this,{t,q,star,hand,skyLight}=v,clock=redKeys.betelgeuse+t
    this.root.visible=true
    sky.aim(ar,h,clock,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/v.zoom
    sky.u.skyLight.value=skyLight
    sky.u.colorDrift.value=.77+.118*Math.sin(.042*clock)
    u.attitude.value.copy(sky.u.attitude.value)
    u.cruise.value.copy(v.sky).sub(this.axes.last.sky)
    u.height.value=h
    u.zoom.value=v.zoom
    u.starPower.value=pulse(-138,-104,232,257,t)*Math.min(1,skyLight)
    u.pulseTime.value=t
    this.field.visible=u.starPower.value>.001
    const {height,hot,cool,dust:veil,eclipse}=redActivity(t)
    u.eye.value.copy(v.observer)
    u.gate.value.set(ar,1).multiplyScalar(halfH/v.zoom)
    u.sensor.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.camera))
    u.scale.value=29000/(1+v.r)
    u.event.value.set(height,hot,cool,veil)
    u.age.value=t
    u.pulse.value=Math.sin(TAU*(t-8)/69.6)*(1-.65*cool)
    this.sources(v,ar,h)
    const ship=craft.root
    const {x,y,z,rx,ry,rz}=redFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz)
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const wide=mix(giantPullback(clock),redWide(sec),hand)
    const drive=mix(.89,.967,hand)*smooth(-2,-27,t)+.13*pulse(29,44,51,62,t)+
      .32*pulse(82,98,113,139,t)+.89*smooth(231,246,t)
    craft.deploy(1)
    craft.thrust(drive,clock,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    const offset=mix(this.axes.dustStart+v.toward.length(),this.axes.dustOffset(clock,v.sky),hand)
    dust.update(528,drive,h,clock+offset,drive*.792)
    dust.u.level.value*=1-mix(.8,.79,hand)*wide
    if(t<0&&t> -115)dust.u.focus.value.set(star.x*ar,star.y).multiplyScalar(2*halfH*pulse(-115,-99,-24,-8,t))
    const heat=smooth(-142,-102,t),glow=smooth(.001,.79,star.d),near=smooth(.65,3.5,star.d)
    const {sun,kicker,bounce}=stage
    const key=v.toward.clone().normalize().lerp(v.sight,heat).addScaledVector(V(.25,.85,.319),.15+.27*hand-.32*glow)
    const source=V(0,0,1+.36*height).sub(v.observer).applyQuaternion(v.camera.clone().invert()).normalize()
    key.lerp(source,hot*.86)
    stage.lights(key.normalize(),ship.position,7.3)
    sun.color.copy(warm).lerp(red,glow).lerp(flare,hot*.67)
    sun.intensity=2.892+glow*(5.61+.72*u.pulse.value)+hot*5.39-4.41*eclipse
    kicker.color.setHex(0x8db6ff).lerp(cold,.73).lerp(warm,glow*.62).lerp(flare,hot)
    kicker.intensity=1.447+1.12*glow+.51*near+hot*2.51+eclipse*1.21
    bounce.intensity=.332-.21*glow
    cinema.scene.environmentIntensity=.293-.187*glow
    cinema.exposure=1.011-.314*glow-.109*near-.057*hot
  }
}
