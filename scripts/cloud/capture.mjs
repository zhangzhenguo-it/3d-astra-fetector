// Chrome-side code. Pack 4 limited-range BT.709 bytes per RGBA pixel on
// the GPU. A 4K frame crosses loopback as 12.4 MB of NV12, never as JSON,
// a screenshot or a network request to the coordinator.
export function prepareCapture({width,height,fps,model,probe=false}){
  // A blank-page probe exercises both kinds of context without loading Astra.
  const source=probe?document.createElement('canvas').getContext('webgl2'):window.stage.cinema.renderer.getContext()
  if(!source)throw Error('Missing WebGL 2 for scene')
  const target=probe?new OffscreenCanvas(1,1):new OffscreenCanvas(width/4,height*3/2)
  const gl=target.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false})
  if(!gl)throw Error('Missing WebGL 2 for NV12 conversion')
  // Playwright serializes this function. The model comes from the isolated GPU.
  const expected=new RegExp('\\bNVIDIA\\b.*\\b'+model+'\\b','i')
  for(const context of [source,gl]){
    const ext=context.getExtension('WEBGL_debug_renderer_info')
    const renderer=ext&&context.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    if(!expected.test(renderer)||/SwiftShader|llvmpipe|softpipe|lavapipe/i.test(renderer))
      throw Error('Expected hardware WebGL on NVIDIA '+model+', found '+renderer)
  }
  if(probe)return
  // The player also has an element named "fps". Never use a browser global
  // as the time base for an exposure.
  if(!Number.isInteger(fps)||fps<=0)throw Error('Missing capture frame rate')
  const program=gl.createProgram()
  function compile(type,code){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  compile(gl.VERTEX_SHADER,`#version 300 es
    void main(){
      gl_Position=vec4(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0,0,1);
    }`)
  compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    precision highp int;
    uniform highp sampler2D rgb;
    out vec4 packedBytes;
    const vec3 luma=vec3(.2126,.7152,.0722);
    vec3 pixel(int x,int y){return texelFetch(rgb,ivec2(x,y),0).rgb;}
    float Y(int x,int y){return 16.+219.*dot(luma,pixel(x,y));}
    vec2 UV(int x,int y){
      vec3 c=.25*(pixel(x,y)+pixel(x+1,y)+pixel(x,y+1)+pixel(x+1,y+1));
      return 128.+112.*(c.br-dot(luma,c))/(1.-luma.br);
    }
    void main(){
      int x=int(gl_FragCoord.x)*4, y=int(gl_FragCoord.y), h=textureSize(rgb,0).y;
      if(y<h)packedBytes=vec4(Y(x,y),Y(x+1,y),Y(x+2,y),Y(x+3,y))/255.;
      else {
        int row=(y-h)*2;
        packedBytes=vec4(UV(x,row),UV(x+2,row))/255.;
      }
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.disable(gl.DITHER)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,width,height)
  // texSubImage2D and readPixels both use row zero first. With UNPACK_FLIP_Y
  // off, row zero in the returned byte stream is the top of the source.
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  const data=new Uint8Array(width*height*3/2)
  window.astraCapture=async ({first,frames})=>{
    let signal=false
    for(let i=first;i<first+frames;i++){
      const image=await window.astraExpose(i/fps)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,image)
      gl.drawArrays(gl.TRIANGLES,0,3)
      gl.readPixels(0,0,target.width,target.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(source.isContextLost()||gl.isContextLost()||gl.getError()||source.getError())throw Error('GPU error at frame '+i)
      // Check the scene away from the captions and corner graphics.
      if(!signal){
        for(let k=width*Math.floor(height/3);k<width*Math.floor(height*2/3);k+=509){
          if(data[k]>18){signal=true;break}
        }
        if(!signal&&i===first+frames-1)throw Error('Blank scene at frame '+first)
      }
      // Chrome accounts the Blob's bytes outside the JS heap. Release retired
      // uploads regularly so a long 4K take cannot exhaust the Blob store.
      if(i%20===0)window.gc()
      const response=await fetch('/frames/'+i,{method:'POST',body:new Blob([data]),cache:'no-store'})
      if(!response.ok)throw Error('Encoder refused frame '+i)
    }
  }
}
