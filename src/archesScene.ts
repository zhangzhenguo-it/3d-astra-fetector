import * as T from 'three'
import {archesLegLY,wrLegLY} from './astrometry'
import {archesKeys,archesStops} from './arches'
import {ArchesLayers} from './archesLayers'
import {massive} from './archesPopulation'
import {archesAxes,archesFraming,archesViews,archesWide,type ArchesAxes,type ArchesView} from './archesView'
import {fit} from './choreography'
import {crossingField} from './cygnusGas'
import {halfH,mix,pulse,screen,smooth,V} from './math'
import {stellarField} from './nebula'
import type {Stage} from './stage'
import {Beacon} from './starlight'
import {viewport} from './viewport'
import {wrKeys} from './wr104'
import {wrLighting} from './wr104View'

// Keep the crossing geometry, directions and timing. Integrate the
// fast field's two point-spread profiles over a pixel in sprite space.
const fieldLight=/*glsl*/`
  varying vec3 tint;
  uniform float coverage;
  void main(){
    vec2 p=gl_PointCoord-.5;
    float pixel=length(dFdx(gl_PointCoord));
    vec2 raw=1./vec2(66.,14.);
    vec2 width=max(vec2(.54,.86)*pixel*pixel,raw+.13*pixel*pixel);
    vec2 signal=mix(exp(-dot(p,p)/raw),exp(-dot(p,p)/width)*raw/width,coverage);
    gl_FragColor=vec4(tint*dot(signal,vec2(1.,.064)),1.);
  }`

// Share the existing grain trajectories. As a thin streak recedes, a
// pixel may straddle both its edges. Integrate a tent on each axis and
// limit the support to avoid negative light at partially covered pixels.
const grainLight=/*glsl*/`
  varying float bright;
  varying vec2 st;
  uniform float cold,coverage;
  vec2 integral(vec2 x){
    vec2 t=max(1.-abs(x),0.);
    return sign(x)*.5*(1.-t*t);
  }
  void main(){
    vec2 p=2.*st-1.;
    vec2 h=max(fwidth(st),vec2(.001));
    vec2 light=(integral(p+h)-integral(p-h))/(2.*h);
    float base=sin(3.14159*clamp(st.y,0.,1.))*max(0.,1.-abs(p.x));
    float flux=bright*mix(base,1.27*light.x*light.y,coverage);
    gl_FragColor=vec4(mix(vec3(1.,.814,.58),vec3(.42,.74,1.),cold)*flux,1.);
  }`

