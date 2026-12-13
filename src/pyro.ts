import * as T from 'three'
import { loadMap,canvasMap } from './files'
import { clamp, pulse, rng, smooth, TAU, V } from './math'
import { noiseMap } from './workshop'
import { boosterTime, fairingTime, stageTime } from './ascent'

const noise=noiseMap(366,256)
export function glowTexture(){
  return canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'rgba(255,255,255,1)')
    g.addColorStop(.16,'rgba(255,255,255,.57)')
    g.addColorStop(.38,'rgba(255,255,255,.21)')
    g.addColorStop(.68,'rgba(255,255,255,.052)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
}
let halo:T.Texture|undefined
const plumeVertex=/* glsl */`
  varying vec2 st;
  varying vec3 normalV;
  varying vec3 p;
  uniform float clock;
  uniform sampler2D noiseTex;
  uniform float expansion;
  uniform float lengthScale;
  void main(){
    float d=1.-uv.y;
    st=vec2(uv.x,d);
    vec3 pos=position;
    vec2 w=pos.xz*.031+vec2((d-clock*1.5)*.121,d*.15);
    float f=texture2D(noiseTex,w).r-.5;
    float ring=.046*cos(d*32.)*exp(-d*2.9);
    pos.xz*=2.*(.914+ring+d*expansion+f*d*1.51);
    pos.y=-d*lengthScale;
    vec4 v=modelViewMatrix*vec4(pos,1.);
    p=v.xyz;
    normalV=normalMatrix*normal;
    gl_Position=projectionMatrix*v;
  }`
const plumeFrag=/* glsl */`
  varying vec2 st;
  varying vec3 normalV;
  varying vec3 p;
  uniform float clock;
  uniform sampler2D noiseTex;
  uniform float throttle;
  uniform float vacuum;
  float noise(vec2 v){return texture2D(noiseTex,v*.00390625).r;}
  void main(){
    float d=st.y;
    float view=pow(max(0.,dot(normalize(-p),normalize(normalV))),.72);
    vec2 uv=vec2(st.x*11.,d*8.-clock*17.);
    float n=noise(uv)*.50+noise(uv*2.13+clock*2.)*.31+noise(uv*4.6-clock*2.)*.155+
        noise(uv*11.3)*.065;
    float turb=(n-.49)*.74;
    float diamond=pow(abs(sin(d*15.3+.8+turb*.7)),3.)*(1.-smoothstep(.0,.43,d));
    float hot=1.-d*(1.18+turb)+turb*.74+diamond*.18;
    hot*=.21+.79*view;
    vec3 fire=mix(vec3(1.24,.038,.002),vec3(3.6,.486,.032),smoothstep(.1,.56,hot));
    fire=mix(fire,vec3(5.41,4.471,3.21),smoothstep(.618,.974,hot));
    vec3 exhaust=mix(vec3(.21,.19,.97),vec3(.48,1.11,2.72),smoothstep(.0,.59,hot));
    exhaust+=vec3(2.3,1.85,1.9)*smoothstep(.35,.91,hot);
    vec3 col=mix(fire,exhaust,vacuum);
    float opacity=smoothstep(.13,.86,hot)*(1.-smoothstep(.07,1.,d-.24*turb));
    gl_FragColor=vec4(col,opacity*throttle);
  }`

export class Engine {
  readonly mesh:T.Mesh
  readonly glare:T.Sprite
  private u={
    clock:{value:0},noiseTex:{value:noise},throttle:{value:0},expansion:{value:1},
    lengthScale:{value:18},vacuum:{value:0}
  }
  constructor(group:T.Group,readonly radius:number,readonly length:number,readonly y:number,readonly vacuum=false){
    this.u.vacuum.value=vacuum?1:0
    this.mesh=new T.Mesh(new T.CylinderGeometry(.5,.5,1,72,100,true),new T.ShaderMaterial({
      vertexShader:plumeVertex,fragmentShader:plumeFrag,uniforms:this.u,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending
    }))
    this.mesh.scale.set(radius,1,radius)
    this.mesh.position.y=y
    this.mesh.renderOrder=1
    this.mesh.frustumCulled=false
    this.glare=new T.Sprite(new T.SpriteMaterial({
      map:halo??=glowTexture(),color:vacuum?new T.Color(.42,1.2,2.9):new T.Color(2.7,.79,.13),
      blending:T.AdditiveBlending,depthWrite:false
    }))
    this.glare.position.y=y-radius*1.62
    this.glare.scale.setScalar(radius*(vacuum?8.2:7.7))
    this.glare.renderOrder=3
    group.add(this.mesh,this.glare)
  }
  update(t:number,power:number,altitude=0){
    this.mesh.visible=this.glare.visible=power>.003
    const flicker=.954+.037*Math.cos(t*74)+.039*Math.cos(t*37.071)
    this.u.lengthScale.value=this.length*power*(flicker+.047)
    this.u.clock.value=t
    this.u.expansion.value=(this.vacuum?3.35:.65+altitude*2.54)*power
    this.u.throttle.value=power
    this.glare.material.opacity=flicker*power*(this.vacuum?.31:.449)
  }
}

