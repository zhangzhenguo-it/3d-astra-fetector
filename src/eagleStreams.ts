import * as T from 'three'
import {compact} from './files'
import {globules,newborn} from './eagle'
import {rng,TAU} from './math'
import {strip} from './nebula'
import common from './shaders/eagle.glsl?raw'
import feeder from './shaders/infall.vert.glsl?raw'
import arches from './shaders/eagleArcs.vert.glsl?raw'
import ion from './shaders/infall.frag.glsl?raw'
import ejection from './shaders/eagleJet.vert.glsl?raw'
import front from './shaders/eagleJet.frag.glsl?raw'
import finger from './shaders/globule.vert.glsl?raw'
import egg from './shaders/globule.frag.glsl?raw'
import wind from './shaders/eagleWinds.vert.glsl?raw'
import shells from './shaders/eagleWinds.frag.glsl?raw'

function instances(sheet:T.InstancedBufferGeometry,par:number[],color:number[]){
  sheet.setAttribute('path',new T.InstancedBufferAttribute(new Float32Array(par),4))
  sheet.setAttribute('line',new T.InstancedBufferAttribute(new Float32Array(color),4))
  sheet.instanceCount=par.length/4
  return sheet
}

// The small volumes can overlap as we circle the ridge. Sorting the
// small volumes before the draw keeps the dark heads in front of the
// streamers behind them. The camera never enters these volumes.
export function eagleGlobules(uniforms:Record<string,T.IUniform>){
  // Odd vertical subdivision leaves a ring either side of the equator.
  const hull=new T.SphereGeometry(1,24,17)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(hull.index)
  geometry.setAttribute('position',hull.getAttribute('position'))
  hull.dispose()
  const order=globules.slice()
  const heads=new T.InstancedBufferAttribute(new Float32Array(order.length*4),4)
  const profiles=new T.InstancedBufferAttribute(new Float32Array(order.length*3),3)
  geometry.setAttribute('head',heads)
  geometry.setAttribute('profile',profiles)
  geometry.instanceCount=order.length
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:common+finger,fragmentShader:common+egg,
    transparent:true,premultipliedAlpha:true,depthWrite:false
  }))
  mesh.name='Pillar 2 • evaporating gaseous globules'
  mesh.frustumCulled=false
  mesh.renderOrder=-1020
  const previous:typeof order=[]
  function update(eye:T.Vector3,fade:number){
    mesh.visible=fade>.0001&&eye.distanceToSquared(globules[0].head)<60*60
    if(!mesh.visible)return
    order.sort((a,b)=>b.head.distanceToSquared(eye)-a.head.distanceToSquared(eye))
    if(order.every((g,i)=>g===previous[i]))return
    order.forEach((g,i)=>{
      previous[i]=g
      const {head,radius,length,erosion,seed}=g
      heads.setXYZW(i,head.x,head.y,head.z,radius)
      profiles.setXYZ(i,length/radius,erosion,seed)
    })
    heads.needsUpdate=profiles.needsUpdate=true
  }
  return {mesh,update}
}

// Each bundle has a central streamline. Use its exact radius, longitude
// and pulse phase on the photosphere as well as in the ribbon shader.
const seed=rng(6116)
export const magnetosphere=Array.from({length:7},(_,i)=>
  new T.Vector4(i*2.39996,.052+.027*seed(),i%2?1:-1,seed()))
function accretion(funnel:boolean){
  const path:number[]=[],line:number[]=[],random=rng(funnel?4861:6563)
  for(let i=0;i<(funnel?magnetosphere.length:31);i++){
    const az=i*2.39996,s=i%2?1:-1
    const tube=funnel?magnetosphere[i]:null
    const extent=tube?tube.y:4.2*180**random()
    const opening=.19+.83*random(),turn=1.53+3.76*random()
    for(let j=0;j<(compact?8:17);j++){
      const halo=j===0
      const width=funnel?(halo?.081:.004+.015*random()):(halo?.13:.003+.027*random())
      const weight=funnel?(halo?.119:.12+.217*random()):(halo?.021:.009+.024*random())
      if(tube){
        const spread=halo?0:1
        path.push(tube.x+(random()-.5)*.236*spread,extent*(1+.174*(random()-.5)*spread),
          tube.z,tube.w+.36*(random()-.5)*spread)
      }else path.push(az+(random()-.5)*.19,extent*(.87+.26*random()),s,random())
      line.push(width,weight,opening*(.933+.127*random()),turn*(.99+.022*random()))
    }
  }
  return instances(strip(funnel?54:94),path,line)
}

