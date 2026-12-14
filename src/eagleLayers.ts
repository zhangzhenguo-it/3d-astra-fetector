import * as T from 'three'
import {compact} from './files'
import common from './shaders/eagle.glsl?raw'
import region from './shaders/eagleGas.frag.glsl?raw'
import filaments from './shaders/filaments.glsl?raw'
import cavity from './shaders/eagleCavity.frag.glsl?raw'
import march from './shaders/pillars.frag.glsl?raw'
import detail from './shaders/eagleDetail.frag.glsl?raw'

export const sensorPlane=/*glsl*/`
  varying vec2 q;
  void main(){
    q=uv;
    gl_Position=projectionMatrix*vec4(0.,0.,-15100.,1.);
    gl_Position.xy=position.xy*gl_Position.w;
  }`
export function screenLayer(name:string,uniforms:Record<string,T.IUniform>,fragmentShader:string,order:number){
  const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,vertexShader:sensorPlane,fragmentShader,depthWrite:false,
    transparent:true,premultipliedAlpha:true
  }))
  m.frustumCulled=false
  m.name=name
  m.renderOrder=order
  return m
}

// Separate the long paths through smooth gas from the dust volumes.
// The latter output a range field for occultation and fine-scale shading.
// Both targets are composed with the spacecraft before the HDR lens.
export class EagleLayers {
  readonly gas:T.Mesh
  readonly pillars:T.Mesh
  readonly far=new T.Scene()
  readonly close=new T.Scene()
  readonly a:T.WebGLRenderTarget
  readonly b:T.WebGLRenderTarget
  readonly pairedSlices:boolean
  readonly pixel={value:1}
  readonly texel={value:new T.Vector2()}
  focusRange=Infinity
  constructor(private renderer:T.WebGLRenderer,uniforms:Record<string,T.IUniform>,private focal:T.IUniform<number>,
    private quality:()=>number){
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    uniforms.depthSteps={value:type===T.HalfFloatType?256:255}
    this.a=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
    this.b=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,count:2})
    const fields={...uniforms,pixel:this.pixel,texel:this.texel}
    const far=screenLayer('M16 • H II region',fields,common+filaments+region,0)
    const near=screenLayer('M16 • 1A / 1B / 2 / 3',fields,common+march,0)
    const gl=renderer.getContext() as WebGL2RenderingContext
    this.pairedSlices=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<384
    if(this.pairedSlices)near.material.defines.PAIRED_SLICES=1
    for(const quad of [far,near]){
      quad.material.blending=T.NoBlending
      quad.material.transparent=false
      quad.material.depthTest=false
    }
    this.far.add(far)
    this.close.add(near)
    this.gas=screenLayer('M16 • cavity',{...fields,light:{value:this.a.texture}},common+cavity,-1500)
    const surface={clouds:{value:this.b.textures[0]},skin:{value:this.b.textures[1]}}
    Object.assign(uniforms,surface)
    this.pillars=screenLayer('M16 • illuminated ridges',{...fields,...surface},common+detail,-1080)
  }
  release(){
    this.a.setSize(1,1)
    this.b.setSize(1,1)
  }
  render=(camera:T.PerspectiveCamera)=>{
    const r=this.renderer,{width,height}=r.domElement,old=r.getRenderTarget()
    const quality=this.quality(),fine=quality===2
    try{
      if(this.gas.visible){
        const pixels=compact?(fine?490000:285000):(fine?1370000:730000)
        const s=Math.min(.7,Math.sqrt(pixels/width/height))
        this.a.setSize(Math.ceil(s*width),Math.ceil(s*height))
        r.setRenderTarget(this.a)
        r.render(this.far,camera)
      }
      if(this.pillars.visible){
        // Near a ridge even one 0.25-unit voxel can span dozens of
        // pixels. In auto, share the integrated cloud light only where a
        // voxel still spans at least 20 samples on the smaller grid.
        // Filaments, surface relief and the globules stay at lens resolution.
        let pixels=compact?(fine?1430000:735000):(fine?4680000:2140000)
        if(!compact&&quality===0){
          const closePixels=1130000
          const cell=.25*this.focal.value/this.focusRange
          if(cell*Math.min(1,Math.sqrt(closePixels/width/height))>=20)pixels=closePixels
        }
        const s=Math.min(1,Math.sqrt(pixels/width/height))
        this.b.setSize(Math.ceil(s*width),Math.ceil(s*height))
        this.texel.value.set(1/this.b.width,1/this.b.height)
        this.pixel.value=height/(this.focal.value*this.b.height)
        r.setRenderTarget(this.b)
        r.render(this.close,camera)
      }
    }finally{
      r.setRenderTarget(old)
    }
  }
}
