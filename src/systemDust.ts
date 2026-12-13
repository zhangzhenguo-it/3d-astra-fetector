import * as T from 'three'
import { members,systemScale } from './lookback'
import { V,rng,TAU,halfH,smooth } from './math'
import { rock } from './debris'
import { compact } from './files'
import { noiseMap } from './workshop'
import zodiac from './shaders/zodiac.frag.glsl?raw'

// One depth-tested ribbon per orbit, batched into a single draw. The
// projected tangent gives the same subpixel profile at every inclination.
function paths(){
  const positions=[],directions=[],params=[],indices=[]
  for(const {path,position,range,radius} of members){
    if(!path)continue
    const first=positions.length/3
    for(let j=0,n=path.length;j<n;j++){
      const p=path[j],d=path[(j+1)%n].clone().sub(path[(j+n-1)%n]).normalize()
      const a=first+2*j,b=first+2*((j+1)%n)
      const space=smooth(1.18,2.12,p.distanceTo(position)/radius)
      for(const side of [-1,1]){
        positions.push(p.x,p.y,p.z)
        directions.push(d.x,d.y,d.z)
        params.push(side,range,space)
      }
      indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('tangent3',new T.Float32BufferAttribute(directions,3))
  geo.setAttribute('guide',new T.Float32BufferAttribute(params,3))
  geo.setIndex(indices)
  return geo
}

const pathVertex=/* glsl */`
attribute vec3 tangent3;
attribute vec3 guide;
uniform vec2 pixels;
uniform float fade;
varying vec3 tint;
varying float offset;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  vec3 dir=mat3(modelViewMatrix)*tangent3;
  vec2 tangent=normalize(dir.xy-dir.z*v.xy/v.z);
  vec2 normal=vec2(tangent.y,-tangent.x);
  vec4 clip=projectionMatrix*v;
  float width=clamp(pixels.y/970.,.76,2.28);
  clip.xy+=normal*guide.x*4.5*width*2./pixels*clip.w;
  gl_Position=clip;
  offset=guide.x;
  vec3 tone=mix(vec3(.89,.587,.294),vec3(.346,.565,.814),smoothstep(25.,94.,guide.y));
  vec3 delta=v.xyz-modelViewMatrix[3].xyz;
  float side=dot(normalize(-v.xyz),normalize(delta));
  float opacity=.48+.52*smoothstep(-.93,1.,side);
  tint=tone*(.092*opacity*fade*guide.z);
}`
const pathFragment=/* glsl */`
varying vec3 tint;
varying float offset;
void main(){
  float x=offset*offset;
  float line=exp(-x*81.)+.085*exp(-x*6.8);
  gl_FragColor=vec4(tint*line,1.);
}`

// Two families of belt material plus a diffuse zodiacal component. The
// density tapers in height, with narrow depleted lanes in the main belt.
function belts(){
  const random=rng(8154)
  const spread=()=>random()+random()+random()+random()-2
  const giant=members.find(m=>m.id==='jupiter')!
  const longitude=Math.atan2(giant.position.z,giant.position.x)
  const sample=(outer:boolean,fog:boolean)=>{
    if(!outer&&!fog&&random()<.078){
      const a=longitude+(random()<.5?-1:1)*TAU/6+spread()*.27
      const r=giant.range+spread()*1.79
      return V(r*Math.cos(a),spread()*2.64,r*Math.sin(a))
    }
    const angle=TAU*random()
    const u=random()
    const stream=u<.32?35.26:u<.77?37.48:39.73
    const radius=fog?7+random()**1.48*102:outer?104+9.8*spread():stream+1.29*spread()
    const warp=.024*radius*Math.cos(angle-1.62)*(outer?.76:.34)
    const height=warp+radius*spread()*(fog?.117:outer?.072:.049)*(.34+1.32*random())
    return V(radius*Math.cos(angle),height,radius*Math.sin(angle))
  }
  const points=[],grains=[]
  const count=compact?56000:108000
  for(let i=0;i<count;i++){
    const outer=i>count*.45,fog=i>count*.78
    const p=sample(outer,fog)
    const radius=(.17+random()**3*.642)*(outer?.121:.081)
    const flux=(.027+random()**5*.224)*(fog?.123:outer?.714:1)*(compact?1.31:1.)
    points.push(p.x,p.y,p.z)
    grains.push(radius,flux,random()*.35+(fog?.24:outer?.64:0))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('grain',new T.Float32BufferAttribute(grains,3))
  const matrices:T.Matrix4[]=[]
  const pose=new T.Object3D()
  for(let i=0;i<(compact?780:1860);i++){
    const outer=i%3===0
    const r=(outer?.16:.108)*(.34+1.23*random()**3)
    pose.position.copy(sample(outer,false))
    pose.rotation.set(TAU*random(),TAU*random(),TAU*random())
    pose.scale.set(r,r*(.53+.63*random()),r*(.64+.52*random()))
    pose.updateMatrix()
    matrices.push(pose.matrix.clone())
  }
  return {geo,matrices}
}

const dustVertex=/* glsl */`
attribute vec3 grain;
uniform float fade;
uniform float focal;
varying vec3 tint;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  float radius=grain.x*focal/max(1.,-p.z);
  float spread=clamp(.396+.44*radius,.42,1.89);
  gl_PointSize=6.*spread;
  float coverage=min(1.68,radius*radius/(spread*spread));
  vec3 light=normalize(modelViewMatrix[3].xyz-p.xyz);
  float cosine=dot(normalize(-p.xyz),light);
  float phase=.56+.46*cosine*cosine;
  vec3 colour=mix(vec3(1.,.667,.361),vec3(.442,.67,1.),grain.z);
  tint=colour*grain.y*coverage*phase*fade;
}`
const dustFragment=/* glsl */`
varying vec3 tint;
void main(){
  vec2 q=gl_PointCoord-.5;
  gl_FragColor=vec4(tint*exp(-dot(q,q)*18.),1.);
}`

const rockVertex=/* glsl */`
uniform float focal;
uniform float fade;
varying vec3 shade;
varying float coverage;
void main(){
  vec3 centre=instanceMatrix[3].xyz;
  vec3 point=(instanceMatrix*vec4(position,1.)).xyz;
  vec4 v=modelViewMatrix*vec4(point,1.);
  gl_Position=projectionMatrix*v;
  mat3 basis=mat3(instanceMatrix);
  vec3 n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
  float pixels=length(instanceMatrix[0].xyz)*focal/max(1.,-v.z);
  float lit=max(.0,dot(n,normalize(-point)));
  vec3 surface=mix(vec3(.478,.371,.27),vec3(.331,.467,.61),step(70.,length(centre)));
  float size=smoothstep(.14,.98,pixels);
  shade=surface*(.018+lit*.87);
  coverage=size*fade;
}`
const rockFragment=/* glsl */`
varying vec3 shade;
varying float coverage;
void main(){gl_FragColor=vec4(shade,coverage);}`

const volumeVertex=/* glsl */`
varying vec3 source;
varying vec3 path;
void main(){
  source=-(modelViewMatrix[3].xyz*normalMatrix);
  path=position-source;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

export class SystemDust {
  readonly group=new T.Group()
  private readonly u={pixels:{value:new T.Vector2()},fade:{value:1},focal:{value:1},densityField:{value:noiseMap(22395,256)}}
  constructor(){
    const material=(vertexShader:string,fragmentShader:string)=>new T.ShaderMaterial({
      uniforms:this.u,vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,
      depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending
    })
    const {geo,matrices}=belts()
    const haze=new T.Mesh(new T.SphereGeometry(148,72,42),material(volumeVertex,zodiac))
    haze.material.side=T.BackSide
    haze.name='zodiacal light'
    haze.renderOrder=-92
    const dust=new T.Points(geo,material(dustVertex,dustFragment))
    const lines=new T.Mesh(paths(),material(pathVertex,pathFragment))
    dust.name='zodiacal dust'
    lines.name='osculating orbits'
    dust.renderOrder=-68
    lines.renderOrder=-71
    this.group.add(haze,dust,lines)
    const basalt=material(rockVertex,rockFragment)
    basalt.side=T.FrontSide
    basalt.blending=T.NormalBlending
    const variants=3
    for(let i=0;i<variants;i++){
      const boulders=new T.InstancedMesh(rock(903+i*115,1),basalt,matrices.length/variants)
      for(let j=0;j<boulders.count;j++)boulders.setMatrixAt(j,matrices[j*variants+i])
      boulders.name='belt fragments'
      boulders.renderOrder=-61
      this.group.add(boulders)
    }
  }
  update(resolution:T.Vector2,fade:number){
    this.u.pixels.value.copy(resolution)
    this.u.focal.value=resolution.y*systemScale/(2*halfH)
    this.u.fade.value=fade
    this.group.visible=fade>0
  }
}
