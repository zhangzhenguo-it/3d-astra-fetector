import * as T from 'three'
import {screenLayer} from './eagleLayers'
import {compact} from './files'

// Broad emission knots can overlap hundreds of times along one ray.
// Integrate only these two additive bands without the ship's MSAA depth
// buffer. The fine filaments, absorbing fronts and perforated sheet keep
// the main sensor's resolution and depth ordering.
export class EjectaLayers {
  readonly image:T.Mesh
  private targets:T.WebGLRenderTarget[]
  constructor(private renderer:T.WebGLRenderer,private gas:T.Group,
    private focal:T.IUniform<number>,private quality:()=>number){
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.targets=[1,2].map(()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
    const [knots,glow]=this.targets
    const image=screenLayer('Cas A • extended emission',{
      knots:{value:knots.texture},glow:{value:glow.texture}
    },`
      uniform sampler2D knots,glow;
      varying vec2 q;
      void main(){
        gl_FragColor=vec4(texture2D(knots,q).rgb+texture2D(glow,q).rgb,0.);
      }`,-97)
    this.image=image
  }
  release(){
    for(const target of this.targets)target.setSize(1,1)
  }
  render=(camera:T.PerspectiveCamera)=>{
    const r=this.renderer,old=r.getRenderTarget(),mask=camera.layers.mask
    const {width,height}=r.domElement,focal=this.focal.value
    const fine=this.quality()===2
    try{
      for(const [i,target] of this.targets.entries()){
        const pixels=i===0?(fine?2400000:1530000):(fine?680000:390000)
        const scale=Math.min(1,Math.sqrt(pixels*(compact?.55:1)/(width*height)))
        target.setSize(Math.ceil(width*scale),Math.ceil(height*scale))
        this.focal.value=focal*target.height/height
        camera.layers.set(i+1)
        r.setRenderTarget(target)
        r.clear()
        r.render(this.gas,camera)
      }
    }finally{
      this.focal.value=focal
      camera.layers.mask=mask
      r.setRenderTarget(old)
    }
  }
}
