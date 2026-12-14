import { viewport } from './viewport'
import * as T from 'three'
import { noiseMap } from './workshop'
import { pulse,smooth } from './math'
import { DistantSun } from './solar'
import { SystemBodies } from './systemBodies'
import { SystemDust } from './systemDust'
import { solarRadius,systemPose,systemScale,startSystem,endSystem } from './lookback'
import { screenTime,voyagerStart } from './voyage'
import { greetingEnd } from './greetings'
import type { Stage } from './stage'

const windFrag=/* glsl */`
uniform sampler2D noiseTex;
uniform float age;
uniform float aspect;
uniform float strength;
uniform float height;
uniform float back;
varying vec2 v;
float noise(vec2 p){
  vec2 g=floor(p),f=fract(p);
  return texture2D(noiseTex,(g+f*f*(3.-2.*f)+.5)/512.,-5.).r;
}
mat2 rot=mat2(.87,.494,-.494,.87);
float fbm(vec2 a){
  float x=noise(a)*.548;
  a=rot*a*2.09+19.;x+=noise(a)*.261;
  a=rot*a*2.12-7.;x+=noise(a)*.127;
  a=rot*a*2.17+83.;x+=noise(a)*.063;
  return x;
}
void main(){
  vec2 p=(v-.5)*vec2(aspect,1.);
  float t=age*.028;
  vec2 uv=p+vec2(.21*t,.26*height);
  float n=fbm(uv*3.15-vec2(t*.17,.0));
  float m=fbm(uv*5.77+vec2(.0,-t)*.69+n*.61);
  float curl=fbm(uv*10.38+vec2(n,m)*2.3+t*.4);
  float shift=(.31*n+.096*m+.039*curl)-.217;
  float h=p.y+.28*p.x-.486*p.x*p.x+height+shift;
  vec2 strand=vec2(uv.x*2.84+curl*.239,h*71.+m*2.55+n*4.);
  float f=fbm(strand-t*.37);
  float j=fbm(strand*vec2(3.1,5.7)+t+f*3.);
  float skin=exp(-abs(h)*84.)*(.83*f+.63*j);
  float veil=exp(-abs(h)*8.1)*pow(curl+.048,1.4);
  float waves=exp(-abs(h)*24.)*(.27+f*j*2.6);
  float flame=smoothstep(.39,.785,n+sin(p.x*7.+t)*.087+curl*.11);
  vec3 cold=mix(vec3(.006,.063,.18),vec3(.126,.486,.541),curl*flame);
  vec3 warm=vec3(.286,.065,.014)+vec3(.087,.024,.02)*m;
  vec3 color=mix(cold,warm,smoothstep(.16,.56,m+n*.28-.17+p.x*.37));
  vec3 g=color*(veil+waves+.96*skin)*(.43+flame*1.43);
  g+=mix(vec3(.023,.149,.473),vec3(.28,.053,.019),smoothstep(-.12,.23,p.x))*
     pow(m,2.)*exp(-abs(h)*2.61)*.76;
  g+=mix(vec3(.007,.025,.098),vec3(.088,.026,.008),n)*curl*f;
  if(back>.0){
    vec2 k=rot*(p-vec2(.0,.046));
    float b=exp(-abs(k.y+shift*.41)*5.48)*pow(m*.62+curl*.68,2.27);
    g+=vec3(.139,.248,.52)*b*back;
  }
  gl_FragColor=vec4(g*strength,1.);
}`

