import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { loadMap } from './files'
import { rad, rng, smooth, TAU, V, halfH } from './math'
import { noiseMap } from './workshop'
import vert from './shaders/world.vert.glsl?raw'

const plasma=/* glsl */`
uniform sampler2D grain;
uniform float epoch;
varying vec3 local;
varying vec3 normalV;
varying vec3 pos;
// Smooth 3-D noise from a periodic 2-D table, with continuous z interpolation.
float field(vec3 p){
  vec3 g=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 a=g.xy+f.xy+vec2(19.,113.)*g.z+.5;
  return mix(texture2D(grain,a/256.,-9.).r,texture2D(grain,(a+vec2(19.,113.))/256.,-9.).r,f.z);
}
float granular(vec3 p){
  return .54*field(p)+.273*field(p*2.04+13.)+.14*field(p*4.11+3.)+.065*field(p*8.19);
}
`
const surface=plasma+/* glsl */`
uniform sampler2D solarMap;
varying vec2 coord;
void main(){
  float t=epoch*.091;
  vec3 q=normalize(local);
  float mu=clamp(dot(normalize(normalV),normalize(-pos)),.0,1.);
  vec3 twist=vec3(field(q*18.+vec3(t,0.,0.)),field(q*19.+vec3(1.,t,2.)),field(q*18.-vec3(1.,4.,t)))-.5;
  float swirl=granular(q*38.+3.49*twist+t);
  float cells=granular(q*226.+twist*7.34-t*2.);
  vec2 uv=coord+.006*twist.xy+.002*swirl;
  vec3 base=texture2D(solarMap,uv).rgb;
  float topology=.83*base.g+.43*base.r+.17*base.b;
  float convection=topology+.73*swirl+1.14*cells-.92;
  float h=clamp(convection*.842,.0,1.5);
  vec3 fire=mix(vec3(.41,.02,.003),vec3(1.71,.235,.014),smoothstep(.0,.691,h));
  fire=mix(fire,vec3(2.71,.73,.034),smoothstep(.61,1.01,h));
  fire+=vec3(2.75,1.58,.52)*smoothstep(.99,1.49,h);
  fire*=.43+.61*pow(mu,.66);
  fire+=vec3(1.038,.225,.037)*pow(1.-mu,5.)*(.35+swirl);
  gl_FragColor=vec4(fire,1.);
}`
const corona=plasma+/* glsl */`
void main(){
  vec3 view=normalize(-pos);
  vec3 n=normalize(normalV);
  vec3 b=n-view*dot(n,view);
  float h=max(0.,length(b)*1.71-1.);
  vec3 ray=normalize(b);
  float t=epoch*.128;
  float plume=granular(ray*21.+vec3(.32*t,-h*3.,-t*.16));
  float tail=granular(ray*74.+vec3(0.,h*6.-t,1.75*t));
  float torch=granular(ray*112.+plume*3.+vec3(h*14.-t,h*12.,t*.6));
  float line=smoothstep(.27,.89,torch)*smoothstep(.31,.84,plume);
  float radiation=exp(-h*6.1)*pow(plume,.84)*(.58+.92*tail);
  float jet=exp(-h*(19.-14.*plume))*line;
  vec3 glow=vec3(1.,.293,.074)*radiation*.389;
  glow+=vec3(2.,.269,.011)*(jet+.68*exp(-h*61.)*(tail+.91*torch));
  glow+=vec3(1.2,.74,.24)*exp(-h*201.);
  gl_FragColor=vec4(glow*(1.-smoothstep(.34,.69,h)),1.);
}`
const ribbon=plasma+/* glsl */`
varying vec2 coord;
#ifdef DISTANT
uniform float detail;
#endif
void main(){
 float h=length(local)-1.;
 vec3 q=local*221.+vec3(0.,epoch*.41,-epoch*.35);
 float plasma=field(q*.165)+field(q)*.496;
 float p=.41+.63*pow(abs(sin(coord.x*11.+epoch*.42+local.x*5.)),2.);
 float l=smoothstep(.21,1.213,plasma)*p*(1.-smoothstep(.067,.224,h));
 #ifdef DISTANT
   l*=detail*1.64*smoothstep(.009,.052,h);
 #endif
 gl_FragColor=vec4(vec3(2.88,.362,.014)*l,1.);
}`