const smokeV=/* glsl */`
attribute vec4 offset;
attribute vec4 look;
varying vec2 st;
varying vec3 params;
void main(){
  float a=look.x;
  float sa=sin(a),ca=cos(a);
  vec2 xy=mat2(ca,sa,-sa,ca)*position.xy*offset.w;
  st=uv*.499+vec2(mod(look.y,2.),floor(look.y*.5))*.5;
  params=vec3(look.z,look.w,offset.w);
  vec4 p=modelViewMatrix*vec4(offset.xyz,1.);
  gl_Position=projectionMatrix*(p+vec4(xy,0.,0.));
}`
const smokeF=/* glsl */`
uniform sampler2D volume;
uniform float sky;
uniform float twilight;
varying vec2 st;
varying vec3 params;
void main(){
  vec4 l=texture2D(volume,st);
  if(l.a<.002)discard;
  float heat=params.y;
  vec3 smoke=mix(vec3(.031,.038,.056),vec3(.163,.191,.24),sky);
  smoke+=l.g*mix(vec3(.191,.206,.241),vec3(.79,.85,1.),sky);
  smoke+=l.r*mix(vec3(.84,.54,.317),vec3(.64,.78,1.04),sky);
  smoke+=heat*(.45+.72*l.r)*vec3(3.9,.58,.038)*(1.08-l.b*.48);
  smoke=mix(smoke,vec3(.41,.55,.84),sky*.22);
  smoke*=twilight;
  gl_FragColor=vec4(smoke,l.a*params.x);
}`

interface Puff {x:number,y:number,z:number,size:number,a:number,kind:number,alpha:number,heat:number,depth:number}

