import * as T from 'three'
import {neighbours,stellarOrbits} from './galacticOrbits'
import {windKnots} from './galacticFlows'
import {compact} from './files'
import {blueGroup,windSources,groupAt,type CentreView} from './galacticView'
import {rng,smooth,TAU,V} from './math'
import {strip} from './nebula'
import common from './shaders/centre.glsl?raw'
import nucleus from './shaders/centreNucleus.glsl?raw'
import points from './shaders/centreStars.vert.glsl?raw'
import light from './shaders/centreStars.frag.glsl?raw'
import bright from './shaders/centreBright.vert.glsl?raw'
import rays from './shaders/archesBright.frag.glsl?raw'
import diffraction from './shaders/diffraction.glsl?raw'

// Keep direct and lensed images of each source tied to one spectrum.
export const sLight=[[.92,1.84],[.74,.58],[.84,.38],[.98,.44],[.81,.13]] as const
type Uniforms=Record<string,T.IUniform>
type Work=(()=>void)[]
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
function stars(u:Uniforms,queue:Work){
  const random=rng(8277),n=compact?227000:536000
  const origin=new Float32Array(n*3),spectrum=new Float32Array(n*4)
  // A flattened old population with a cusp, a young central population,
  // and a broader bulge. Draw individual tracers, not an image plane.
  for(let start=0;start<n;start+=4096)queue.push(()=>{
    for(let i=start;i<Math.min(n,start+4096);i++){
      const angle=TAU*random(),z=2*random()-1,t=Math.sqrt(1-z*z)
      const a=t*Math.cos(angle),b=t*Math.sin(angle)
      const bulge=i%5===0
      const p=random(),h=random(),power=random()**7
      let x,y,d
      if(bulge){
        d=59+random()**.67*722
        x=a*d
        y=b*d*(.09+.82*random()**2)+.16*x
      }else{
        // At a few parsecs, rho ~ 1/r² gives nearly uniform dN/dr.
        // Broaden the profile outside, thinning it beyond about 5 pc.
        d=p<.5?.057+15.4*(2*p)**.83:15.46-12.34*Math.log(1-.974*(2*p-1))
        x=a*d
        y=.71*b*d+.145*x
      }
      origin[i*3]=x
      origin[i*3+1]=y
      origin[i*3+2]=z*d
      const hot=(d<4.3&&h>.65)||h>.944
      spectrum[i*4]=hot?.73+random()*.27:.073+random()*.56
      spectrum[i*4+1]=power
      spectrum[i*4+2]=random()
      spectrum[i*4+3]=bulge?0:1
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(origin,3))
  g.setAttribute('spectrum',new T.BufferAttribute(spectrum,4))
  const point=new T.Points(g,new T.ShaderMaterial({...additive,uniforms:u,vertexShader:common+nucleus+points,fragmentShader:light}))
  point.frustumCulled=false
  point.renderOrder=-1890
  point.name='The nuclear star cluster • giants and young stars'
  return point
}

function birth(u:Uniforms){
  const rand=rng(8971),n=compact?6200:12500
  const xyz=new Float32Array(3*n),data=new Float32Array(4*n)
  for(let i=0;i<n;i++){
    const grouped=i%7===0
    const r=grouped?.049+1.66*rand()**2.5:27
    xyz[3*i]=r*(rand()-.5)+(grouped?3.17:0)
    xyz[3*i+1]=.58*r*(rand()-.5)+(grouped?1.37:0)
    xyz[3*i+2]=grouped?31.61+r*(rand()-.5):29+rand()*31
    data[4*i]=rand()
    data[4*i+1]=rand()**6
    data[4*i+2]=rand()
    data[4*i+3]=grouped?4:3
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('spectrum',new T.BufferAttribute(data,4))
  const mesh=new T.Points(g,new T.ShaderMaterial({...additive,uniforms:u,defines:{NURSERY:1},vertexShader:common+points,fragmentShader:light}))
  mesh.frustumCulled=false
  mesh.renderOrder=-1710
  mesh.name='CMZ • foreground stars and a young association'
  return mesh
}
function beacons(u:Uniforms,mode:'nucleus'|'sStars'|'nursery'){
  const tracked=mode==='sStars'
  const random=rng(312099),xyz:number[]=[],data:number[]=[]
  const add=(p:T.Vector3,heat:number,power:number,kind=0)=>{
    xyz.push(p.x,p.y,p.z)
    data.push(heat,power,random(),kind)
  }
  if(tracked){
    for(const [k,m] of sLight)add(V(),k,m,-1)
    // Compress the range of K magnitudes for the long exposure.
    for(const {late,mag} of neighbours)add(V(),late?.27:.73+.23*random(),.33*10**(-.225*(mag-14.4)),-2)
  }else if(mode==='nucleus'){
    for(let j=0;j<(compact?1970:3890);j++){
      const theta=TAU*random(),h=2*random()-1,f=Math.sqrt(1-h*h)
      const r=.27+56*random()**1.04
      const v=V(f*Math.cos(theta),f*Math.sin(theta)*.77,h).multiplyScalar(r)
      v.y+=.16*v.x
      const hot=random()<.16+(r<3.7?.42:0)
      const m=.015+random()**4*.3
      add(v,hot?.7+.3*random():.026+random()*.58,m*(hot?1.6:1))
    }
    // Near-side stars and a little company of wind sources on the
    // outbound side of the red giant. Locations are illustrative.
    for(const [x,y,z,k,m] of [
      [-1.27,.63,22.62,.07,.64],[.357,-.173,19.95,.97,.31],[-.34,.209,17.32,.34,.48],
      [1.06,.7,13.26,.59,.46],[.158,.371,12.39,.903,.16],[-.173,.59,12.16,.61,.21],
      [2.97,1.33,31.62,.81,.65],[3.13,1.4,31.34,.65,.32],[3.69,1.72,30.4,.94,.44],
      [-.87,.36,6.84,.212,.32],[.68,-.61,3.75,.85,.458],[.49,.86,1.72,.8,.33],
      [-1.08,1.45,-.077,.91,.33],[-.947,-.38,-.491,.922,.59],[-.048,-.511,-.154,.91,.31]
    ])add(V(x,y,z),k,m)
    for(let j=0;j<56;j++){
      const p=V(random()-.5,random()-.5,random()-.5).multiplyScalar(j<8?.05:.26).add(blueGroup)
      add(windSources[j]??p,.73+.27*random(),j<3?.72-j*.131:.013+.022*random(),j===1?2:1)
    }
    for(const {source,radius} of windKnots)add(source,.93,.32+2*radius,5)
    // Fainter near-nucleus stars give the S cluster a sense of depth.
    for(let j=0;j<122;j++){
      const a=TAU*random(),z=2*random()-1,f=Math.sqrt(1-z*z)
      const p=V(f*Math.cos(a),f*Math.sin(a),z).multiplyScalar(.023+.217*random())
      add(p,.67+.33*random(),.001+.0055*random()**2)
    }
    // Luminous stars in loose associations. Depth is important here:
    // their members separate as the camera catches up with each group.
    for(const [x,y,z,k,m,r] of [
      [-38,11.9,53,.93,1.26,6.5],[19,-12,61,.35,1.62,3.7],
      [23,10,41,.89,1.21,5.4],[-11,-4.8,36,.37,1.72,4.6],
      [-8.8,3.6,13,.96,1.53,1.34],[7.46,4.52,9,.39,1.28,2.9],
      [3.35,-1.57,16,.91,1.51,1.16],[-3.68,-1.95,9,.17,1.61,1.73],
      [-2.5,1.18,-2,.8,1.44,1.11],[1.06,.724,-1,.63,1.72,1.39],
      [-.77,1.53,5,.31,.67,.69],[6.53,-2.17,-3,.34,.86,1.09]
    ]){
      const centre=V(x,y,z)
      add(centre,k,m,6)
      for(let j=0;j<51;j++){
        const p=V(random()-.5,random()-.5,random()-.5)
        p.y=.68*p.y+.21*p.x
        p.multiplyScalar(r*(.08+2.2*random()**1.87)).add(centre)
        add(p,.73*k+.27*random(),(.008+.162*random()**7)*m,6)
      }
    }
  }else{
    add(V(3.17,1.37,31.61),.83,3.71,3)
    add(V(3.76,1.26,31.35),.91,1.28,3)
    add(V(3.02,1.49,31.72),.53,1.02,3)
    add(V(3.9,1.72,31.09),.79,.53,3)
    add(V(2.6,1.43,31.46),.57,.69,3)
  }
  const g=strip(1)
  g.instanceCount=xyz.length/3
  const positions=new T.InstancedBufferAttribute(Float32Array.from(xyz),3)
  g.setAttribute('origin',positions)
  g.setAttribute('spectrum',new T.InstancedBufferAttribute(Float32Array.from(data),4))
  const mesh=new T.Mesh(g,new T.ShaderMaterial({...additive,uniforms:u,vertexShader:common+nucleus+bright,fragmentShader:diffraction+rays}))
  mesh.name=tracked?stellarOrbits.map(s=>s.name).join(', '):mode==='nursery'?'CMZ • hot stars in the cavity':'Galactic center • resolved bright members'
  mesh.frustumCulled=false
  mesh.renderOrder=tracked?-1450:mode==='nursery'?-1700:-1830
  return {mesh,positions}
}

// A brief exposure on the stellar orbits. Each sample is a past
// position on the same clock; no frame history is needed on a seek.
const steps=42
function starTrails(u:Uniforms){
  const n=steps*stellarOrbits.length,geo=strip(1)
  const start=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
  const end=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
  geo.setAttribute('fromStar',start)
  geo.setAttribute('toStar',end)
  geo.instanceCount=n
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({...additive,uniforms:u,side:T.DoubleSide,
    vertexShader:common+`
      attribute vec4 fromStar,toStar;
      uniform vec3 inner;
      varying vec2 lane;
      void main(){
        vec4 a=frame(fromStar.xyz-inner),b=frame(toStar.xyz-inner);
        vec2 dir=(a.xy/max(.01,a.w)-b.xy/max(.01,b.w))*resolution;
        float l=max(.001,length(dir));
        vec2 across=vec2(dir.y,-dir.x)/l;
        float t=.5+.5*position.y;
        vec4 p=mix(a,b,t);
        float k=clamp(resolution.y*.002,.97,4.5);
        p.xy+=p.w*across*position.x*5.*k/resolution;
        lane=vec2(position.x,mix(fromStar.w,toStar.w,t)*smoothstep(.02,.94,l));
        gl_Position=min(a.w,b.w)>0.?p:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform float timeLapse;
      varying vec2 lane;
      void main(){
        gl_FragColor=vec4(vec3(.257,.515,1.)*timeLapse*lane.y*(exp(-9.*lane.x*lane.x)+.063*exp(-3.5*lane.x*lane.x)),1.);
      }`}))
  mesh.name='Short exposure • Keplerian motion'
  mesh.material.forceSinglePass=true
  mesh.frustumCulled=false
  mesh.renderOrder=-1460
  return {mesh,start,end}
}
export function galacticStars(u:Uniforms,queue:Work){
  const field=stars(u,queue),nursery=birth(u),bright=beacons(u,'nucleus'),infants=beacons(u,'nursery'),group=beacons(u,'sStars'),tails=starTrails(u)
  const atlas=new T.Points(field.geometry,new T.ShaderMaterial({...additive,uniforms:{
    eye:{value:V()},resolution:{value:new T.Vector2(compact?2048:4096,1)},redLight:{value:0},
    level:{value:1},localLight:{value:1}
  },defines:{ATLAS:1},vertexShader:common+points,fragmentShader:light}))
  atlas.frustumCulled=false
  const shells=new T.Scene()
  shells.add(atlas)
  function update(v:CentreView){
    nursery.visible=v.t>=-58&&v.t<163
    infants.mesh.visible=v.t>89&&v.t<158
    const active=v.t>625&&v.t<834||v.t>1173&&v.t<1201
    group.mesh.visible=active
    tails.mesh.visible=active&&v.t<814
    if(!active)return
    v.group.forEach(({position:p},i)=>group.positions.setXYZ(i,p.x,p.y,p.z))
    group.positions.needsUpdate=true
    if(!tails.mesh.visible)return
    let last=v.group
    for(let j=0;j<steps;j++){
      const back=groupAt(v.t-6.37*(j+1)/steps)
      for(let k=0;k<stellarOrbits.length;k++){
        const a=last[k].position,b=back[k].position
        const gain=k===0?1.31:k===4?.116+.84*smooth(782,794,v.t):k<sLight.length?.62:
          .194*(1-.69*smooth(701,725,v.t))
        tails.start.setXYZW(j*stellarOrbits.length+k,a.x,a.y,a.z,gain*(1-j/steps)**1.73)
        tails.end.setXYZW(j*stellarOrbits.length+k,b.x,b.y,b.z,gain*(1-(j+1)/steps)**1.73)
      }
      last=back
    }
    tails.start.needsUpdate=tails.end.needsUpdate=true
  }
  return {shells,field,nursery,infants:infants.mesh,bright:bright.mesh,group:group.mesh,tails:tails.mesh,update}
}
