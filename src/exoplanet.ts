import * as T from 'three'
import {compact,loadMap} from './files'
import {Beacon,setDisc} from './starlight'
import {noiseMap} from './workshop'
import {phaseLight,type View} from './centauriView'
import type {ExoId} from './centauri'
import {rad,smooth,V} from './math'
import vertexShader from './shaders/exoplanet.vert.glsl?raw'
import fragmentShader from './shaders/exoplanet.frag.glsl?raw'
import body from './shaders/world.vert.glsl?raw'

// A tenuous, illustrative envelope on b. The rim is an optically thin
// second sphere, so it stays behind the probe and follows the horizon.
const air=/* glsl */`
uniform vec3 light;
varying vec3 normalV;
varying vec3 pos;
void main(){
  vec3 v=normalize(-pos), n=normalize(normalV);
  vec3 ray=n-v*dot(n,v);
  float height=max(0.,length(ray)*1.083-1.);
  float day=dot(normalize(ray),light);
  float red=smoothstep(.04,.79,day);
  vec3 tint=mix(vec3(.037,.21,.64),vec3(1.09,.256,.084),red);
  float veil=exp(-height*93.)+.16*exp(-height*37.);
  float inner=exp(-height*277.);
  vec3 col=(tint*veil+vec3(.44,.659,1.26)*inner)*(.16+1.12*smoothstep(-.44,.55,day));
  gl_FragColor=vec4(col*(1.-smoothstep(.05,.082,height)),1.);
}`
export class Exoplanet{
  readonly group=new T.Group()
  readonly beacon:Beacon
  readonly ready:Promise<void>
  private readonly u
  constructor(readonly id:ExoId){
    const cold=id==='proximaB'
    this.group.name=id
    const uniforms=this.u={
      heights:{value:null as T.Texture|null},grain:{value:noiseMap(cold?379:893,256)},
      axes:{value:new T.Matrix3()},gain:{value:cold?.012:.016},clock:{value:0},cold:{value:+cold},
      localLight:{value:V()},light:{value:V()},detail:{value:1}
    }
    this.beacon=new Beacon(cold?[.75,.86,1.]:[1.,.65,.39])
    this.ready=loadMap(cold?'proxima-b':'proxima-d',false,compact?2048:undefined).then(tex=>{
      uniforms.heights.value=tex
    })
    const n=compact?256:480
    const ground=new T.Mesh(new T.SphereGeometry(1,n,n/2),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms}))
    ground.name='displaced terrain'
    this.group.add(ground)
    if(cold){
      const atmosphere=new T.Mesh(new T.SphereGeometry(1.083,160,96),new T.ShaderMaterial({
        uniforms,vertexShader:body,fragmentShader:air,transparent:true,side:T.BackSide,
        blending:T.AdditiveBlending,depthWrite:false
      }))
      atmosphere.name='hypothetical atmosphere'
      atmosphere.renderOrder=-18
      this.group.add(atmosphere)
    }
    this.hide()
  }
  get maps(){return [this.u.grain.value,this.u.heights.value!]}
  hide(){this.group.visible=this.beacon.mesh.visible=false}
  show(view:View,t:number,ar:number,px:number){
    this.beacon.show(view,ar,px,true)
    this.group.visible=view.d*px>.61
    if(!this.group.visible)return
    const b=this.id==='proximaB',age=t-(b?933:895)
    setDisc(this.group,view,ar)
    // Apparent orbital motion of the camera, not a measured spin period.
    this.group.rotation.set((b?-.28:.14)+.123*Math.sin(age*.14),
      b?-.55+.083*age:1.87-.094*age,rad*(b?22:-18)+.28*Math.sin(.093*age),'ZXY')
    const axes=this.u.axes.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(this.group.quaternion))
    this.u.light.value.copy(phaseLight(this.id,t))
    this.u.localLight.value.copy(this.u.light.value).applyMatrix3(axes.clone().transpose())
    this.u.clock.value=age
    this.u.detail.value=smooth(500,1830,px*view.d)
  }
}
