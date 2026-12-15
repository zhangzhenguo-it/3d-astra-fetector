import * as T from 'three'
import {sightlines,skyOffset} from './archesCatalogue.ts'
import {rng,TAU,V} from './math.ts'
import {strip} from './nebula'
import {compact} from './files'
import diffraction from './shaders/diffraction.glsl?raw'
import point from './shaders/archesPoints.vert.glsl?raw'
import bright from './shaders/archesBright.vert.glsl?raw'
import rays from './shaders/archesBright.frag.glsl?raw'

type Uniforms=Record<string,T.IUniform>
type Work=(()=>void)[]
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const light=/*glsl*/`
  uniform mat3 sensor;
  uniform vec3 eye;
  uniform vec2 resolution;
  uniform float age,zoom,level,localLight,redness;
  attribute vec4 spectrum;
  varying vec3 energy;
  vec3 spectral(float h){
    vec3 middle=vec3(1.,.864,.664);
    return h<.44?mix(vec3(1.,.23,.068),middle,smoothstep(.0,.44,h)):
      mix(middle,vec3(.258,.527,1.),smoothstep(.44,1.,h));
  }
  vec4 frame(vec3 ray){
    vec4 p=projectionMatrix*vec4(normalize(ray)*53000.,1.);
    p.xy*=zoom;
    return p;
  }`

// Anchor the most luminous group to observed directions. The line-of-
// sight placement is illustrative. A handful straddle the flight path
// to make the rapid, opposite motions of the closest stars legible.
const depth:Record<number,number>={1:.023,3:.89,4:-.42,5:1.14,6:.37,7:-.69,8:-.064,9:-.74,
  10:-.28,12:.72,13:.321,14:1.34,16:.24,17:.44,23:1.69,41:2.59,44:1.95,48:.79}
const random=rng(501328)
export const massive=sightlines.map(([id,x,y,mag,kind])=>{
  const r=Math.hypot(x,y-4.5)
  const z=depth[id]??((random()+random()-1)*(.91+r*.092))
  const pos=skyOffset(x,y,id===2?-.34:z)
  const power=(mag?10**(-.181*(mag-10.4)):kind===3?.71:.36)
  return {id,pos,kind,power}
})

// The measured directions above are only part of the O-star census.
// Add fainter O stars through the same 3D halo as the other synthetic
// members. No catalog number or measured depth is assigned to them.
for(let i=0;i<12;i++){
  const az=TAU*random(),z=random()*2-1,s=Math.sqrt(1-z*z)
  const pos=V(s*Math.cos(az),s*Math.sin(az),z).multiplyScalar(.85+1.7*random())
  pos.y+=.52
  massive.push({id:0,pos,kind:1,power:.087+.14*random()})
}

// A mass-segregated core with a longer, slightly flattened outer halo.
// Sample the analytic Plummer CDF truncated at the selected radius.
// The count illustrates the Hubble density comparison, not a census.
export const coreSamples=104000,haloSamples=14700
function field(u:Uniforms,queue:Work,bulge:boolean){
  const n=bulge?(compact?57000:134000):coreSamples+haloSamples
  const rand=rng(bulge?25884:413988),xyz=new Float32Array(n*3),data=new Float32Array(n*4)
  for(let start=0;start<n;start+=4096)queue.push(()=>{
    const end=Math.min(start+4096,n)
    for(let i=start;i<end;i++){
      const az=TAU*rand(),h=rand()*2-1,s=Math.sqrt(1-h*h),x=s*Math.cos(az),y=s*Math.sin(az)
      const m=rand()**6
      if(bulge){
        const r=28+rand()**.7*609
        // A tilted ridge of old stars deep in the central molecular zone.
        const spread=.085+.92*rand()**3
        xyz[3*i]=r*(.933*x+.36*y*spread)
        xyz[3*i+1]=r*(.933*y*spread-.36*x)
        xyz[3*i+2]=r*h-42
        data[4*i]=.096+rand()*.61
      }else{
        const halo=(i*173)%n>=coreSamples
        const a=halo?2.79:1.52-m*.76,limit=halo?9.8:4.21
        const r=a/Math.sqrt((1+(a/limit)**2)/Math.max(.000001,rand())**(2/3)-1)
        xyz[3*i]=r*x
        xyz[3*i+1]=.515+r*(.91*y-.074*x)
        xyz[3*i+2]=r*h
        data[4*i]=.105+.63*rand()+.252*m
      }
      data[i*4+1]=m
      data[i*4+2]=rand()
      data[i*4+3]=rand()
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('spectrum',new T.BufferAttribute(data,4))
  const mat=new T.ShaderMaterial({...additive,uniforms:u,defines:bulge?{BULGE:1}:{},
    vertexShader:light+point,fragmentShader:`
      varying vec3 energy;
      varying vec4 response;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float intensity=dot(response.zw,exp(-dot(p,p)*response.xy));
        gl_FragColor=vec4(energy*intensity,1.);
      }`})
  const stars=new T.Points(g,mat)
  stars.frustumCulled=false
  stars.renderOrder=bulge?-1870:-1750
  stars.name=bulge?'Galactic centre • background giants':'Arches • young stellar population'
  return stars
}

// Finite angular support for bright members. Diffraction spikes stay
// continuous when a star goes past the edge of the film gate.
function lights(u:Uniforms){
  const rand=rng(110554),xyz:number[]=[],data:number[]=[]
  for(const {id,pos,kind,power} of massive){
    if(id===2)continue // both components of F2 have their own optics
    xyz.push(pos.x,pos.y,pos.z)
    data.push(.812+rand()*.178,power,rand(),kind)
  }
  // Intermediate-mass members with enough flux to leave a halo.
  for(let i=0;i<760;i++){
    const z=rand()*2-1,a=TAU*rand(),s=Math.sqrt(1-z*z)
    const d=.72/Math.sqrt(1.01/rand()**(2/3)-1)
    const p=V(s*Math.cos(a),.91*s*Math.sin(a),z).multiplyScalar(d)
    xyz.push(p.x,p.y+.53,p.z)
    data.push(.42+.56*rand(),.018+rand()**3*.079,rand(),0)
  }
  const g=strip(1)
  g.instanceCount=xyz.length/3
  g.setAttribute('origin',new T.InstancedBufferAttribute(Float32Array.from(xyz),3))
  g.setAttribute('spectrum',new T.InstancedBufferAttribute(Float32Array.from(data),4))
  const stars=new T.Mesh(g,new T.ShaderMaterial({...additive,uniforms:u,
    vertexShader:light+bright,fragmentShader:diffraction+rays}))
  stars.name='Arches • O stars and WNh winds'
  stars.frustumCulled=false
  stars.renderOrder=-1670
  return stars
}
export function population(u:Uniforms,queue:Work){
  return {bulge:field(u,queue,true),members:field(u,queue,false),bright:lights(u)}
}
