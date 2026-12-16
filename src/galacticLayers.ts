import * as T from 'three'
import {compact} from './files'
import {buildRayTable,rayHeight,rayWidth} from './cygnusGravity'
import {screenLayer} from './eagleLayers'
import {flarePeak,giantAU,auPerLy,rgAU} from './galactic'
import {plasma} from './galacticPlasma'
import {galacticStars,sLight} from './galacticStars'
import {windSources,type CentreView} from './galacticView'
import {MilkyWay} from './milkyWay'
import {halfH,pulse,rad,smooth,V} from './math'
import {turbulence} from './wr104Layers'
import convection from './shaders/granulation.glsl?raw'
import winds from './shaders/centreWinds.frag.glsl?raw'
import giant from './shaders/centreGiant.frag.glsl?raw'
import common from './shaders/centre.glsl?raw'
import sky from './shaders/centreSky.glsl?raw'
import nucleus from './shaders/centreNucleus.glsl?raw'
import paths from './shaders/geodesics.glsl?raw'
import clouds from './shaders/centreCloud.glsl?raw'
import dust from './shaders/centreDust.frag.glsl?raw'
import front from './shaders/centreFront.frag.glsl?raw'
import ray from './shaders/sagittariusRay.glsl?raw'
import gas from './shaders/sagittariusGas.frag.glsl?raw'
import flow from './shaders/sagittariusFlow.glsl?raw'
import hole from './shaders/sagittarius.frag.glsl?raw'

