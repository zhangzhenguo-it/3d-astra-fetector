import { viewport } from './viewport'
import * as T from 'three'
import {compact} from './files'
import {AdaptiveResolution} from './frameRate'
import { clamp, fov, V } from './math'
import diffraction from './shaders/diffraction.glsl?raw'

const vert = /* glsl */`
varying vec2 q;
void main(){
  q=uv;
  gl_Position=vec4(position.xy, 0., 1.);
}`
const blur = /* glsl */`
varying vec2 q;
uniform vec2 stepSize;
uniform sampler2D img;
uniform bool extract;
void main(){
  vec2 dx=vec2(stepSize.x,0.), dy=stepSize.yx*vec2(0.,1.);
  dy.y=stepSize.y;
  vec3 l = texture2D(img,q).rgb*4.;
  l+=texture2D(img,q+dx+dy).rgb;
  l+=texture2D(img,q+dx-dy).rgb;
  l+=texture2D(img,q-dx+dy).rgb;
  l+=texture2D(img,q-dx-dy).rgb;
  l+=texture2D(img,q+dx*2.).rgb;
  l+=texture2D(img,q-dx*2.).rgb;
  l+=texture2D(img,q+dy*2.).rgb;
  l+=texture2D(img,q-dy*2.).rgb;
  l/=12.;
  if(extract){
    float lum=max(max(l.r,l.g),l.b);
    l*=smoothstep(.13,1.8,lum);
  }
  gl_FragColor=vec4(l,1.);
}`

const grade = /* glsl */`
varying vec2 q;
uniform sampler2D img;
uniform sampler2D h1;
uniform sampler2D h2;
uniform sampler2D h3;
uniform sampler2D h4;
uniform sampler2D h5;
uniform vec2 resolution;
uniform vec3 flares[4];
uniform vec3 glowColors[4];
uniform float clock;
uniform float exposure;
uniform float full;
uniform float grain;

${diffraction}
vec3 film(vec3 c) {
  // Shoulder with a gentle convergence toward white in the highlights.
  c=max(c,vec3(0.));
  vec3 a=c*(2.51*c+.03);
  vec3 b=c*(2.43*c+.59)+.14;
  return clamp(a/b,0.,1.);
}
float hash(vec2 x){return fract(52.9829189*fract(dot(x, vec2(.06711056,.00583715))));}
float halo(vec2 v, float r, float w){return exp(-abs(length(v)-r)/w);}
void main(){
  vec2 uv=q-.5;
  vec2 ar=vec2(resolution.x/resolution.y,1.);
  vec2 p=uv*ar;
  vec2 aberration=uv*dot(uv,uv)*1.45/resolution;
  vec3 scene=texture2D(img,q).rgb;
  scene.r=texture2D(img,q+aberration).r;
  scene.b=texture2D(img,q-aberration).b;
  vec3 glow=texture2D(h1,q).rgb*.14+texture2D(h2,q).rgb*.21+
    texture2D(h3,q).rgb*.28+texture2D(h4,q).rgb*.38+texture2D(h5,q).rgb*.48;
  scene+=glow*mix(.32,.16,full);
  for(int i=0;i<4;i++){
    vec3 flare=flares[i];
    if(flare.z<=.00001)continue;
    vec3 glowColor=glowColors[i];
    vec2 light=flare.xy*ar;
    vec2 r=p-light;
    float d=length(r);
    float gleam=.012/(.004+d)*exp(-d*4.0)+.45*exp(-d*27.);
    float thin=i==0?exp(-abs(r.y)*590.):lineLight(r.y,590.,1./resolution.y);
    float streak=thin*exp(-abs(r.x)*7.1)*.27+exp(-abs(r.x)*6.5-abs(r.y)*66.)*.088;
    float spikes=pow(max(0.,cos(atan(r.y,r.x)*10.)),20.)*exp(-d*42.)*.24;
    vec3 bright=glowColor*(gleam+streak+spikes);
    bright+=vec3(.13,.35,.59)*halo(p+light*1.45,.15,.012)*.005;
    bright+=vec3(.28,.55,.72)*halo(p+light*.36,.026,.006)*.009;
    bright+=vec3(1.,.53,.16)*(1.-smoothstep(.05,.095,length(p+light*.91)))*.0045;
    // Use the radiance actually reaching the sensor. A passing antenna or
    // lunar limb can occult the light source without a CPU readback.
    float visibility=1.;
    if(i==0&&glowColor.b<.1&&max(abs(flare.x),abs(flare.y))<.492){
      float energy=texture2D(h3,flare.xy+.5).r;
      visibility=smoothstep(.23,1.25,energy);
    }
    scene+=bright*(flare.z*visibility);
  }
  float vignette=1.-.43*smoothstep(.015,.55,dot(uv,uv));
  scene*=exposure*vignette;
  float lum=dot(scene,vec3(.2126,.7152,.0722));
  scene=mix(vec3(lum),scene,1.06);
  scene*=mix(vec3(.88,.97,1.094),vec3(1.04,1.009,.96),smoothstep(.005,.45,lum));
  vec3 outRGB=pow(film(scene),vec3(.454545));
  outRGB=mix(outRGB,vec3(1.),.008*smoothstep(2.,6.,lum));
  outRGB+=vec3(.002,.004,.009);
  float noise=(hash(gl_FragCoord.xy+vec2(fract(clock*.743)*97.,fract(clock*.171)*51.))-.5);
  outRGB+=noise*grain*(.009+.019*sqrt(max(outRGB.g,0.)));
  gl_FragColor=vec4(outRGB,1.);
}`

