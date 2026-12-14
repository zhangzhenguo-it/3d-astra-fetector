import * as T from 'three'
import {noiseMap} from './workshop'
import {halfH,rng,screen,smooth,TAU,V} from './math'
import type {StellarTarget} from './centauri'
import {closeView} from './barnardView'
import {activePole as pole,heatPulse,orientArc,orientStar,starMotion,stellarSpin,type View} from './centauriView'
import body from './shaders/world.vert.glsl?raw'
import plasma from './shaders/stellar.glsl?raw'
import granulation from './shaders/granulation.glsl?raw'
import disk from './shaders/photosphere.frag.glsl?raw'
import halo from './shaders/corona.frag.glsl?raw'
import arcs from './shaders/prominences.frag.glsl?raw'
import fluxTube from './shaders/prominences.vert.glsl?raw'
import diffraction from './shaders/diffraction.glsl?raw'
import ray from './shaders/beacon.frag.glsl?raw'

type StarId=keyof typeof starMotion
const profiles={
  barnard:{seed:69919,flame:[1.726,.335,.116],limb:[.557,.055,.019],activity:.38},
  proxima:{seed:8123,flame:[2.13,.213,.083],limb:[.783,.026,.014],activity:.98},
  rigil:  {seed:3111,flame:[1.911,1.24,.739],limb:[1.015,.44,.155],activity:.26},
  toliman:{seed:5531,flame:[2.197,.655,.167],limb:[1.1,.176,.016],activity:.59}
}
const materials={transparent:true,depthWrite:false,blending:T.AdditiveBlending}

