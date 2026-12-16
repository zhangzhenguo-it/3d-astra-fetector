import * as T from 'three'
import { asset, compact, loadMap } from './files'
import { noiseMap } from './workshop'
import { halfH, V, rad, smooth } from './math'
import { JovianWeather } from './jovianWeather'
import { flattening, registration } from './jovianPass'
import { redSpot } from './jovianWind'
import vertexShader from './shaders/world.vert.glsl?raw'
import surfaceSource from './shaders/world.frag.glsl?raw'
import jovian from './shaders/jovian.glsl?raw'
import atmosphereShader from './shaders/haze.frag.glsl?raw'
import ringShader from './shaders/ring.frag.glsl?raw'
const surfaceShader=surfaceSource.replace('#include <jovian>',jovian)

// Distances are compressed for the travelling shot. Radius is in scene units.
// Haze uses linear RGB, a radial scale height and density.
interface Description {
  r:number, gain:number, haze?:[number,number,number,number,number],
  gas?:boolean, flat?:number, rings?:boolean, bump?:number, normal?:boolean, texture?:string
}
export const worlds:Record<string,Description>={
  earth:{r:520,gain:1.02,haze:[.042,.28,.94,1.36,.009],texture:'day'},
  moon:{r:411,gain:.86,bump:.36},
  mercury:{r:167,gain:1.12,bump:.64},
  venus:{r:342,gain:1.08,haze:[1.,.61,.26,.65,.016],gas:true},
  mars:{r:244,gain:1.1,haze:[1.,.38,.18,.45,.009],bump:.31},
  vesta:{r:62,gain:1.04,normal:true,bump:1.15},
  ceres:{r:94,gain:1.58,normal:true,bump:1.31,flat:.93},
  jupiter:{r:3418,gain:1.01,haze:[.62,.75,.95,.31,.0045],gas:true,flat:flattening},
  io:{r:91,gain:.95,bump:.32},
  europa:{r:117,gain:1.1,bump:.26,haze:[.16,.39,.66,.14,.006]},
  saturn:{r:690,gain:1.12,haze:[.9,.76,.54,.45,.008],gas:true,flat:.912,rings:true},
  titan:{r:151,gain:1.23,haze:[.48,.62,.9,.58,.018],gas:true},
  enceladus:{r:81,gain:1.19,bump:.29,haze:[.45,.85,1.,.14,.004]},
  neptune:{r:441,gain:.99,haze:[.12,.38,1.,.82,.013],gas:true,flat:.98},
  triton:{r:104,gain:1.09,bump:.22,haze:[.16,.51,.85,.41,.012]},
  uranus:{r:455,gain:.75,haze:[.24,.8,.93,.46,.011],gas:true,flat:.976,rings:true},
  pluto:{r:116,gain:1.22,bump:.22,haze:[.13,.46,1.,.44,.009]},
  charon:{r:58,gain:.97,bump:.36},
  arrokoth:{r:39,gain:1.09,bump:.115}
}

const geo=new T.SphereGeometry(1,224,128)
const hGeo=new T.SphereGeometry(1,180,112)
// The rocky worlds and Betelgeuse displace the same mesh in their vertex shaders.
export const terrainGeo=new T.SphereGeometry(1,compact?324:512,compact?204:320)
const v=V()
const currents=noiseMap(53971,256)
const ringGeo=new T.RingGeometry(1.12,2.32,384,1).rotateX(-Math.PI/2)
const ringVert=/*glsl*/`
varying vec3 local;
varying vec3 pos;
varying vec3 normalV;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  local=normalize(mat3(modelViewMatrix)*position)*length(position);
  pos=p.xyz;
  normalV=normalMatrix*normal;
  gl_Position=projectionMatrix*p;
}`