const ice=new T.Color(0x9ecbff),cobalt=new T.Color(0x578eff)
const gold=new T.Color(0xff9b55),violet=new T.Color(0xd5c2ff),wrBlue=new T.Color(0x91cbff)
export class ArchesScene {
  readonly root=new T.Group()
  private axes!:ArchesAxes
  private aspect=0
  private rotation=new T.Matrix4()
  readonly past=stellarField()
  readonly field=stellarField()
  private readonly coverage={value:0}
  private readonly grains:T.Mesh
  readonly layers:ArchesLayers
  readonly glint=new Beacon([1.14,.812,.56])
  readonly pair=new Beacon([.71,.89,1.54])
  readonly primary=new Beacon([.78,.72,1.64])
  readonly secondary=new Beacon([.51,.857,1.44])
  loaded=false
  readonly ready:Promise<void>
  constructor(private stage:Stage,preload:boolean){
    const {cinema}=stage
    this.layers=new ArchesLayers(cinema.renderer,()=>cinema.quality)
    for(const stars of [this.past,this.field]){
      stars.material.fragmentShader=fieldLight
      stars.material.uniforms.coverage=this.coverage
    }
    const dust=stage.journey.dust.mesh
    const {vertexShader,uniforms}=dust.material as T.ShaderMaterial
    this.grains=new T.Mesh(dust.geometry,new T.ShaderMaterial({
      vertexShader,uniforms:{...uniforms,coverage:this.coverage},fragmentShader:grainLight,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false
    }))
    this.grains.frustumCulled=false
    this.grains.renderOrder=dust.renderOrder
    this.root.name='Arches Cluster • Sagittarius'
    this.root.add(this.past,this.field,this.grains,...this.layers.meshes,this.glint.mesh,this.pair.mesh,this.primary.mesh,this.secondary.mesh)
    this.root.visible=false
    cinema.scene.add(this.root)
    this.ready=this.build(preload)
  }
  private async build(preload:boolean){
    const {cinema}=this.stage,work=this.layers.queue
    this.orient(cinema.camera.aspect,preload?work:undefined)
    let start=performance.now()
    for(const fill of work){
      if(preload&&performance.now()-start>2){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      fill()
    }
    work.length=0
    cinema.queueTexture(this.root,this.layers.texture)
    await cinema.primeShaders(this.root,this.layers.diffuse)
    this.loaded=true
  }
  private orient(ar:number,batches?:(()=>void)[]){
    this.axes=archesAxes(ar)
    this.aspect=ar
    for(const m of [this.past,this.field])m.geometry.dispose()
    this.past.geometry=crossingField(this.axes.previous.heading,wrLegLY,104,batches)
    this.field.geometry=crossingField(this.axes.heading,archesLegLY,174550,batches)
  }
  private backdrop(sec:number,v:ArchesView,h:number){
    const {sky,journey,cinema}=this.stage,{t,hand,zoom}=v
    const age=archesKeys.arches+t
    sky.aim(this.aspect,h,age,0,0,0)
    sky.u.attitude.value.setFromMatrix4(this.rotation.makeRotationFromQuaternion(v.q))
    sky.u.baseline.value.copy(v.sky)
    sky.u.field.value=halfH/zoom
    sky.u.skyLight.value=v.skyLight
    sky.u.colorDrift.value=mix(.34+.17*Math.cos((age-wrKeys.wr104)*.038),.56+.14*Math.cos(t*.031),hand)
    // Blend from the incoming point profile without changing the
    // shared star field or dust material on any other leg.
    this.coverage.value=smooth(0,.014,hand)
    const swap=smooth(-351,-295,t)
    for(const m of [this.past,this.field]){
      const first=m===this.past,u=m.material.uniforms
      u.attitude.value.copy(sky.u.attitude.value)
      u.zoom.value=zoom
      u.height.value=h
      u.cruise.value.copy(v.sky).sub(first?this.axes.previous.previous.target:this.axes.previous.target)
      u.pulseTime.value=first?age-wrKeys.wr104:t
      u.starPower.value=(first?1-swap:swap)*Math.min(1,v.skyLight)
      m.visible=u.starPower.value>.0001
    }
    if(sec<archesStops.archesFlight)journey.wr!.depart(sec,v)
    if(this.layers.image.visible)cinema.backdrop=this.layers.render
  }
  private optics(v:ArchesView,h:number){
    const {cinema}=this.stage,{t,core,primary,secondary,zoom}=v
    const {u}=this.layers
    const flare=(m:Beacon,j:number,p:typeof core,d:number,flux:number,strength:number,color:T.Color)=>{
      m.mesh.visible=false
      const off=Math.max(Math.abs(p.x),Math.abs(p.y))
      if(!p.visible||off>.7||flux<.00001)return
      m.show({...p,d,depth:12700,flux},this.aspect,h)
      const edge=smooth(.62,.43,off)
      cinema.flares[j].set(p.x,p.y,flux*strength*edge)
      cinema.glowColors[j].set(color.r,color.g,color.b)
    }
    const show=smooth(-339,-305,t)
    const beam=show*(.39+.48*smooth(8300,420,v.eye.length()))*(1.-u.level.value)
    flare(this.glint,0,core,.002*show,beam,.27,gold)
    const sep=primary.visible&&secondary.visible?Math.hypot((primary.x-secondary.x)*this.aspect,primary.y-secondary.y):0
    const resolve=smooth(.0014,.019,sep)
    const local=show*smooth(96,9,v.eye.length())*(.35+1.57*smooth(148,191,t)*smooth(535,498,t))
    const dA=zoom/(halfH*v.dA),dB=zoom/(halfH*v.dB)
    flare(this.pair,1,v.pair,.002+.007*smooth(156,194,t),local*(1-resolve),.318,ice)
    // Fade the point response smoothly as the hot discs resolve. The
    // photosphere shader handles foreground obscuration during eclipses.
    flare(this.primary,2,primary,dA,local*resolve*smooth(.069,.002,dA),.219,violet)
    flare(this.secondary,3,secondary,dB,.86*local*resolve*smooth(.064,.002,dB),.177,ice)
  }
  private lightShip(v:ArchesView,ship:T.Object3D){
    const {sun,bounce,kicker,cinema}=this.stage,{hand,previous,stars,near,close}=v
    const inverse=v.camera.clone().invert(),ray=V(),sum=V()
    let flux=0
    for(const star of massive){
      ray.copy(star.pos).sub(v.eye)
      const w=star.power/(.008+ray.lengthSq())
      sum.addScaledVector(ray.normalize(),w)
      flux+=w
    }
    // The directional moment follows passing giants. The nearly
    // isotropic component fills the underside of the bus in the core.
    const bath=smooth(.05,27,flux),volume=smooth(-132,-30,v.t)*smooth(730,684,v.t)
    const shineA=stars.a.clone().sub(v.observer),shineB=stars.b.clone().sub(v.observer)
    const share=shineB.lengthSq()/(shineA.lengthSq()+shineB.lengthSq())
    const key=sum.divideScalar(Math.max(.0001,flux)).applyQuaternion(inverse)
      .multiplyScalar(volume).addScaledVector(V(.25,.85,.319),.92-.55*volume)
    const view=v.pairCamera.clone().invert()
    key.lerp(shineA.normalize().applyQuaternion(view),near).normalize()
    const fill=V(4,3,-5).lerp(shineB.normalize().applyQuaternion(view).multiplyScalar(6),near)
    const old=previous&&wrLighting(previous,this.axes.previous)
    if(old){
      key.lerp(old.key,1-hand).normalize()
      fill.lerp(old.fill,1-hand)
    }
    this.stage.lights(key,ship.position,7.3)
    const power=6.92+1.97*close
    sun.color.copy(ice).lerp(violet,near)
    sun.intensity=mix(2.892+.83*bath,power*mix(.23,.74,share),near)
    kicker.color.copy(gold).lerp(cobalt,bath).lerp(ice,near)
    kicker.intensity=mix(1.447+.91*bath,power*mix(.77,.26,share),near)
    kicker.position.copy(ship.position).add(fill)
    bounce.color.setHex(0xbfd8ff).lerp(ice,bath)
    if(old){
      sun.color.lerp(wrBlue.clone().lerp(gold,old.warmth),1-hand)
      kicker.color.lerp(gold.clone().lerp(wrBlue,old.warmth),1-hand)
      bounce.color.lerp(gold,.43*old.warmth*(1-hand))
    }
    bounce.intensity=.332+.57*bath-.6*near
    cinema.scene.environmentIntensity=.293+.31*bath-.35*near
    cinema.exposure=1.011-.122*bath-.088*near-.065*close
  }
  // Continue the actual Arches sightlines as the camera turns off
  // the final lookout. Keep the local field anchored to the old basis.
  depart(sec:number,next:{q:T.Quaternion,sky:T.Vector3,zoom:number,hand:number}){
    const {cinema,aspect:ar}=this.stage
    if(this.aspect!==ar)this.orient(ar)
    const h=cinema.resolution.y,v=archesViews(archesStops.toGalactic,ar,this.axes,viewport.height)
    const inv=this.axes.frame.clone().invert()
    v.eye.copy(next.sky).sub(this.axes.target).applyQuaternion(inv)
    v.camera.copy(inv).multiply(next.q)
    v.sky.copy(next.sky)
    v.q.copy(next.q)
    v.zoom=next.zoom
    v.ambient*=1-next.hand
    this.root.visible=true
    this.glint.mesh.visible=this.pair.mesh.visible=this.primary.mesh.visible=this.secondary.mesh.visible=this.grains.visible=false
    this.layers.update(v,ar,h)
    this.layers.u.localLight.value*=1-next.hand
    const u=this.field.material.uniforms
    this.past.visible=false
    this.field.visible=true
    u.attitude.value.copy(this.stage.sky.u.attitude.value)
    u.cruise.value.copy(next.sky).sub(this.axes.previous.target)
    u.height.value=h
    u.zoom.value=next.zoom
    u.pulseTime.value=v.t+sec-archesStops.toGalactic
    u.starPower.value=(1-next.hand)*Math.min(1,v.skyLight)
    this.coverage.value=1
    if(this.layers.image.visible)cinema.backdrop=this.layers.render
  }
  draw(sec:number){
    const {stage}=this,{craft,cinema,journey,aspect:ar}=stage
    if(ar!==this.aspect)this.orient(ar)
    const h=cinema.resolution.y,v=archesViews(sec,ar,this.axes,viewport.height)
    const {t,hand}=v,age=archesKeys.arches+t
    this.root.visible=true
    this.layers.update(v,ar,h)
    this.backdrop(sec,v,h)
    this.optics(v,h)
    const {x,y,z,rx,ry,rz}=archesFraming(sec,ar,viewport.height)
    const depth=fit(x,y,z,ar,rx,ry,rz),wide=archesWide(sec),ship=craft.root
    ship.position.copy(screen(x,y,depth,ar))
    ship.rotation.set(rx,ry,rz,'ZXY')
    const drive=mix(.84*smooth(674,705,age-wrKeys.wr104),.93,hand)*smooth(-12,-57,t)+
      .31*pulse(5,37,92,131,t)+.32*pulse(153,170,196,218,t)+.13*pulse(264,279,284,300,t)+
      .29*pulse(466,501,560,598,t)+.91*smooth(679,711,t)
    craft.deploy(1)
    craft.thrust(drive,age,wide*2*depth*halfH*Math.max(.0098,6/h))
    const dust=journey.dust
    dust.update(528,drive,h,age+this.axes.previous.previous.dustOffset(age,v.sky),drive*.792)
    this.grains.visible=dust.mesh.visible
    dust.mesh.visible=false
    dust.u.level.value*=1-.76*wide
    if(v.core.visible&&t<0)dust.u.focus.value.set(v.core.x*ar,v.core.y).multiplyScalar(2*halfH*pulse(-336,-282,-51,-19,t))
    this.lightShip(v,ship)
  }
}
