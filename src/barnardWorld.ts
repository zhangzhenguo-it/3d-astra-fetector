import * as T from 'three'
import {compact,loadMap} from './files'
import {noiseMap} from './workshop'
import {smooth,V} from './math'
import {Beacon,setDisc} from './starlight'
import {features,surfacePose} from './barnardView'
import type {View} from './centauriView'
import type {BarnardTarget,BarnardWorld} from './barnard'
import type {Cinema} from './cinema'
import terrain from './shaders/exoplanet.vert.glsl?raw'
import sphere from './shaders/world.vert.glsl?raw'
import common from './shaders/barnard.glsl?raw'
import surface from './shaders/barnard.frag.glsl?raw'
import sky from './shaders/barnardSky.frag.glsl?raw'
import curtain from './shaders/aurora.vert.glsl?raw'
import ions from './shaders/aurora.frag.glsl?raw'

const material={
  barnardD:{shader:'BASIN',seed:2221,gain:.021,tint:[.95,.859,.751]},
  barnardB:{shader:'CALDERA',seed:4571,gain:.024,tint:[1,.542,.249]},
  barnardC:{shader:'MESA',seed:1489,gain:.026,tint:[1,.762,.431]},
  barnardE:{shader:'SALT',seed:9127,gain:.019,tint:[.688,.818,1]}
}
// Share the large vertex buffers. In the orbital shot four objects are
// visible at once but none needs to submit a close flyby's worth of faces.
const nearSegments=compact?320:640
const mesh=(segments:number)=>new T.SphereGeometry(1,segments,segments/2)
let close:T.SphereGeometry,far:T.SphereGeometry
export class BarnardPlanet{
  readonly group=new T.Group()
  readonly beacon:Beacon
  readonly ready:Promise<void>
  readonly ground:T.Mesh
  private readonly u
  private readonly source:string
  private readonly low=compact?512:1024
  private readonly high=compact?2048:4096
  private overview!:T.Texture
  private terrain?:T.Texture
  private pending?:Promise<void>
  private readonly transform=new T.Matrix4()
  private readonly veils=new T.Group()
  constructor(readonly id:BarnardWorld){
    const {seed,gain,shader,tint}=material[id]
    this.group.name=id
    this.beacon=new Beacon(tint)
    const uniforms=this.u={
      axes:{value:new T.Matrix3()},light:{value:V()},localLight:{value:V()},
      clock:{value:0},detail:{value:0},gain:{value:gain},grain:{value:noiseMap(seed,256)},
      heights:{value:null as T.Texture|null},stepUV:{value:new T.Vector2()}
    }
    this.source='barnard-'+id.slice(-1).toLowerCase()
    this.ready=loadMap(this.source,false,this.low).then(tex=>{
      this.overview=tex
      uniforms.heights.value=tex
    })
    const defines={[shader]:1}
    const ground=this.ground=new T.Mesh(far??=mesh(80),new T.ShaderMaterial({
      uniforms,defines,vertexShader:terrain,fragmentShader:common+surface
    }))
    ground.name='displaced '+shader.toLowerCase()
    this.group.add(ground,this.veils)
    if(shader==='MESA'||shader==='SALT'){
      const shell=new T.Mesh(new T.SphereGeometry(1.074,164,96),new T.ShaderMaterial({
        uniforms,defines:shader==='SALT'?defines:{},vertexShader:sphere,fragmentShader:common+sky,
        transparent:true,blending:T.AdditiveBlending,side:T.BackSide,depthWrite:false
      }))
      shell.name='limb scattering'
      shell.renderOrder=-25
      this.veils.add(shell)
    }
    if(shader==='MESA'){
      const cloud=new T.Mesh(new T.SphereGeometry(1.018,206,128),new T.ShaderMaterial({
        uniforms,defines,vertexShader:sphere,fragmentShader:common+sky,transparent:true,depthWrite:false
      }))
      cloud.renderOrder=-23
      cloud.name='advected dust'
      this.veils.add(cloud)
    }
    if(shader==='SALT'){
      const sheet=new T.PlaneGeometry(2,2,compact?512:1152,10)
      for(const layer of [-1,0,1]){
        const arc=new T.Mesh(sheet,new T.ShaderMaterial({
          uniforms:{...uniforms,curtain:{value:layer}},vertexShader:curtain,fragmentShader:ions,
          transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
        }))
        arc.name='auroral curtain'
        arc.renderOrder=-21
        this.veils.add(arc)
      }
    }
    this.hide()
  }
  get maps(){return [this.overview,this.u.grain.value]}
  get detailed(){return !!this.terrain}
  prepare(cinema:Cinema){
    return this.pending??=loadMap(this.source,false,this.high).then(tex=>{
      this.terrain=tex
      close??=mesh(nearSegments)
      cinema.queueTexture(this.ground,tex)
    })
  }
  release(cinema:Cinema){
    if(!this.terrain)return
    cinema.cancelUploads(this.ground)
    this.terrain.dispose()
    this.terrain=this.pending=undefined
    this.u.heights.value=this.overview
  }
  hide(){this.group.visible=this.beacon.mesh.visible=false}
  show(view:View<BarnardTarget>&{light:T.Vector3},t:number,ar:number,px:number,near:boolean){
    this.beacon.show(view,ar,px,true)
    const pixels=view.d*px
    this.group.visible=pixels>.86
    if(!this.group.visible)return
    setDisc(this.group,view,ar)
    this.group.quaternion.copy(surfacePose(this.id,t,ar))
    const u=this.u
    const axes=u.axes.value.setFromMatrix4(this.transform.makeRotationFromQuaternion(this.group.quaternion))
    u.light.value.copy(view.light)
    u.localLight.value.copy(view.light).applyMatrix3(axes.clone().transpose())
    u.clock.value=t-features[this.id].time
    u.detail.value=smooth(85,814,pixels)
    const useDetail=near&&this.detailed
    u.heights.value=useDetail?this.terrain!:this.overview
    u.stepUV.value.set(1,2).divideScalar(useDetail?this.high:this.low)
    this.ground.geometry=useDetail&&pixels>82?close:far
    this.veils.visible=pixels>7
  }
}