function equator(){
  const pole=V(0,.976,.218).normalize(),x=V(1,0,0),y=pole.clone().cross(x)
  return new T.Matrix3().setFromMatrix4(new T.Matrix4().makeBasis(x,y,pole)).transpose()
}
export class GalacticLayers {
  readonly queue:(()=>void)[]=[]
  readonly texture=turbulence(this.queue,170454)
  readonly rays=new T.DataTexture(null,rayWidth,rayHeight,T.RedFormat,T.FloatType)
  private matrix=new T.Matrix4()
  private catalog=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping})
  private skyReady=false
  private haze:T.WebGLRenderTarget
  private glow:T.WebGLRenderTarget
  private mist:T.WebGLRenderTarget
  readonly cloudScene=new T.Scene()
  readonly glowScene=new T.Scene()
  readonly u={
    age:{value:0},rise:{value:0},sensor:{value:new T.Matrix3()},eye:{value:V()},inner:{value:V()},
    field:{value:new T.Vector2()},resolution:{value:new T.Vector2()},focal:{value:1},cells:{value:this.texture},
    level:{value:0},cluster:{value:0},localLight:{value:1},redLight:{value:0},timeLapse:{value:0},lens:{value:0},
    rays:{value:this.rays},observerR:{value:1},observerUnit:{value:V()},catalogue:{value:this.catalog.texture},
    guide:{value:V(0,0,-1).applyEuler(new T.Euler(-2.7*rad,-7.93*rad,0,'YXZ'))},
    gravity:{value:rgAU/auPerLy},equator:{value:equator()},sources:{value:sLight.map(()=>new T.Vector4())},
    youngGroup:{value:windSources},winds:{value:0},stellarEye:{value:V()},zone:{value:0},ion:{value:0},flare:{value:0},phaseTime:{value:0}
  }
  readonly galaxy:MilkyWay
  readonly stars=galacticStars(this.u,this.queue)
  readonly integrated=screenLayer('Nuclear disk • integrated starlight',this.u,common+sky+nucleus+`
    varying vec2 q;
    void main(){
      vec3 ray=sight(q);
      // The foreground and the transmitted background share a ray.
      // Fold the dissolve into that column to avoid a second sky lookup.
      vec4 starlight=cluster*nucleus(ray);
      vec3 col=starlight.rgb+bulge(ray,eye,1./focal)*(1.-starlight.a);
      gl_FragColor=vec4(col,.84+.16*starlight.a);
    }`,0)
  readonly background=screenLayer('Galactic bulge • distant extinction',{...this.u,starlightMap:{value:null as T.Texture|null}},common+sky+`
    uniform sampler2D starlightMap;
    varying vec2 q;
    void main(){
      vec4 col=cluster>0.?texture2D(starlightMap,q):vec4(bulge(sight(q),eye,1./focal),.84);
      gl_FragColor=vec4(col.rgb*localLight,col.a)*level;
    }`,-1920)
  readonly winds=screenLayer('Nuclear cluster • stellar bow shocks',this.u,common+winds,-1790)
  readonly giant=screenLayer('Nuclear cluster • red giant and convective plumes',this.u,common+convection+giant,-1640)
  readonly dust=screenLayer('CMZ • absorbing column',this.u,common+clouds+dust,-1770)
  readonly edges=screenLayer('CMZ • illuminated skins',this.u,common+clouds+front,-1760)
  readonly currents=plasma(this.u)
  readonly image:T.Mesh
  readonly gas=screenLayer('Sagittarius A* • diffuse plasma',this.u,common+paths+ray+gas,0)
  readonly shadow=screenLayer('Sagittarius A* • relativistic plasma and lensed sky',
    {...this.u,gasMap:{value:null as T.Texture|null}},common+sky+paths+ray+flow+hole,-1290)
  readonly meshes:T.Object3D[]
  constructor(private renderer:T.WebGLRenderer,private quality:()=>number){
    const {field,bright,group,tails}=this.stars
    this.gas.material.defines={GAS_STEPS:compact?12:22}
    this.shadow.material.defines={FLARE_TIME:flarePeak+'.0',STAR_COUNT:sLight.length}
    this.dust.material.defines={COLUMN_STEPS:compact?34:58}
    this.cloudScene.add(this.dust,this.currents.envelope,this.gas)
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.haze=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
    this.shadow.material.uniforms.gasMap.value=this.haze.texture
    this.glow=this.haze.clone()
    this.glowScene.add(this.integrated)
    this.background.material.uniforms.starlightMap.value=this.glow.texture
    this.image=screenLayer('CMZ • emission and absorption',{column:{value:this.haze.texture}},`
      uniform sampler2D column;
      varying vec2 q;
      void main(){gl_FragColor=texture2D(column,q);}`,-1770)
    this.mist=this.haze.clone()
    this.galaxy=new MilkyWay(renderer,this.u,this.queue,this.mist.texture)
    this.meshes=[...this.galaxy.meshes,this.background,field,bright,this.stars.nursery,this.stars.infants,this.image,this.edges,this.currents.filaments,this.currents.bows,this.winds,this.giant,group,tails,this.shadow]
    this.queue.push(()=>{
      this.rays.image.data=buildRayTable()
      this.rays.magFilter=this.rays.minFilter=T.NearestFilter
      this.rays.needsUpdate=true
    })
  }
  release(){
    this.galaxy.release()
    this.catalog.setSize(1,1)
    this.haze.setSize(1,1)
    this.glow.setSize(1,1)
    this.mist.setSize(1,1)
    this.skyReady=false
  }
  private paint(camera:T.Camera,scene:T.Scene,target:T.WebGLRenderTarget,budget:number){
    const r=this.renderer,old=r.getRenderTarget(),alpha=r.getClearAlpha()
    const {width,height}=r.domElement,focal=this.u.focal.value
    const scale=Math.min(1,Math.sqrt(budget/(width*height)))
    target.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
    try{
      if(scene===this.glowScene)this.u.focal.value=focal*target.height/height
      r.setClearAlpha(0)
      r.setRenderTarget(target)
      r.clear()
      r.render(scene,camera)
    }finally{
      this.u.focal.value=focal
      r.setRenderTarget(old)
      r.setClearAlpha(alpha)
    }
  }
  // Only the integrated light uses the smaller target. Project individual
  // stars and the edges of the foreground clouds at full resolution.
  render=(camera:T.PerspectiveCamera)=>{
    this.galaxy.render(camera)
    const ultra=this.quality()===2
    if(this.galaxy.medium.visible){
      this.paint(camera,this.galaxy.medium,this.mist,(ultra?1020000:600000)*(compact?.52:1))
    }
    if(this.background.visible&&this.u.cluster.value>0){
      this.paint(camera,this.glowScene,this.glow,(ultra?4400000:2200000)*(compact?.5:1))
    }
    // The molecular clouds, streams and black-hole envelope never overlap.
    // Reuse one HDR buffer for their smooth emission. The thin equatorial
    // sheets, photon ring, flares and lensed stars stay at sensor resolution.
    if(this.image.visible||this.gas.visible){
      const clouds=this.u.age.value>1190?940000:1590000
      const limit=this.gas.visible?(ultra?1790000:1050000):(ultra?clouds:720000)
      this.paint(camera,this.cloudScene,this.haze,limit*(compact?.51:1))
    }
    // Bake the point cloud once from the origin for the final lens.
    if(!this.skyReady&&this.u.age.value>772&&this.u.age.value<1187){
      const r=this.renderer,old=r.getRenderTarget()
      const width=compact?2048:4096
      this.catalog.setSize(width,width/2)
      try{
        r.setRenderTarget(this.catalog)
        r.clear()
        r.render(this.stars.shells,camera)
        this.skyReady=true
      }finally{r.setRenderTarget(old)}
    }
  }
  update(v:CentreView,ar:number,height:number){
    this.galaxy.update(v)
    const {u,stars}=this,{t,zoom}=v
    u.sensor.value.setFromMatrix4(this.matrix.makeRotationFromQuaternion(v.camera))
    u.eye.value.copy(v.eye)
    u.inner.value.copy(v.inner)
    u.age.value=t
    u.rise.value=v.rise
    u.field.value.set(ar,1).multiplyScalar(halfH/zoom)
    u.resolution.value.set(height*ar,height)
    u.focal.value=height*zoom/(2*halfH)
    u.level.value=pulse(-58,-41,1218,1241,t)
    // Fade the distant component behind the cloud walls. Return it
    // through the gap before the nursery and resolve it from within.
    // Keep the cluster resolved against its integrated light all the way
    // out. Fading this weight along with level would turn every faint
    // star back on just as the core contracts to a handful of pixels.
    u.cluster.value=pulse(-58,-51,-22,-10,t)+pulse(73,97,366,501,t)*(1-.21*smooth(356,398,t))+smooth(1198,1207,t)
    const sZone=pulse(608,666,1209,1219,t)
    u.localLight.value=(1-.75*v.giantLight)*(1-.69*sZone)*(1-.76*pulse(351,391,476,539,t)-.5*pulse(476,539,612,651,t))
    u.zone.value=pulse(-44,-9,148,190,t)
    u.ion.value=pulse(343,389,621,669,t)+pulse(1190,1200,1210,1218,t)
    this.dust.visible=this.edges.visible=u.zone.value>0
    this.currents.envelope.visible=this.currents.filaments.visible=this.currents.bows.visible=u.ion.value>0
    this.image.visible=this.dust.visible||this.currents.envelope.visible
    u.winds.value=pulse(329,347,366,378,t)
    this.winds.visible=u.winds.value>0
    u.stellarEye.value.copy(v.giantEye).divideScalar(giantAU)
    this.giant.visible=u.stellarEye.value.length()<2.33*u.focal.value
    u.redLight.value=smooth(269,166,t)
    this.background.visible=stars.field.visible=stars.bright.visible=u.level.value>0&&(t<832||t>1173)
    stars.update(v)
    u.timeLapse.value=pulse(625,658,803,814,t)+pulse(1173,1186,1191,1201,t)
    u.lens.value=pulse(798,831,1173,1187,t)
    this.shadow.visible=this.gas.visible=u.lens.value>0
    if(!this.shadow.visible)return
    u.observerR.value=v.hole
    u.observerUnit.value.copy(v.inner).normalize()
    u.phaseTime.value=t-850
    u.flare.value=v.flare
    for(let i=0;i<u.sources.value.length;i++){
      const p=v.group[i].position,k=1/p.length()
      u.sources.value[i].set(p.x*k,p.y*k,p.z*k,sLight[i][1])
    }
  }
}
