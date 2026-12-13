import * as T from 'three'
import { compact } from './files'
import { domain,jet,weatherTime,windWidth,windHeight,windField,windRange } from './jovianWind'

// Split components before filtering. This also works on WebGL 2 hardware
// without renderable or linearly filtered floating-point colour buffers.
function pack(x:number){
  const fixed=Math.min(255,Math.max(0,(x/windRange+1)*127.5))
  return [Math.floor(fixed),Math.round((fixed%1)*255)]
}
function table(values:Uint8Array,width:number,height:number){
  const texture=new T.DataTexture(values,width,height)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}
function makeWind(){
  const xy=windField(),data=new Uint8Array(xy.length*2)
  for(let i=0;i<xy.length;i+=2){
    const [a,b]=pack(xy[i]),[c,d]=pack(xy[i+1])
    data[2*i]=a;data[2*i+1]=c;data[2*i+2]=b;data[2*i+3]=d
  }
  return table(data,windWidth,windHeight)
}
function latitudeProfile(){
  const n=1440,data=new Uint8Array(n*4)
  for(let i=0;i<n;i++){
    const [a,b]=pack(jet(180*((i+.5)/n-.5)))
    data[4*i]=a;data[4*i+2]=b
  }
  return table(data,1,n)
}

// Compute one inverse flow map per displayed time. Midpoint steps follow
// curved streamlines, even if a frame is skipped, replayed or sought. The
// subsequent volume samples share this integration at all output resolutions.
const flowShader=/* glsl */`
uniform sampler2D wind;
uniform vec2 extent;
uniform float transport;
uniform float speedScale;
varying vec2 chart;
vec2 velocity(vec2 q){
  vec4 v=texture2D(wind,.5+q/(2.*extent));
  return ((v.rg+v.ba/255.)*2.-1.)*speedScale;
}
void main(){
  vec2 start=(chart-.5)*2.*extent;
  vec2 q=start;
  float h=-transport/float(STEPS);
  for(int i=0;i<STEPS;i++){
    q+=h*velocity(q+.5*h*velocity(q));
  }
  vec2 v=clamp(.5+(q-start)/5.6,.0,1.)*255.;
  gl_FragColor=vec4(floor(v)/255.,fract(v));
}`

export class JovianWeather {
  private readonly surface=new T.WebGLRenderTarget(compact?432:648,compact?288:432,{depthBuffer:false})
  private readonly camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private readonly duration={value:0}
  readonly uniforms={
    motion:{value:this.surface.texture},jetsByLat:{value:latitudeProfile()},
    extent:{value:new T.Vector2(...domain)},transport:this.duration,speedScale:{value:windRange}
  }
  private readonly material=new T.ShaderMaterial({
    defines:{STEPS:compact?14:22},
    vertexShader:`varying vec2 chart;
      void main(){chart=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:flowShader,depthTest:false,depthWrite:false,
    uniforms:{
      wind:{value:makeWind()},extent:this.uniforms.extent,
      transport:this.duration,speedScale:this.uniforms.speedScale
    }
  })
  readonly field=new T.Mesh(new T.PlaneGeometry(2,2),this.material)
  private last=NaN
  constructor(){this.field.frustumCulled=false}
  evolve(renderer:T.WebGLRenderer,cue:number){
    if(cue===this.last)return
    this.last=cue
    this.duration.value=weatherTime(cue)
    const prior=renderer.getRenderTarget()
    renderer.setRenderTarget(this.surface)
    renderer.render(this.field,this.camera)
    renderer.setRenderTarget(prior)
  }
  release(){
    this.surface.dispose()
    this.last=NaN
  }
}