function activeRegions(){
  const path:number[]=[],line:number[]=[],random=rng(4073)
  for(const tube of magnetosphere){
    const az=TAU*random()
    for(let i=0;i<5;i++){
      const a=az+2.4*i,h=.054+.35*random()**2
      for(let k=0;k<(compact?5:11);k++){
        path.push(...tube.toArray())
        const width=k===0?.025:.0018+.0053*random()
        line.push(a+.34*(random()-.5),h*(.73+.54*random()),width,random())
      }
    }
  }
  return instances(strip(compact?28:48),path,line)
}
function shockTails(){
  const path:number[]=[],line:number[]=[],random=rng(677)
  for(const sign of [1,-1]){
    for(let i=0;i<(compact?53:104);i++){
      const angle=random()*TAU,start=.21+.55*random(),length=.28+random()*1.77
      const twist=(random()-.5)*1.24
      for(let j=0;j<(compact?2:4);j++){
        path.push(sign,angle+.084*(random()-.5),start,.014+.047*random())
        line.push(j===0?.121:.056,twist,length*(.69+.67*random()),random())
      }
    }
  }
  return instances(strip(compact?40:68),path,line)
}
function outflow(shock:boolean){
  const path:number[]=[],line:number[]=[],random=rng(216)
  for(const sign of [1,-1]){
    if(shock){
      for(const [length,radius,weight] of [[1,1,1],[.981,.814,.64],[.903,.404,.56],[.756,.235,.54],[.531,.167,.45],[.326,.109,.49]]){
        path.push(sign,length,radius,length===1?(sign===1?.19:.63):random())
        line.push(weight,random(),random(),random())
      }
    }else{
      for(let j=0;j<(compact?52:103);j++){
        const bg=j<3
        const spread=bg?0:random()**.71
        const width=bg?[7.6,3.1,1.04][j]:.032+.206*random()
        path.push(sign,random()*TAU,spread,random())
        line.push(width,bg?[.051,.13,.479][j]:.039+.067*random(),random(),random())
      }
    }
  }
  if(!shock)return instances(strip(compact?216:392),path,line)
  const plane=new T.PlaneGeometry(2,2,compact?108:192,compact?51:93)
  const shell=new T.InstancedBufferGeometry()
  shell.setIndex(plane.index)
  shell.setAttribute('position',plane.getAttribute('position'))
  plane.dispose()
  return instances(shell,path,line)
}

export function eagleStreams(uniforms:Record<string,T.IUniform>){
  function ribbon(name:string,g:T.InstancedBufferGeometry,vertex:string,fragment:string,mode='',order=-940){
    const mat=new T.ShaderMaterial({
      uniforms,defines:mode?{[mode]:1}:{},side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:common+vertex,fragmentShader:common+fragment
    })
    mat.forceSinglePass=true
    const mesh=new T.Mesh(g,mat)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.renderOrder=order
    return mesh
  }
  return {
    feeding:ribbon('Infalling streamers',accretion(false),feeder,ion),
    funnels:ribbon('Accretion columns',accretion(true),feeder,ion,'FUNNEL'),
    arches:ribbon('Active regions on the protostar',activeRegions(),arches,ion,'ARCH'),
    jets:ribbon('Bipolar outflow',outflow(false),ejection,front,'',-976),
    tails:ribbon('Entrained gas on the bow flanks',shockTails(),ejection,front,'WAKE',-974),
    shocks:ribbon('Bow shocks',outflow(true),ejection,front,'SHOCK',-975)
  }
}

// Illuminate different parts of the cavity from the actual point sources
// in the optical catalogue. The small clearing on 1A has its own scale.
export function eagleWinds(points:T.BufferGeometry,uniforms:Record<string,T.IUniform>){
  const p=points.getAttribute('origin'),flux=points.getAttribute('intensity')
  const color=points.getAttribute('spectrum')
  const origin:number[]=[],params:number[]=[]
  const random=rng(9916),key=new T.Vector3()
  let brightest=0
  for(let i=0;i<p.count;i++){
    const f=flux.getX(i)
    if(color.getY(i)!==2||f<=1)continue
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(f>brightest){key.set(x,y,z);brightest=f}
    origin.push(x,y,z,(9+19*random())*f)
    params.push(f*f*.56,random()*TAU,0,random())
  }
  origin.push(...newborn.toArray(),1.34)
  params.push(1.66,2.51,1,.42)
  const geometry=strip(1)
  geometry.setAttribute('origin',new T.InstancedBufferAttribute(Float32Array.from(origin),4))
  geometry.setAttribute('params',new T.InstancedBufferAttribute(Float32Array.from(params),4))
  geometry.instanceCount=params.length/4
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader:common+wind,fragmentShader:common+shells,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=-1050
  mesh.name='NGC 6611 and 1A • illuminated wind cavities'
  return {mesh,key}
}
