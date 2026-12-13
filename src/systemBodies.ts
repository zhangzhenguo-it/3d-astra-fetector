import * as T from 'three'
import { compact,loadMap } from './files'
import { worlds,scannedShape,type World } from './worlds'
import { type Member,members,eclipse,ringExtent } from './lookback'
import { V,halfH,smooth } from './math'
import { noiseMap } from './workshop'
import { redSpot } from './jovianWind'
import globeVertex from './shaders/world.vert.glsl?raw'
import surface from './shaders/system.frag.glsl?raw'
import rings from './shaders/systemRings.frag.glsl?raw'

const limbVert=/* glsl */`
varying vec3 ray;
varying vec3 offset;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  offset=position*1.24;
  ray=v.xyz*normalMatrix;
  gl_Position=projectionMatrix*v;
}`
const limbFrag=/* glsl */`
varying vec3 ray;
varying vec3 offset;
uniform vec3 sunlight;
uniform vec3 haze;
uniform mat3 normalMatrix;
uniform float density;
uniform float height;
uniform float pixel;
void main(){
  // Shortest distance to the sight line in the unscaled spheroid.
  vec3 d=normalize(ray);
  vec3 p=offset-d*dot(offset,d);
  vec3 n=normalize(normalMatrix*p);
  float mu=dot(n,sunlight);
  float light=smoothstep(-.26,.31,mu);
  float h=max(.0,length(p)-1.);
  float w=height+pixel*.33;
  float scatter=exp(-h/w)+.27*exp(-h/(w*2.37));
  vec3 colour=haze*(light+.018);
  #ifdef TERRAN
    colour+=vec3(.881,.243,.057)*exp(-abs(mu)*10.);
    colour+=vec3(.167,.216,.25)*light;
  #endif
  float aa=height/w*(1.-smoothstep(.148,.237,h));
  gl_FragColor=vec4(colour*density*scatter*aa*.75,1.);
}`
const ringVert=/* glsl */`
varying vec3 point;
varying vec3 pos;
void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  point=normalize(mat3(modelViewMatrix)*position)*length(position);
  pos=v.xyz;
  gl_Position=projectionMatrix*v;
}`

const large=new T.SphereGeometry(1,128,72)
const small=new T.SphereGeometry(1,64,36)
const moon=new T.SphereGeometry(1,32,20)
const ringGeometry=new T.RingGeometry(1.12,ringExtent.saturn,256).rotateX(-Math.PI/2)
const polar=V(0,1,0)
const weather=noiseMap(86239,256)
type MapUniform={value:T.Texture|null}
type Source=[MapUniform,string,number?]
const map=():MapUniform=>({value:null})