// A real bundle of curved tubes per active region. The two feet stay on
// the same patch of the rotating photosphere as the plasma rises and falls.
function magneticLoops(id:StarId){
  const random=rng(profiles[id].seed)
  const coords:number[]=[],strands:number[]=[],radial:number[]=[],sides:number[]=[],faces:number[]=[]
  const quiet=id==='barnard'
  for(let i=0;i<(quiet?23:39);i++){
    const az=TAU*random(),origin=i===0?pole:V(Math.cos(az),Math.sin(az),random()*1.14-.48).normalize()
    const tangent=V(-origin.y,origin.x,0).normalize().applyAxisAngle(origin,(random()-.5)*.82)
    const side=V().crossVectors(origin,tangent).normalize()
    const reach=i===0?(quiet?.119:.148):.019+random()**2*(quiet?.067:.119)
    const n=i===0?20:4+Math.floor(random()*4)
    const plane=i===0?54:30
    for(let j=0;j<n;j++){
      const size=reach*(.68+.45*random())
      const lift=size*(.61+.64*random())
      const width=size*(.008+.009*random())+.00041
      const drift=(random()-.5)*.56
      const seed=TAU*random()
      const first=coords.length/3
      for(let k=0;k<=plane;k++){
        const f=k/plane,theta=f*Math.PI
        const a=Math.cos(theta),s=Math.sin(theta)
        const p=origin.clone().addScaledVector(tangent,size*(a+.027*Math.sin(theta*4+seed)))
          .addScaledVector(side,size*(drift+.069*Math.sin(theta*5+seed)))
          .setLength(.993+lift*s*(1+.032*Math.sin(theta*4+seed)))
        const b=origin.clone().multiplyScalar(s).addScaledVector(tangent,a)
        for(let m=0;m<4;m++){
          const ang=m*Math.PI*.5
          coords.push(p.x,p.y,p.z)
          const offset=side.clone().multiplyScalar(Math.cos(ang)*width).addScaledVector(b,Math.sin(ang)*width)
          radial.push(offset.x,offset.y,offset.z)
          sides.push(side.x,side.y,side.z)
          strands.push(f,seed,i===0?1:0)
          if(k<plane){
            const u=first+4*k+m,v=first+4*k+(m+1)%4
            faces.push(u,v,u+4,u+4,v,v+4)
          }
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data] of Object.entries({position:coords,strand:strands,radial,crossAxis:sides})){
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  }
  geo.setIndex(faces)
  return geo
}

export function setDisc(object:T.Object3D,view:View<StellarTarget>,aspect:number){
  const {x,y,d,depth}=view
  object.position.copy(screen(x,y,1,aspect)).setLength(depth)
  object.scale.setScalar(depth*d*halfH/Math.hypot(1,d*halfH))
}

export class Beacon{
  private readonly u={tint:{value:V()},strength:{value:0},focus:{value:1560}}
  readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    ...materials,uniforms:this.u,fragmentShader:diffraction+ray,
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  }))
  constructor(tint:number[]){
    this.u.tint.value.fromArray(tint)
    this.mesh.name='unresolved point source'
    this.mesh.renderOrder=-25
    this.mesh.visible=false
  }
  show(view:Omit<View<StellarTarget>,'id'>,ar:number,px:number,planet=false){
    const {x,y,d,depth,flux}=view
    const magnification=smooth(0,4.3,Math.log2(1+d*1750))
    const halfWidth=planet?Math.max(.021,19/px):Math.max(.047,29/px)+magnification*.094
    // Integrate a small optical footprint even at a subpixel diameter.
    // Avoid a pulsing core as the glint moves across pixel boundaries.
    this.u.focus.value=planet?1560:Math.min(1560,(halfWidth*px/1.22)**2)
    const power=planet?.43*smooth(.009,.0015,d):
      (1.13+1.64*magnification)*smooth(.049,.005,d)
    this.u.strength.value=power*flux
    this.mesh.visible=this.u.strength.value>.001
    if(!this.mesh.visible)return
    const z=depth/Math.hypot(1,x*ar*2*halfH,y*2*halfH)*.956
    this.mesh.position.copy(screen(x,y,z,ar))
    this.mesh.scale.setScalar(halfWidth*2*halfH*z)
  }
}
export class Star{
  readonly group=new T.Group()
  private orientation=new T.Quaternion()
  private aspect=0
  readonly beacon:Beacon
  private readonly u
  readonly loops:T.Mesh
  readonly corona:T.Mesh
  constructor(readonly id:StarId){
    const {seed,flame,limb,activity}=profiles[id]
    this.group.name=id
    this.beacon=new Beacon(flame.map(x=>Math.pow(x/2.6,.67)))
    const uniforms=this.u={
      grain:{value:noiseMap(seed,256)},clock:{value:0},burst:{value:0},
      detail:{value:0},resolved:{value:0},pole:{value:pole},activity:{value:activity},
      flame:{value:V().fromArray(flame)},limb:{value:V().fromArray(limb)},flareDirection:{value:V()}
    }
    const defines=id==='barnard'?{BARNARD:1}:{}
    const photosphere=new T.Mesh(new T.SphereGeometry(1,224,144),new T.ShaderMaterial({
      defines,vertexShader:body,fragmentShader:plasma+granulation+disk,uniforms
    }))
    photosphere.name='convective photosphere'
    this.corona=new T.Mesh(new T.SphereGeometry(1.94,112,84),new T.ShaderMaterial({
      ...materials,defines,vertexShader:body,fragmentShader:plasma+halo,uniforms,side:T.BackSide
    }))
    this.corona.name='chromosphere and corona'
    this.corona.renderOrder=-37
    this.loops=new T.Mesh(magneticLoops(id),new T.ShaderMaterial({
      ...materials,defines,vertexShader:fluxTube,fragmentShader:plasma+arcs,uniforms,side:T.DoubleSide
    }))
    this.loops.name='magnetic arcades'
    this.loops.renderOrder=-36
    this.group.add(photosphere,this.loops,this.corona)
    this.hide()
  }
  get activeRegion(){
    return this.u.flareDirection.value.clone().multiplyScalar(this.group.scale.x).add(this.group.position)
  }
  get noise(){return this.u.grain.value}
  hide(){this.group.visible=this.beacon.mesh.visible=false}
  show(view:View<StellarTarget>,t:number,ar:number,px:number){
    const {apex}=starMotion[this.id]
    this.beacon.show(view,ar,px)
    const pixels=view.d*px
    this.group.visible=pixels>1
    if(!this.group.visible)return
    setDisc(this.group,view,ar)
    const age=t-apex
    const burst=this.id==='proxima'?heatPulse(t):0
    if(this.aspect!==ar){
      this.aspect=ar
      this.orientation=this.id==='barnard'?orientArc(this.id,ar,closeView(this.id,apex,ar)):orientStar(this.id,ar)
    }
    this.group.quaternion.setFromEuler(stellarSpin(this.id,t)).premultiply(this.orientation)
    this.u.flareDirection.value.copy(pole).applyQuaternion(this.group.quaternion)
    this.u.burst.value=burst
    this.u.resolved.value=smooth(1,6,pixels)
    this.u.detail.value=smooth(18,123,pixels)
    this.u.clock.value=age
    this.loops.visible=this.u.detail.value>.005
  }
}