export async function scannedShape(name:string){
  const data=await (await fetch(asset('media/'+name+'.bin'))).arrayBuffer()
  const [n,indices]=new Uint32Array(data,0,2)
  const raw=new Int16Array(data,8,n*8)
  const position=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2)
  for(let i=0;i<n;i++){
    for(let j=0;j<3;j++){
      position[i*3+j]=raw[i*8+j]/28800
      normal[i*3+j]=raw[i*8+j+3]/32767
    }
    uv[i*2]=raw[i*8+6]/16384
    uv[i*2+1]=1-raw[i*8+7]/16384
  }
  return new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(position,3))
    .setAttribute('normal',new T.BufferAttribute(normal,3)).setAttribute('uv',new T.BufferAttribute(uv,2))
    .setIndex(new T.BufferAttribute(new Uint16Array(data,8+16*n,indices),1))
}

type MapKey='atlas'|'relief'|'lights'|'oceans'|'vapour'|'ring'|'juno'|'jets'|'pj07'
export class World {
  readonly weather?:JovianWeather
  readonly group=new T.Group()
  readonly desc:Description
  readonly mesh:T.Mesh
  private readonly sources:[MapKey,string][]
  readonly u={
    sunlight:{value:V(-.5,.6,.55).normalize()}, axis:{value:V(0,1,0)}, haze:{value:V()},
    shadow:{value:V()},shadowR:{value:0},
    atlas:{value:null as T.Texture|null}, relief:{value:null as T.Texture|null},
    oceans:{value:null as T.Texture|null},lights:{value:null as T.Texture|null},vapour:{value:null as T.Texture|null},
    ring:{value:null as T.Texture|null},juno:{value:null as T.Texture|null},
    jets:{value:null as T.Texture|null},pj07:{value:null as T.Texture|null},
    gain:{value:1}, epoch:{value:0},fade:{value:1}, atmo:{value:0},width:{value:0},bump:{value:0}
  }
  private maps?:Promise<void>
  private loading?:Promise<void>
  loaded=false
  get resident(){return !!this.maps}
  get ready(){return this.maps??=this.loadMaps()}
  constructor(readonly name:string,scene:T.Scene){
    const d=this.desc=worlds[name]
    const defs:Record<string,number>={}
    const tex:[MapKey,string][]=[['atlas',d.texture??name]]
    this.sources=tex
    if(name==='earth'){
      defs.TERRAN=1
      tex[0][1]='lite/day'
      tex.push(['lights','lite/night'],['oceans','sea'],['vapour','lite/cloud'])
    }
    if(d.gas){
      defs.GAS=1
      Object.assign(this.u,{currents:{value:currents}})
    }
    if(name==='jupiter'){
      tex.push(['juno','juno'],['jets','jets'],['pj07','pj07'])
      this.weather=new JovianWeather()
      const {lon,lat,a,b}=redSpot
      Object.assign(this.u,this.weather.uniforms,{
        storm:{value:new T.Vector4(lon/360-registration,.5+lat/180,a/360,b/180)},
        polarScale:{value:flattening}
      })
      if(compact)defs.LIGHT_CLOUDS=1
    }
    if(['arrokoth','jupiter','venus','titan','triton','uranus','neptune','pluto'].includes(name)) defs['BODY_'+name.toUpperCase()]=1
    const hasHeights=name==='moon'||name==='mercury'||name==='mars'
    if(hasHeights){
      defs.TOPO=1
      defs[name.toUpperCase()]=1
      tex.push(['relief',name==='moon'?'relief':name+'-terrain'])
    }else if(d.normal){defs.MAPPED=1;tex.push(['relief',name+'-n'])}
    else if(d.bump)defs.ROCK=1
    if(d.rings){
      if(name==='saturn'){defs.RINGED=1;tex.push(['ring','ring'])}
      else defs.URANIAN=1
    }
    const make=(frag:string,vertex=vertexShader,extra:T.ShaderMaterialParameters={})=>
      new T.ShaderMaterial({vertexShader:vertex,fragmentShader:frag,uniforms:this.u,defines:defs,...extra})
    this.u.gain.value=d.gain
    this.u.bump.value=d.bump||0
    this.group.name=name
    // The launch camera can start inside the atmosphere. Share the actual
    // centre by reference, including the optical scaling of the near globe.
    if(name==='earth')Object.assign(this.u,{earthCenter:{value:this.group.position}})
    this.group.visible=false
    this.group.scale.setScalar(d.r)
    this.mesh=new T.Mesh(hasHeights?terrainGeo:geo,make(surfaceShader))
    this.mesh.scale.y=d.flat??1
    this.group.add(this.mesh)
    if(d.haze){
      const [r,g,b,a,w]=d.haze
      this.u.haze.value.set(r,g,b);this.u.atmo.value=a;this.u.width.value=w
      const atmosphere=new T.Mesh(hGeo,make(atmosphereShader,vertexShader,{
        side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false
      }))
      atmosphere.scale.copy(this.mesh.scale).multiplyScalar(1.13)
      atmosphere.renderOrder=-25
      this.group.add(atmosphere)
    }
    if(d.rings){
      const ring=new T.Mesh(ringGeo,make(ringShader,ringVert,{side:T.DoubleSide,transparent:true,depthWrite:false}))
      ring.renderOrder=-15
      this.group.add(ring)
    }
    scene.add(this.group)
  }
  private async loadMaps(){
    const jobs=this.sources.map(async ([key,source])=>{this.u[key].value=await loadMap(source)})
    if((this.name==='vesta'||this.name==='arrokoth')&&this.mesh.geometry===geo){
      jobs.push(scannedShape(this.name).then(g=>{this.mesh.geometry=g}))
    }
    await Promise.all(jobs)
    this.loaded=true
  }
  sharpen(renderer:T.WebGLRenderer){
    if(compact||this.name!=='earth')return this.ready
    if(this.loading)return this.loading
    this.loading=(async()=>{
      await this.ready
      for(const [key,source] of [['atlas','day'],['lights','night'],['vapour','cloud']] as const){
        const map=await loadMap(source)
        renderer.initTexture(map)
        this.u[key].value?.dispose()
        this.u[key].value=map
        await new Promise(requestAnimationFrame)
      }
    })()
    return this.loading
  }
  // x,y are fractions of the frame, with y pointing up. The lens tracks the
  // sphere's angular radius, retaining the physical 3D limb at close approach.
  pose(aspect:number,time:number,x:number,y:number,diameter:number,spin:number,tilt:number,roll:number,light:T.Vector3,alpha=1){
    this.group.visible=this.loaded&&diameter>.0002&&alpha>0
    if(!this.group.visible)return
    const depth=this.desc.r*Math.hypot(1,1/(halfH*diameter))
    // Preserve Io's foreground transit when reducing the range for WebGL.
    // Changing radius and depth by the same factor preserves angular size.
    const farLimit=this.name==='io'&&time<253?675:40000
    const nearScale=Math.min(1,farLimit/depth)
    this.group.scale.setScalar(this.desc.r*nearScale)
    this.group.position.set(x*2*aspect*halfH,y*2*halfH,-1).normalize().multiplyScalar(depth*nearScale)
    this.group.rotation.set(tilt*rad,0,roll*rad,'ZXY')
    this.mesh.rotation.y=rad*spin
    this.u.axis.value.copy(v.set(0,1,0).applyQuaternion(this.group.quaternion))
    this.u.epoch.value=time
    this.u.sunlight.value.copy(light).normalize()
    this.u.fade.value=alpha*smooth(.0002,.006,diameter)
    this.u.shadowR.value=0
  }
  releaseMaps(){
    this.group.visible=false
    this.weather?.release()
    for(const [key] of this.sources){
      this.u[key].value?.dispose()
      this.u[key].value=null
    }
    this.loaded=false
    this.maps=undefined
  }
}
