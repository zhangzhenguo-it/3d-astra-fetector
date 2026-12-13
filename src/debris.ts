import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { compact,loadMap } from './files'
import { beltTime } from './voyage'
import { placement, beltSpeed, farRange, beltApproach } from './belt'
import { rng, TAU, V, smooth, pulse } from './math'

export function rock(seed:number,detail:number){
  const r=rng(seed)
  const base=new T.IcosahedronGeometry(1,detail)
  base.deleteAttribute('normal');base.deleteAttribute('uv')
  const shape=mergeVertices(base,.00002)
  const p=shape.getAttribute('position')
  const a=.61+r()*.49,b=.62+r()*.61
  const craters=Array.from({length:8},()=>({center:V(r()-.5,r()-.5,r()-.5).normalize(),radius:.08+r()*.41}))
  const q=V()
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i)
    const {x,y,z}=q
    let radius=1+.114*Math.sin(x*4.27+z*2.1+seed)*Math.cos(y*3.147+seed)
      +.109*Math.cos(y*4.1+x*5.2+seed*.31)+.07*(r()-.5)
    for(const crater of craters){
      const f=q.distanceTo(crater.center)/crater.radius
      radius+=crater.radius*(.113*Math.exp(-Math.pow((f-.946)/.124,2))-.32*Math.exp(-f*f*3.095))
    }
    p.setXYZ(i,x*radius,y*radius*a,z*radius*b)
  }
  shape.computeVertexNormals()
  return shape
}

const rockVert=/* glsl */`
attribute vec4 seed;
attribute vec3 hue;
attribute vec4 path;
uniform bool mainBelt;
uniform float progress;
uniform float epoch;
uniform float band;
uniform float scale;
uniform float ice;
uniform float plane;
uniform float rotationZ;
varying vec3 p;
varying vec3 n;
varying vec3 world;
varying vec3 color;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  float z,extent,signal=1.;
  vec3 offset;
  if(mainBelt){
    z=(path.z-progress)*SPEED;
    float reach=RANGE*(.79+.21*hue.y);
    if(z<=3.||z>=reach){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    // A distant silhouette first catches light. Its apparent size and
    // lateral velocity then grow by perspective alone, at different times.
    signal=1.-smoothstep(540.+280.*hue.z,reach,z);
    extent=path.w;
    offset=vec3(path.xy,-z);
    offset.x+=2.6*sin(epoch*.13+seed.x*.1);
    offset.y+=2.3*cos(epoch*.16+seed.y*.07)+z*.035;
  }else{
    z=mod(seed.z-progress,1360.);
    float fade=smoothstep(10.,62.,z)*(1.-smoothstep(1180.,1359.,z))*scale;
    extent=seed.w*fade;
    offset=vec3(seed.x,seed.y*band+plane,-z);
    offset.y+=sin(epoch*.16+seed.x*.1)*(1.1+z*.008)*band;
    offset.x+=cos(epoch*.268+seed.y*.01)*2.66*band;
  }
  offset.xy=rotate(rotationZ)*offset.xy;
  mat2 r=rotate(epoch*(.1+.24*hue.r)+seed.x);
  mat2 r2=rotate(epoch*(.16-.29*hue.g)+seed.y);
  vec3 point=position;
  n=normal;
  point.xz=r*point.xz;n.xz=r*n.xz;
  point.yz=r2*point.yz;n.yz=r2*n.yz;
  world=offset+point*extent;
  p=position;
  color=mix(vec3(.962,.886,.79),vec3(.686,.827,1.),ice)*(.47+vec3(hue.x)*.38+hue*.043);
  color*=signal*(1.-smoothstep(360.,1360.,z)*.37);
  gl_Position=projectionMatrix*vec4(world,1.);
}`
const rockFrag=/* glsl */`
uniform sampler2D surface;
uniform vec3 light;
uniform float ice;
varying vec3 p;
varying vec3 n;
varying vec3 world;
varying vec3 color;
float texel(vec3 pt,vec3 w){
  return texture2D(surface,pt.xy).g*w.z+texture2D(surface,pt.zy).g*w.x+texture2D(surface,pt.xz).g*w.y;
}
void main(){
  vec3 N=normalize(n),V=normalize(-world);
  vec3 w=pow(abs(p)+.003,vec3(3.));
  w/=max(dot(w,vec3(1.)),.001);
  float material=texel(p*.361+.5,w)*1.56+texel(p*1.8+.3,w)*.43-.37;
  float relief=clamp((dFdx(material)-dFdy(material))*1.28,-.36,.36);
  float nl=max(0.,dot(light,N)+relief*.7);
  float rim=pow(1.-clamp(dot(V,N),.0,1.),3.);
  vec3 lightColor=vec3(1.09,.96,.86)*(nl+.12*rim*nl)*(.51+ice*.62)+vec3(.011,.016,.036);
  gl_FragColor=vec4(color*lightColor*pow(max(.01,material),2.08)+vec3(.00052,.001,.002),1.);
}`