function prominences(wide=false){
  const matrices:T.BufferGeometry[]=[]
  const r=rng(703)
  for(let i=0;i<(wide?31:54);i++){
    const azimuth=TAU*r()
    const dir=V(Math.cos(azimuth),Math.sin(azimuth),(r()-.5)*1.25).normalize()
    const along=V(-dir.y,dir.x,.32*(r()-.5)).normalize()
    const sz=wide?.043+Math.pow(r(),2)*.126:.024+Math.pow(r(),3)*.174
    for(let j=0;j<(wide?3:5);j++){
      const arc:T.Vector3[]=[]
      const amp=sz*(.63+.42*r())
      const k=j*1.61
      for(let a=0;a<=18;a++){
        const u=a/18,theta=Math.PI*u
        const point=dir.clone().addScaledVector(along,sz*(Math.cos(theta)*.736+.041*Math.sin(u*13.+k)))
        const turbulence=.041*Math.sin(14*u+k)+.023*Math.sin(6*u)
        point.normalize().multiplyScalar(.995+amp*(Math.sin(theta)+turbulence))
        point.z+=.018*Math.sin(theta*(4+r())+k)
        arc.push(point)
      }
      const thickness=wide?.0027+sz*.014*r():.00088+sz*.008*r()
      matrices.push(new T.TubeGeometry(new T.CatmullRomCurve3(arc),wide?20:43,thickness,4))
    }
  }
  return mergeGeometries(matrices)
}

export class Solar {
  readonly group=new T.Group()
  private map?:Promise<void>
  get resident(){return !!this.map}
  get loaded(){return !!this.u.solarMap.value}
  get ready(){return this.map??=loadMap('sun').then(map=>{this.u.solarMap.value=map})}
  readonly u={epoch:{value:0},solarMap:{value:null as T.Texture|null},grain:{value:noiseMap(844,256)}}
  constructor(scene:T.Scene){
    const sun=new T.Mesh(new T.SphereGeometry(1,202,118),new T.ShaderMaterial({
      uniforms:this.u,vertexShader:vert,fragmentShader:surface
    }))
    const atmosphere=new T.Mesh(new T.SphereGeometry(1.71,156,80),new T.ShaderMaterial({
      uniforms:this.u,vertexShader:vert,fragmentShader:corona,
      blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.BackSide
    }))
    const loops=new T.Mesh(prominences(),new T.ShaderMaterial({
      uniforms:this.u,vertexShader:vert,fragmentShader:ribbon,depthWrite:false,
      blending:T.AdditiveBlending,transparent:true
    }))
    this.group.add(sun,atmosphere,loops)
    this.group.scale.setScalar(970)
    scene.add(this.group)
    this.group.visible=false
  }
  pose(ar:number,t:number,x:number,y:number,d:number,spin:number,tilt:number,roll:number){
    this.group.visible=d>.0003
    const depth=970*Math.hypot(1,1/(d*halfH))
    const scale=Math.min(1,40000/depth)
    this.group.scale.setScalar(970*scale)
    this.group.position.set(x*ar*2*halfH,y*2*halfH,-1).normalize().multiplyScalar(depth*scale)
    this.group.rotation.set(rad*tilt,rad*spin,rad*roll,'ZXY')
    this.u.epoch.value=t
  }
  releaseMaps(){
    this.group.visible=false
    this.u.solarMap.value?.dispose()
    this.u.solarMap.value=null
    this.map=undefined
  }
}

