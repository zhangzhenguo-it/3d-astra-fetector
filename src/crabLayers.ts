import * as T from 'three'

// Smooth additive gas needs no multisample depth buffer. Accumulate it
// separately from the solid spacecraft, then add its linear radiance before
// the lens, bloom and film response. Fine filaments keep full resolution.
export class CrabLayers {
  readonly scene=new T.Scene()
  private readonly sizes=[1,2,7]
  private readonly targets:T.WebGLRenderTarget[]
  readonly image:T.Mesh
  constructor(private renderer:T.WebGLRenderer,volume:T.Group,private focal:T.IUniform<number>){
    this.scene.add(volume)
    const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
    this.targets=this.sizes.map(()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type}))
    const [fine,knots,glow]=this.targets
    this.image=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{fine:{value:fine.texture},knots:{value:knots.texture},glow:{value:glow.texture}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 q;
        void main(){
          q=uv;
          gl_Position=projectionMatrix*vec4(0.,0.,-15000.,1.);
          gl_Position.xy=position.xy*gl_Position.w;
        }`,
      fragmentShader:`
        uniform sampler2D fine,knots,glow;
        varying vec2 q;
        void main(){
          gl_FragColor=vec4(texture2D(fine,q).rgb+texture2D(knots,q).rgb+texture2D(glow,q).rgb,1.);
        }`
    }))
    this.image.frustumCulled=false
    this.image.renderOrder=-104
  }
  release(){
    // Discard only the GPU buffers. Seeking back reuses the same textures
    // and programs, with the current viewport dimensions.
    for(const layer of this.targets)layer.setSize(1,1)
  }
  render=(camera:T.PerspectiveCamera)=>{
    const r=this.renderer,canvas=r.domElement,mask=camera.layers.mask
    const target=r.getRenderTarget(),focal=this.focal.value
    try{
      for(let i=0;i<this.targets.length;i++){
        const layer=this.targets[i]
        // Give the smooth blue continuum about 216 rows even on smaller
        // screens, up to a third of the drawing buffer height.
        const scale=i===2?Math.min(this.sizes[i],Math.max(3,canvas.height/216)):this.sizes[i]
        layer.setSize(Math.ceil(canvas.width/scale),Math.ceil(canvas.height/scale))
        // The shader measures a pixel's footprint using the focal length
        // in this layer's pixels. Cube-map captures keep their own focal.
        this.focal.value=focal*layer.height/canvas.height
        r.setRenderTarget(layer)
        r.clear()
        camera.layers.set(i)
        r.render(this.scene,camera)
      }
    }finally{
      this.focal.value=focal
      camera.layers.mask=mask
      r.setRenderTarget(target)
    }
  }
}