export class Cinema {
  readonly renderer:T.WebGLRenderer
  // Leave depth precision for planetary surfaces, clouds and rings when
  // they first appear in the distance. Nothing in the rig is this close.
  readonly camera=new T.PerspectiveCamera(fov,1,3,168000)
  readonly scene=new T.Scene()
  readonly flare=new T.Vector3(0,0,0)
  readonly glowColor=new T.Vector3(1,.72,.4)
  // One local source (Sun, engine, eruption) and three simultaneous
  // stellar images. Each optical ghost stays on its own line of sight.
  readonly flares=[this.flare,V(),V(),V()]
  readonly glowColors=[this.glowColor,V(),V(),V()]
  exposure=1
  quality=0
  private quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial())
  private flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private target:T.WebGLRenderTarget
  private layers:T.WebGLRenderTarget[]=[]
  private blurPass:T.ShaderMaterial
  private finish:T.ShaderMaterial
  private maxScale=1
  private auto=new AdaptiveResolution()
  private effective=0
  private uploads:{object:T.Object3D, texture:T.Texture}[]=[]
  private uploadFrame=0
  readonly resolution = new T.Vector2()
  constructor(canvas:HTMLCanvasElement){
    const r=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false,stencil:false})
    r.debug.checkShaderErrors=true
    r.autoClear=false
    r.setClearColor(0)
    r.shadowMap.enabled=true
    r.shadowMap.type=T.PCFSoftShadowMap
    const float=r.extensions.has('EXT_color_buffer_float')
    const type=float?T.HalfFloatType:T.UnsignedByteType
    this.target=new T.WebGLRenderTarget(8,8,{type,depthBuffer:true,samples:compact?0:Math.min(4,r.capabilities.maxSamples)})
    for(let i=0;i<5;i++)this.layers.push(new T.WebGLRenderTarget(4,4,{type,depthBuffer:false}))
    this.blurPass=new T.ShaderMaterial({uniforms:{img:{value:null},stepSize:{value:new T.Vector2()},extract:{value:true}},vertexShader:vert,fragmentShader:blur,depthTest:false,depthWrite:false})
    this.finish=new T.ShaderMaterial({uniforms:{
      img:{value:this.target.texture},
      h1:{value:this.layers[0].texture},h2:{value:this.layers[1].texture},h3:{value:this.layers[2].texture},
      h4:{value:this.layers[3].texture},h5:{value:this.layers[4].texture},
      resolution:{value:this.resolution},flares:{value:this.flares},glowColors:{value:this.glowColors},
      clock:{value:0},exposure:{value:1},grain:{value:1},full:{value:float?1:0}
    },vertexShader:vert,fragmentShader:grade,depthTest:false,depthWrite:false})
    this.quad.frustumCulled=false
    this.resize()
  }
  resize(){
    const w=viewport.width,h=viewport.height
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
    this.maxScale=Math.min(devicePixelRatio||1,Math.sqrt((compact?2.3:7.4)*1e6/(w*h)))
    const scale=this.quality===2?Math.min(Math.max(devicePixelRatio,1.3),Math.sqrt(10e6/w/h)):
      this.quality===1?Math.min(1,this.maxScale):this.maxScale*this.auto.scale
    const W=Math.max(4,Math.round(w*scale)),H=Math.max(4,Math.round(h*scale))
    if(W===this.resolution.x && H===this.resolution.y)return
    this.resolution.set(W,H)
    this.effective=scale
    this.renderer.setSize(W,H,false)
    this.target.setSize(W,H)
    this.layers.forEach((layer,i)=>layer.setSize(Math.ceil(W/2**(i+1)),Math.ceil(H/2**(i+1))))
    this.auto.resized(performance.now())
  }
  tune(delta:number){
    if(this.quality===0&&this.auto.sample(performance.now(),delta,this.effective))this.resize()
  }
  // WebGL uploads the pixels lazily, even after image.decode() succeeds.
  // Move that work off the frame where a new planet becomes visible.
  preflight(object:T.Object3D,textures:T.Texture[]=[]){
    if(!object.parent&&object!==this.scene)return
    const r=this.renderer
    const prev=r.getRenderTarget()
    r.setRenderTarget(this.target)
    r.compile(object,this.camera,this.scene)
    r.setRenderTarget(prev)
    for(const texture of textures)this.queueTexture(object,texture)
  }
  // The first draw also asks WebGL for diagnostics and active uniforms.
  // Resolve those while loading, before a busy frame queue makes these
  // synchronous queries stall the first glimpse of the star.
  async primeShaders(...objects:T.Object3D[]){
    const r=this.renderer,prev=r.getRenderTarget()
    const first=r.info.programs?.length??0
    let pending:Promise<T.Object3D>[]
    try{
      r.setRenderTarget(this.target)
      pending=objects.map(o=>r.compileAsync(o,this.camera,o instanceof T.Scene?o:this.scene))
    }finally{
      r.setRenderTarget(prev)
    }
    const added=r.info.programs?.slice(first)??[]
    await Promise.all(pending)
    for(const program of added)program.getUniforms()
  }
  queueTexture(object:T.Object3D,texture:T.Texture){
    this.uploads.push({object,texture})
    if(!this.uploadFrame)this.uploadFrame=requestAnimationFrame(this.upload)
  }
  private upload=()=>{
    const job=this.uploads.shift()
    if(job?.object.parent)this.renderer.initTexture(job.texture)
    this.uploadFrame=this.uploads.length?requestAnimationFrame(this.upload):0
  }
  cancelUploads(object:T.Object3D){
    this.uploads=this.uploads.filter(job=>job.object!==object)
  }
  primeLaunch(){
    // Submit geometry, shadow maps and the animated materials once without
    // displaying an ignition frame on the cover.
    const r=this.renderer
    const prev=r.getRenderTarget()
    this.preflight(this.scene)
    this.target.scissorTest=true
    this.target.scissor.set(0,0,2,2)
    r.setRenderTarget(this.target)
    r.clear()
    r.render(this.scene,this.camera)
    this.target.scissorTest=false
    r.setRenderTarget(prev)
  }
  backdrop?: (camera:T.PerspectiveCamera)=>void
  draw(t:number){
    this.backdrop?.(this.camera)
    const r=this.renderer
    r.setRenderTarget(this.target)
    r.clear()
    r.render(this.scene,this.camera)
    const bu=this.blurPass.uniforms
    this.quad.material=this.blurPass
    let prev=this.target
    for(const layer of this.layers){
      bu.img.value=prev.texture
      bu.extract.value=prev===this.target
      bu.stepSize.value.set(.97/prev.width,.97/prev.height)
      r.setRenderTarget(layer)
      r.render(this.quad,this.flat)
      prev=layer
    }
    const u=this.finish.uniforms
    u.exposure.value=this.exposure
    u.clock.value=t
    this.quad.material=this.finish
    r.setRenderTarget(null)
    r.render(this.quad,this.flat)
  }
}

// A procedural HDR light field gives metal real highlights without a visible studio.
export function reflector(){
  const w=512,h=256,raw=new Uint16Array(w*h*4)
  const dir=V(),sun=V(-.77,.46,.44).normalize()
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x/w-.5)*6.2831853,v=(y/h-.5)*3.14159265
    dir.set(Math.cos(u)*Math.cos(v),Math.sin(v),Math.sin(u)*Math.cos(v))
    const sky=clamp(-dir.y+.09,0,1)
    const key=Math.pow(Math.max(0,dir.dot(sun)),42)*9
    const strip=Math.exp(-Math.pow((dir.y+dir.x*.25-.28)*20,2))*2.6
    const cold=Math.pow(Math.max(0,dir.z*.93+dir.x*.365),15)*2.4
    const base=.048+.5*sky+strip
    const col=[base*.88+key+cold*.66,base+key*.81+cold*.85,base*1.28+key*.63+cold,1]
    col.forEach((v,i)=>raw[(y*w+x)*4+i]=T.DataUtils.toHalfFloat(v))
  }
  const env=new T.DataTexture(raw,w,h,T.RGBAFormat,T.HalfFloatType)
  env.mapping=T.EquirectangularReflectionMapping
  env.needsUpdate=true
  return env
}
