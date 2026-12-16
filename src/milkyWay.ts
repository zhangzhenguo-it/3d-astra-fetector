import * as T from 'three'
import {screenLayer} from './eagleLayers'
import {compact} from './files'
import {galaxyStars} from './galaxyStars'
import {type CentreView} from './galacticView'
import {rad,smooth,V} from './math'
import {andromeda,centreToDisk,diskRadius} from './outbound'
import common from './shaders/centre.glsl?raw'
import galaxy from './shaders/galaxy.glsl?raw'
import populations from './shaders/galaxyDensity.frag.glsl?raw'
import lanes from './shaders/galaxyBulge.frag.glsl?raw'
import light from './shaders/galaxyLight.frag.glsl?raw'
import neighbour from './shaders/andromeda.frag.glsl?raw'

// Inclination as seen from the Milky Way. An observer outside our
// disk sees a different aspect. Roll is for the final composition.
function m31Frame(){
  const sight=andromeda.clone().normalize()
  const x=sight.clone().cross(V(0,0,1)).normalize().applyAxisAngle(sight,-32*rad)
  const y=x.clone().cross(sight).applyAxisAngle(x,77*rad)
  return new T.Matrix3().setFromMatrix4(new T.Matrix4().makeBasis(x,y,x.clone().cross(y))).transpose()
}

export class MilkyWay {
  readonly distribution=new T.Scene()
  readonly medium=new T.Scene()
  readonly meshes:T.Object3D[]
  private density=new T.WebGLRenderTarget(1,1,{
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
  private ready=false
  private bake=false
  private stars:ReturnType<typeof galaxyStars>
  private u={
    galactic:{value:new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(centreToDisk))},
    diskEye:{value:V()},populations:{value:this.density.texture},exterior:{value:0},spin:{value:0}
  }
  constructor(private renderer:T.WebGLRenderer,shared:Record<string,T.IUniform>,queue:Array<()=>void>,mist:T.Texture){
    const u={...shared,...this.u}
    const structure=screenLayer('Milky Way • intrinsic disk populations',shared,common+galaxy+populations,0)
    structure.material.transparent=false
    this.distribution.add(structure)
    const dust=screenLayer('Milky Way • inner dust column',u,common+galaxy+lanes,0)
    dust.material.transparent=false
    dust.material.defines={BULGE_STEPS:compact?12:22}
    this.medium.add(dust)
    const volume=screenLayer('Milky Way • stellar bar, bulge and interleaved dust',
      {...u,mistMap:{value:mist}},common+galaxy+light,-1940)
    const m31={value:andromeda.clone().divideScalar(diskRadius)}
    const next=screenLayer('M31 • distant inclined disk and star-forming rings',
      {...u,m31,inclined:{value:m31Frame()}},common+galaxy+neighbour,-1950)
    this.stars=galaxyStars(u,queue)
    this.meshes=[volume,this.stars,next]
  }
  update(v:CentreView){
    const {t}=v
    const weight=smooth(1216,1235,t)
    for(const m of this.meshes)m.visible=weight>0
    // Upload the catalogue while the lens is receding, then prepare the
    // density field in a different frame. A zero draw count lets Three
    // initialize both vertex buffers without exposing a single star.
    this.stars.visible=weight>0||(!this.ready&&t>=1168)
    this.stars.geometry.setDrawRange(0,weight>0?Infinity:0)
    this.bake=t>=1170
    this.u.exterior.value=weight
    this.u.diskEye.value.copy(v.eye).applyQuaternion(centreToDisk).divideScalar(diskRadius)
    this.medium.visible=weight>0&&this.u.diskEye.value.length()<.68
    this.u.spin.value=.036*smooth(1218,1335,t)
  }
  render(camera:T.Camera){
    if(this.ready||!this.bake)return
    const size=compact?2048:4096
    const r=this.renderer,old=r.getRenderTarget()
    this.density.setSize(size,size)
    try{
      r.setRenderTarget(this.density)
      r.clear()
      r.render(this.distribution,camera)
      this.ready=true
    }finally{r.setRenderTarget(old)}
  }
  release(){
    this.density.setSize(1,1)
    this.ready=false
  }
}
