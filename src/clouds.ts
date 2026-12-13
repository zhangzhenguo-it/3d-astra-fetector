import * as T from 'three'
import { compact } from './files'
import { halfH, pulse, rng, smooth, V } from './math'
import { noiseMap } from './workshop'
import fragmentShader from './shaders/climb.frag.glsl?raw'

// One tiled volume in the local horizontal plane. Bake both extinction
// and the light reaching each cell from the rising sun, not a camera view.
function weather(){
  const n=compact?96:128,h=compact?36:48,layer=n*h
  const field=new Float32Array(n*layer)
  const random=rng(58302)
  for(let octave=0;octave<5;octave++){
    const s=4<<octave,sy=Math.max(2,s/2),gain=.53**octave
    const samples=Float32Array.from({length:s*(sy+1)*s},()=>random()*2-1)
    const axes=(len:number,steps:number)=>Array.from({length:len},(_,i)=>{
      const q=i*steps/len,k=Math.floor(q)
      return {a:k,b:len===h?k+1:(k+1)%steps,t:smooth(0,1,q-k)}
    })
    const flat=axes(n,s),vert=axes(h,sy)
    let k=0
    for(const z of flat)for(const y of vert){
      const r00=(z.a*(sy+1)+y.a)*s,r01=(z.a*(sy+1)+y.b)*s
      const r10=(z.b*(sy+1)+y.a)*s,r11=(z.b*(sy+1)+y.b)*s
      for(const x of flat){
        const a=samples[r00+x.a]*(1-x.t)+samples[r00+x.b]*x.t
        const b=samples[r01+x.a]*(1-x.t)+samples[r01+x.b]*x.t
        const c=samples[r10+x.a]*(1-x.t)+samples[r10+x.b]*x.t
        const d=samples[r11+x.a]*(1-x.t)+samples[r11+x.b]*x.t
        field[k++]+=gain*((a*(1-y.t)+b*y.t)*(1-z.t)+(c*(1-y.t)+d*y.t)*z.t)
      }
    }
  }
  const data=new Uint8Array(field.length*2)
  for(let i=0;i<field.length;i++){
    const y=(Math.floor(i/n)%h)/(h-1)
    const body=field[i]+.07-1.47*(y-.29)**2
    field[i]=smooth(-.065,.48,body)*smooth(0,.13,y)*smooth(1,.65,y)
    data[2*i]=Math.round(255*field[i])
  }
  for(let z=0;z<n;z++)for(let y=0;y<h;y++)for(let x=0;x<n;x++){
    let optical=0
    for(let j=1;j<14&&y+j<h;j++){
      const i=(z+n-(j>>1))%n*layer+(y+j)*n+(x+n-j)%n
      optical+=field[i]
    }
    data[(z*layer+y*n+x)*2+1]=Math.round(255*Math.exp(-18*optical/h))
  }
  const volume=new T.Data3DTexture(data,n,h,n)
  volume.format=T.RGFormat
  volume.wrapS=volume.wrapR=T.RepeatWrapping
  volume.magFilter=T.LinearFilter
  volume.minFilter=T.LinearMipmapLinearFilter
  volume.generateMipmaps=true
  volume.needsUpdate=true
  return volume
}

export class CloudDeck{
  readonly mesh:T.Mesh
  private readonly u={
    weather:{value:weather()},detail:{value:noiseMap(19719,256)},
    frame:{value:new T.Vector2()},axis:{value:V()},tangent:{value:0},air:{value:1},
    altitude:{value:0},offset:{value:new T.Vector2()},heading:{value:0},opacity:{value:0}
  }
  constructor(scene:T.Scene){
    const mat=new T.ShaderMaterial({
      uniforms:this.u,defines:{STEPS:compact?14:24},
      vertexShader:`
        uniform vec2 frame;
        varying vec3 viewRay;
        void main(){
          viewRay=vec3(position.xy*frame,-1.);
          gl_Position=projectionMatrix*vec4(viewRay*450.,1.);
        }`,
      fragmentShader,transparent:true,depthWrite:false
    })
    this.mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    this.mesh.frustumCulled=false
    this.mesh.visible=false
    this.mesh.renderOrder=-12
    scene.add(this.mesh)
  }
  update(t:number,ar:number,km:number,axis:T.Vector3,tangent:number,yaw:number,air:number){
    const u=this.u
    u.opacity.value=pulse(10.7,17.8,33.8,54.4,t)
    this.mesh.visible=u.opacity.value>0
    if(!this.mesh.visible)return
    u.frame.value.set(ar*halfH,halfH)
    u.axis.value.copy(axis)
    u.tangent.value=tangent
    u.air.value=air
    u.altitude.value=km
    u.offset.value.set(3.73+km*(.026+.23*smooth(13,42,t)),5.8+.006*t+.034*km)
    u.heading.value=yaw
  }
}