export class Debris {
  readonly group=new T.Group()
  readonly u={
    surface:{value:null as T.Texture|null},progress:{value:0},epoch:{value:0},
    mainBelt:{value:false},band:{value:1},scale:{value:1},ice:{value:0},plane:{value:0},rotationZ:{value:0},
    light:{value:V(-.6,.3,.4).normalize()}
  }
  readonly ready:Promise<void>
  constructor(scene:T.Scene){
    const rand=rng(10544)
    const material=new T.ShaderMaterial({uniforms:this.u,vertexShader:rockVert,fragmentShader:rockFrag,
      defines:{SPEED:beltSpeed.toFixed(1),RANGE:farRange.toFixed(1)}})
    for(let i=0;i<9;i++){
      const big=i<5
      const source=rock((i+1)*1455,big?7:2)
      const geo=new T.InstancedBufferGeometry()
      geo.setIndex(source.index);geo.setAttribute('position',source.getAttribute('position'));geo.setAttribute('normal',source.getAttribute('normal'))
      const n=big?(compact?21:41):(compact?130:272)
      const seed=[],hue=[],paths=[]
      for(let j=0;j<n;j++){
        const a=rand()*TAU
        const dx=16+Math.pow(rand(),1.41)*591
        let x=Math.cos(a)*dx
        const y=Math.sin(a)*dx*.48
        if(Math.abs(x)<14)x=(x<0?-1:1)*(14+rand()*6)
        const size=big?Math.min(1.91+Math.pow(rand(),4.06)*17,Math.abs(x)*.24):.27+Math.pow(rand(),2)*2.94
        const depth=rand()*1360
        seed.push(x,y,depth,size)
        paths.push(...placement(i,j,x,y,depth,size))
        hue.push(rand(),rand(),rand())
      }
      geo.setAttribute('path',new T.InstancedBufferAttribute(new Float32Array(paths),4))
      geo.setAttribute('seed',new T.InstancedBufferAttribute(new T.Float32BufferAttribute(seed,4).array,4))
      geo.setAttribute('hue',new T.InstancedBufferAttribute(new T.Float32BufferAttribute(hue,3).array,3))
      geo.instanceCount=n
      const mesh=new T.Mesh(geo,material)
      mesh.frustumCulled=false
      this.group.add(mesh)
    }
    scene.add(this.group)
    this.group.visible=false
    this.ready=loadMap('mercury').then(tex=>{
      tex.wrapT=T.RepeatWrapping
      this.u.surface.value=tex
    })
  }
  update(t:number,sec:number){
    const main=sec>=beltApproach&&t<230
    const rings=pulse(299.72,305.88,307.23,310.43,t)
    const belt=pulse(426,435,449.52,460.4,t)
    const u=this.u
    u.mainBelt.value=main
    u.scale.value=main?1:rings*.56+belt*.49
    this.group.visible=u.scale.value>.001
    if(!this.group.visible)return
    const plane=t>285&&t<320
    u.progress.value=main?sec-beltTime:t*(plane?85:36)
    u.band.value=plane?.089:t>410?.813:.937
    u.epoch.value=main?sec:t
    u.rotationZ.value=main?-.15+.19*smooth(beltTime-12,beltTime+26,sec):plane?-.107:Math.sin(t*.17)*.165
    u.ice.value=t>410?.796:plane?1:0
    u.plane.value=plane?(t-306.18)*24:Math.sin(t*.21)*16
    u.light.value.set(t>412?.86:-.81,.342,plane?-.2:.27).normalize()
  }
  dispose(){
    this.group.removeFromParent()
    for(const c of this.group.children)(c as T.Mesh).geometry.dispose()
    ;((this.group.children[0] as T.Mesh).material as T.Material).dispose()
    this.u.surface.value?.dispose()
  }
}

// Nearby grains are drawn in perspective. Their apparent speed comes from
// the changing depth of each grain; distant field stars stay pin-sharp.
export class Parallax {
  readonly mesh:T.Mesh
  readonly u={time:{value:0},level:{value:0},size:{value:0},cold:{value:0},focus:{value:new T.Vector2()}}
  constructor(scene:T.Scene){
    const r=rng(25675)
    const plane=new T.PlaneGeometry()
    const geo=new T.InstancedBufferGeometry()
    geo.setIndex(plane.index)
    geo.setAttribute('position',plane.getAttribute('position'))
    geo.setAttribute('uv',plane.getAttribute('uv'))
    const values=[]
    for(let i=0;i<1354;i++){
      const a=r()*TAU,b=.055+r()*.906
      values.push(Math.sin(a)*b,Math.cos(a)*b,r(),r())
    }
    geo.instanceCount=values.length/4
    geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(values),4))
    const m=new T.ShaderMaterial({
      uniforms:this.u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:/* glsl */`
      attribute vec4 seed;
      uniform float time;
      uniform float level;
      uniform float size;
      uniform vec2 focus;
      varying vec2 st;
      varying float bright;
      void main(){
        st=uv;
        float z=fract(seed.z-time*(.116+.061*seed.w));
        float dim=smoothstep(0.,.081,z)*(1.-smoothstep(.73,1.,z));
        bright=dim*level*pow(seed.w,2.)*.37;
        vec2 dir=normalize(seed.xy);
        vec2 point=seed.xy+focus*z;
        point+=dir*(.0022+.00066/(z+.01))*position.x*level;
        point+=vec2(-dir.y,dir.x)*position.y*size*(.26+.74*z);
        gl_Position=projectionMatrix*vec4(vec3(point,-z)*197.,1.);
      }`,
      fragmentShader:/* glsl */`
      varying float bright;
      varying vec2 st;
      uniform float cold;
      void main(){
        float l=sin(3.14159*st.y)*(1.-abs(st.x*2.-1.));
        gl_FragColor=vec4(mix(vec3(1.,.814,.58),vec3(.42,.74,1.),cold)*bright*l,1.);
      }`
    })
    this.mesh=new T.Mesh(geo,m)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=-120
    scene.add(this.mesh)
  }
  update(t:number,impulse:number,height:number,elapsed=t,cruise=0){
    this.u.focus.value.set(0,0)
    this.u.time.value=elapsed
    this.u.size.value=Math.max(.0011,1.85/height)
    this.u.cold.value=.34+.6*smooth(320,485,t)
    this.u.level.value=.67*impulse+.64*cruise+.41*pulse(185,189,191,199,t)+.36*pulse(299,305,309,314,t)+.69*pulse(444,462,474,481,t)
    this.mesh.visible=this.u.level.value>.001
  }
}