// A compact, separately exposed Sun for the wide shot. Do not reload the
// full flyby texture or its sub-kilometre detail for a ~160 px photosphere.
const photosphere=plasma+/* glsl */`
uniform sampler2D solarMap;
uniform float detail;
uniform float activity;
varying vec2 coord;
void main(){
  vec3 q=normalize(local);
  float mu=clamp(dot(normalize(normalV),normalize(-pos)),.0,1.);
  float s=epoch*.101;
  float flow=field(q*8.+s);
  float convection=field(q*27.+1.46*flow-s);
  float grainSize=fwidth(q.x)+fwidth(q.y)+fwidth(q.z);
  float cells=mix(.5,field(q*67.+convection+.5*s),1.-smoothstep(.013,.056,grainSize));
  vec2 uv=coord+.009*vec2(flow,convection);
  vec3 base=texture2D(solarMap,uv,-.47).rgb;
  float contrast=base.g-texture2D(solarMap,uv,1.91).g;
  float intensity=clamp((base.g-.5)*1.76+contrast*.93+.58*(cells-.5)+.51*(convection-.5)+.23*(flow-.5),-.68,.67);
  // A phone can still resolve large active regions on a ~40 px disc.
  // Keep those moving while filtering out undersampled granulation.
  float broad=(base.g-.5)*1.34+.49*(flow-.5)+.23*contrast;
  float heat=mix(activity*clamp(broad,-.49,.48),intensity,detail);
  vec3 disc=vec3(3.54,1.38,.462)*(.28+.72*pow(mu,.86));
  disc*=1.+heat*vec3(.58,.91,1.06);
  disc+=vec3(.51,.089,.008)*pow(1.-mu,3.);
  gl_FragColor=vec4(disc,1.);
}`

const streamers=plasma+/* glsl */`
uniform float detail;
void main(){
  vec3 view=normalize(-pos);
  vec3 n=normalize(normalV);
  vec3 plane=n-view*dot(n,view);
  float height=max(.0,length(plane)*3.6-1.);
  vec3 dir=normalize(plane);
  float t=epoch*.051;
  float loop=field(dir*8.+vec3(t*.21,height,-t*.29));
  float pole=1.-abs(dir.y);
  float plume=field(dir*19.3+vec3(t*.67,height*3.142+2.*loop,t*.38));
  float warp=field(dir*49.+plume*1.38+height*4.-t);
  float w=clamp(detail*(1.-smoothstep(.021,.144,fwidth(dir.x)+fwidth(dir.y))),0.,1.);
  float thread=field(dir*142.+warp+height*7.-t*.92);
  float ray=mix(.48,.21*loop+.41*plume+.25*warp+.24*thread,w);
  float dust=exp(-height*(2.98-pole*1.14))*pow(ray,3.);
  float jet=exp(-height*(17.-11.*ray))*(.49+1.73*ray*ray);
  float limb=exp(-height*41.)*(.74+.5*ray);
  vec3 c=vec3(.422,.208,.114)*dust+vec3(.328,.078,.012)*jet+vec3(1.25,.31,.042)*limb;
  c+=vec3(.088,.037,.012)*exp(-height*1.65);
  gl_FragColor=vec4(c*(1.-smoothstep(1.28,2.59,height)),1.);
}`

export class DistantSun {
  readonly root=new T.Group()
  private readonly u={epoch:{value:0},solarMap:{value:null as T.Texture|null},grain:{value:noiseMap(844,256)},
    detail:{value:1},activity:{value:1}}
  readonly ready=loadMap('sun',false,1024).then(map=>this.u.solarMap.value=map)
  constructor(radius:number){
    const uniforms=this.u
    const core=new T.Mesh(new T.SphereGeometry(1,128,72),
      new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:photosphere}))
    const wind=new T.Mesh(new T.SphereGeometry(3.6,96,54),new T.ShaderMaterial({
      uniforms,vertexShader:vert,fragmentShader:streamers,transparent:true,
      side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false
    }))
    const arcs=new T.Mesh(prominences(true),new T.ShaderMaterial({
      uniforms,defines:{DISTANT:1},vertexShader:vert,fragmentShader:ribbon,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }))
    core.name='photosphere'
    wind.name='corona'
    arcs.name='prominences'
    wind.renderOrder=-80
    arcs.renderOrder=-79
    this.root.name='sun'
    this.root.scale.setScalar(radius)
    this.root.add(core,wind,arcs)
  }
  update(t:number,pixels:number){
    this.u.epoch.value=t-487
    this.u.detail.value=smooth(7,63,pixels)
    this.u.activity.value=smooth(5,27,pixels)
    this.root.rotation.set(.52,1.22+(t-487)*.009,.22)
  }
}