// The heliopause has no visible wall. Flow and pressure are represented here
// by a backlit, folded sheet of plasma, like a scientific false-colour plate.
class Heliosheath {
  readonly u={age:{value:0},aspect:{value:1},strength:{value:0},height:{value:0},noiseTex:{value:noiseMap(831792)},back:{value:0}}
  readonly sky:T.Mesh
  constructor(scene:T.Scene){
    const m=new T.ShaderMaterial({
      uniforms:this.u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader:windFrag
    })
    this.sky=new T.Mesh(new T.PlaneGeometry(2,2),m)
    this.sky.renderOrder=-2183
    this.sky.frustumCulled=false
    this.sky.visible=false
    scene.add(this.sky)
  }
  update(t:number,ar:number){
    const power=pulse(447.57,456,470.2,478.82,t)
    const after=pulse(500.43,509.74,520,528,t)
    this.u.strength.value=power+after*.209
    this.sky.visible=this.u.strength.value>0
    this.u.aspect.value=ar
    this.u.back.value=after
    this.u.age.value=t-453
    this.u.height.value=-.372+1.119*smooth(453,477.84,t)
  }
}

export class Frontier {
  private loaded=false
  private readonly boundary:Heliosheath
  private readonly system=new T.Group()
  private bodies!:SystemBodies
  private sun!:DistantSun
  private dust!:SystemDust
  private pending?:Promise<void>
  constructor(private readonly stage:Stage){
    this.boundary=new Heliosheath(stage.cinema.scene)
    this.system.name='solar system'
    this.system.visible=false
    this.system.scale.setScalar(systemScale)
    stage.cinema.scene.add(this.system)
  }
  ready(t:number){
    return t<startSystem||t>=endSystem||this.loaded
  }
  async prepare(t:number,sec:number,lookAhead:number){
    // Prime the wide shot before Voyager. If the viewer jumps directly to
    // the record, leave its audio and rendering undisturbed until it ends.
    const early=sec<voyagerStart||sec>=voyagerStart+greetingEnd
    if(this.ready(t)&&!(lookAhead&&early&&t<startSystem))return
    return this.pending??=this.assemble()
  }
  private async assemble(){
    const {cinema,earth}=this.stage
    const yieldFrame=()=>new Promise<void>(done=>setTimeout(done,0))
    await yieldFrame()
    this.sun=new DistantSun(solarRadius)
    this.bodies=new SystemBodies(this.system,earth)
    const upload=(map:T.Texture)=>cinema.queueTexture(this.system,map)
    const textures=Promise.all([this.bodies.prepare(upload),this.sun.ready.then(upload)])
    await yieldFrame()
    this.dust=new SystemDust()
    this.system.add(this.sun.root,this.dust.group)
    // Let the driver link shaders while the survey images are still being
    // decoded. Upload each map when available, even on a direct chapter jump.
    cinema.preflight(this.system)
    await textures
    this.loaded=true
  }
  hide(){this.system.visible=this.boundary.sky.visible=false}
  // The closing dolly reuses the lit dust, without recalling the Sun or
  // any planets left resident by an earlier visit to the Solar System.
  drift(t:number){this.boundary.update(t,this.stage.aspect)}
  update(t:number,sec:number,key:T.Vector3){
    const {stage}=this
    const {aspect,cinema}=stage
    // Retire the plasma on the original clock, before the rendezvous.
    const receding=t>=470&&t<479?Math.min(479,470+sec-screenTime(470)):t
    this.boundary.update(receding,aspect)
    this.system.visible=this.loaded&&t>=startSystem&&t<endSystem
    if(!this.system.visible)return
    const {x,y,origin,rotation,span,visibility,detail}=systemPose(t,aspect,viewport.height)
    this.system.position.copy(origin)
    this.system.rotation.copy(rotation)
    this.bodies.update(t,this.system,cinema.resolution.y)
    this.sun.update(t,cinema.resolution.y*solarRadius/span)
    this.dust.update(cinema.resolution,visibility)
    const lit=pulse(478,482,497,502,t)
    stage.sky.u.skyLight.value*=1-.43*lit
    key.lerp(origin.sub(stage.craft.root.position).normalize(),lit*.94).normalize()
    cinema.flare.set(x,y,visibility*(.086+.24*(1-detail)))
    cinema.glowColor.set(1,.582,.26)
  }
}