export class Steam {
  readonly mesh:T.Mesh
  readonly ready:Promise<void>
  private readonly offsets:T.InstancedBufferAttribute
  private readonly look:T.InstancedBufferAttribute
  private readonly geometry=new T.InstancedBufferGeometry()
  private readonly u={volume:{value:null as T.Texture|null},sky:{value:0},twilight:{value:1}}
  private readonly particles:Puff[]=[]
  private i=0
  constructor(parent:T.Group){
    const g=this.geometry
    const plane=new T.PlaneGeometry()
    g.setIndex(plane.index)
    g.setAttribute('position',plane.getAttribute('position'))
    g.setAttribute('uv',plane.getAttribute('uv'))
    this.offsets=new T.InstancedBufferAttribute(new Float32Array(512*4),4).setUsage(T.DynamicDrawUsage)
    this.look=new T.InstancedBufferAttribute(new Float32Array(512*4),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute('offset',this.offsets);g.setAttribute('look',this.look)
    g.instanceCount=0
    this.mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:smokeV,fragmentShader:smokeF,
      uniforms:this.u,transparent:true,depthWrite:false}))
    this.mesh.renderOrder=4
    this.mesh.frustumCulled=false
    parent.add(this.mesh)
    this.ready=loadMap('steam').then(map=>{map.wrapS=T.ClampToEdgeWrapping;this.u.volume.value=map})
  }
  private add(x:number,y:number,z:number,size:number,angle:number,kind:number,alpha:number,heat:number){
    if(alpha<=.001||size<.02)return
    const p=this.particles[this.i]??={x,y,z,size,a:angle,kind,alpha,heat,depth:0}
    Object.assign(p,{x,y,z,size,a:angle,kind,alpha,heat})
    this.i++
  }
  update(t:number,alt:number,rx:number,ry:number){
    this.mesh.visible=t<37||t>boosterTime-.4&&t<fairingTime+2.5
    if(!this.mesh.visible)return
    this.u.sky.value=smooth(9.45,17.9,t)
    this.u.twilight.value=1-smooth(29,44,t)*.61
    this.i=0
    // Each emitter has its own repeatable particle layout. An emitter leaving
    // the shot must not reshuffle the contrail or the clouds still in view.
    if(t<9){
      const rand=rng(17611)
      // Cold boil-off drifting away from the still-attached umbilicals.
      for(let j=0;j<61;j++){
        const age=(t*.298+rand())%1
        const y=[51.4,32.2,22.03][j%3]
        this.add(2.2+age*(3+rand()*8),y-age*(1.9+rand()*3)-alt,1+rand()*2,
          .68+age*(2+rand()*3.55),rand()*2+age,3,.52*pulse(0,.14,.36,1,age)*smooth(7.05,4.96,t),0)
      }
    }
    if(t>3.88&&t<13.5){
      const rand=rng(338206993)
      const f=smooth(4.07,5.19,t)
      for(let j=0;j<161;j++){
        const start=4.14+rand()*2.123,age=Math.max(0,t-start)
        const side=j%2?1:-1,a=rand()*1.83-1.025
        const distance=(7.2+rand()*12.75)*Math.pow(age,.72)
        const r=rand(),height=-4.046+age*(1.99+rand()*2.79)-alt
        const x=side*distance*Math.cos(a),z=distance*Math.sin(a)-1.75+r*6.6
        const heat=f*1.224*Math.exp(-distance*.067)*smooth(34.,0.,alt)
        const scale=(3.1+Math.pow(age,.71)*(5.29+10.43*r))*smooth(0,.38,age)
        const opacity=.835*smooth(0,.27,age)*smooth(12,9.34,t)
        this.add(x,height,z,scale,rand()*2.7+age*.19*side,j%3,opacity,heat)
      }
      for(let j=0;j<40;j++){
        const a=(t*.426+rand())%1
        this.add((rand()-.5)*(13+a*17),-1.27-alt-a*2.22,(rand()-.5)*10+4.9,
          4.91+a*14+rand()*7,rand()*4+a*.32,j%3,f*(1-a)*.834,f*(1-a)*1.072)
      }
    }
    if(t>6.78&&t<37){
      const rand=rng(1007009457)
      for(let i=0;i<76;i++){
        const age=(t*.46+rand())%1
        const x=(rand()-.5)*(5.6+age*14)
        const y=-8-age*157
        this.add(x,y,(rand()-.5)*(2+age*18),4+age*35+rand()*9,rand()+age*.85,i%4,
          pulse(6.78,8.63,21.6,37,t)*pulse(.01,.21,.81,1,age)*.476,.31*(1-age))
      }
      // Near-field wisps remain at fixed heights as the vehicle cuts
      // through the deck. Some pass in front of the lens and some behind.
      if(alt>700&&alt<3550){
        const mist=rng(8164)
        for(let i=0;i<104;i++){
          const a=mist()*TAU,r=32+mist()*118
          const y=950+mist()*2160-alt
          const size=47+mist()*128,angle=mist()*2.1
          const opacity=pulse(-248,-102,139,241,y)*(.155+.205*mist())
          this.add(r*Math.cos(a),y,r*Math.sin(a)*.61-13,size,angle,3,opacity,0)
        }
      }
    }
    if(t>boosterTime-.4){
      for(const [event,y,w] of [[boosterTime-.05,21,5.5],[stageTime,42,2.46],[fairingTime,58,.44]]){
        const age=t-event
        if(age<0||age>2.25)continue
        const rand=rng(17611)
        for(let i=0;i<36;i++){
          const side=i%2?1:-1
          const radius=w+age*(2+8*rand())
          this.add(side*radius,y+age*(rand()-.87)*3.9,(rand()-.5)*radius,1+age*(3+3*rand()),
            rand()*3,3,pulse(0,.12,.27,1.61,age)*.454,.15*smooth(.48,0,age))
        }
      }
    }
    const visible=this.particles.slice(0,this.i)
    for(const p of visible)p.depth=p.z*Math.cos(rx)*Math.cos(ry)+p.y*Math.sin(rx)-p.x*Math.sin(ry)
    visible.sort((a,b)=>a.depth-b.depth)
    visible.forEach((p,j)=>{
      this.offsets.setXYZW(j,p.x,p.y,p.z,p.size)
      this.look.setXYZW(j,p.a,p.kind,p.alpha,p.heat)
    })
    this.offsets.needsUpdate=this.look.needsUpdate=true
    this.geometry.instanceCount=this.i
  }
}

export class Sparks{
  readonly points:T.Points
  private t={value:0}
  constructor(parent:T.Group){
    const r=rng(228)
    const p=[],life=[]
    for(let i=0;i<1670;i++){
      const a=r()*TAU
      const vel=3+r()*19
      p.push(vel*Math.sin(a),-7+r()*15,vel*Math.cos(a))
      life.push(r(),r(),r())
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('life',new T.Float32BufferAttribute(life,3))
    const mat=new T.ShaderMaterial({
      uniforms:{time:this.t},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`attribute vec3 life; uniform float time;varying float glow;
        void main(){float age=fract(time*1.12+life.x);
        vec3 p=position*age;p.y-=7.*age*age+.3;p.x+=9.*(life.z-.5);
        vec4 pos=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*pos;gl_PointSize=clamp(92./-pos.z,1.,4.)*(life.y+.58);
        glow=(1.-age)*smoothstep(3.88,4.53,time)*(1.-smoothstep(5.85,7.66,time));}`,
      fragmentShader:`varying float glow;void main(){gl_FragColor=vec4(4.,1.5,.27,1.)*glow;}`
    })
    this.points=new T.Points(geo,mat)
    this.points.renderOrder=6;this.points.frustumCulled=false
    parent.add(this.points)
  }
  update(t:number){this.points.visible=t>3.85&&t<7.77;this.t.value=t}
}