// Render the same survey data at the smaller angular sizes of the wide shot.
// Each material has its own permanent maps. Seeking to a close-up can evict
// that world's full-scale data without disturbing a later return to this view.
class SystemBody {
  readonly root=new T.Group()
  readonly globe:T.Mesh
  readonly sources:Source[]=[]
  private readonly caster:ReturnType<typeof eclipse>
  private readonly u={
    atlas:map(),rings:map(),relief:map(),pj07:map(),weather:{value:weather},
    storm:{value:new T.Vector4(redSpot.lon/360,.5+redSpot.lat/180,redSpot.a/360,redSpot.b/180)},
    sunlight:{value:V()},axis:{value:V()},haze:{value:V()},
    density:{value:0},height:{value:0},pixel:{value:0},gain:{value:1},
    blocker:{value:V()},blockerRadius:{value:0},
    polarRatio:{value:1},sizeOverRange:{value:0},time:{value:0},resolve:{value:1}
  }
  constructor(readonly body:Member,earth:World){
    const {id,position,radius,pole}=body,d=worlds[id],u=this.u
    this.root.name=id
    this.root.position.copy(position)
    this.root.rotation.copy(pole)
    this.root.scale.setScalar(radius)
    this.caster=eclipse(body)
    u.blockerRadius.value=this.caster?.radius??0
    u.sizeOverRange.value=radius/position.length()
    u.gain.value=d.gain*(id==='saturn'?.75:id==='uranus'?.85:id==='jupiter'?.91:1)
    u.polarRatio.value=d.flat??1
    const defs:Record<string,number>={}
    if(d.gas)defs.GAS=1
    if(id==='earth'){
      // Borrow the resident Earth uniforms by reference. They survive the
      // initial upgrade from the fast cover to the full-resolution maps.
      defs.TERRAN=1
      const {atlas,lights,oceans,vapour}=earth.u
      Object.assign(u,{atlas,lights,oceans,vapour})
    }else{
      const terrain=id==='mercury'||id==='mars'||id==='moon'
      const w=radius<1?256:radius<2?512:radius<4?768:1536
      const width=compact?Math.min(w,768):w
      this.sources.push([u.atlas,id==='moon'?'lite/moon':id,width])
      if(d.gas||terrain||id==='arrokoth')defs[id.toUpperCase()]=1
      if(terrain){
        defs.TOPO=1
        this.sources.push([u.relief,id==='moon'?'lite/relief':id+'-terrain',width])
      }else if(d.normal){
        defs.MAPPED=1
        this.sources.push([u.relief,id+'-n',width])
      }
      if(id==='saturn')this.sources.push([u.rings,'ring'])
      if(id==='jupiter')this.sources.push([u.pj07,'pj07',compact?256:512])
    }
    const material=new T.ShaderMaterial({uniforms:u,defines:defs,vertexShader:globeVertex,fragmentShader:surface})
    const geo=radius<1?moon:radius<2.1?small:large
    this.globe=new T.Mesh(geo,material)
    this.globe.name=id+' surface'
    this.globe.scale.y=u.polarRatio.value
    this.root.add(this.globe)
    if(d.haze){
      const [r,g,b,density,width]=d.haze
      u.haze.value.set(r,g,b)
      u.density.value=density
      u.height.value=width*1.44
      const air=new T.Mesh(geo,new T.ShaderMaterial({
        vertexShader:limbVert,fragmentShader:limbFrag,uniforms:u,defines:id==='earth'?{TERRAN:1}:{},
        side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false
      }))
      air.name=id+' atmosphere'
      air.scale.copy(this.globe.scale).multiplyScalar(1.24)
      air.renderOrder=-38
      this.root.add(air)
    }
    if(d.rings){
      const ring=new T.Mesh(ringGeometry,new T.ShaderMaterial({
        vertexShader:ringVert,fragmentShader:rings,uniforms:u,defines:defs,
        side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
      }))
      ring.name=id+' rings'
      ring.renderOrder=-26
      this.root.add(ring)
    }
  }
  pose(t:number,system:T.Group,height:number){
    const {u,root,globe,body}=this
    const fromSun=u.sunlight.value.copy(root.position).applyQuaternion(system.quaternion)
    const range=(-system.position.z/system.scale.x-fromSun.z)
    const pixels=height*body.radius/(2*halfH*Math.max(.1,range))
    u.pixel.value=1/Math.max(1.,pixels)
    u.resolve.value=smooth(2,18,pixels)
    u.time.value=t-487
    u.axis.value.copy(polar).applyQuaternion(root.quaternion).applyQuaternion(system.quaternion)
    if(this.caster)u.blocker.value.copy(this.caster.offset).applyQuaternion(system.quaternion)
    fromSun.negate().normalize()
    globe.rotation.y=body.angle(t)
  }
}

export class SystemBodies {
  readonly bodies:SystemBody[]
  constructor(system:T.Group,earth:World){
    this.bodies=members.map(member=>new SystemBody(member,earth))
    system.add(...this.bodies.map(b=>b.root))
  }
  async prepare(upload:(map:T.Texture)=>void){
    // Limit simultaneous full JPEG decodes, especially on mobile Safari.
    const jobs=this.bodies.flatMap(b=>b.sources)
    const load=async()=>{
      for(let job=jobs.pop();job;job=jobs.pop()){
        const [u,name,width]=job
        u.value=await loadMap(name,false,width)
        upload(u.value)
      }
    }
    const models=this.bodies.filter(b=>b.body.id==='vesta'||b.body.id==='arrokoth')
    await Promise.all([load(),load(),...models.map(async b=>{
      b.globe.geometry=await scannedShape(b.body.id)
    })])
  }
  update(t:number,system:T.Group,height:number){
    for(const b of this.bodies)b.pose(t,system,height)
  }
}
