import * as T from 'three'
import {compact} from './files'
import {rng,TAU} from './math'
import common from './shaders/centre.glsl?raw'
import galaxy from './shaders/galaxy.glsl?raw'
import stars from './shaders/galaxyStars.vert.glsl?raw'
import light from './shaders/galaxyStars.frag.glsl?raw'

type Work=Array<()=>void>
type Uniforms=Record<string,T.IUniform>

// Samples represent individual bright giants nearby, unresolved stellar
// associations at large distances. Keep the same 3D catalogue through
// every change of exposure and viewport.
export function galaxyStars(uniforms:Uniforms,queue:Work){
  const rand=rng(1327301)
  const disk=compact?315000:774000,bulge=compact?68000:163000
  const halo=compact?22000:58000,deep=compact?67000:138000
  const total=disk+bulge+halo+deep
  const origin=new Float32Array(total*3)
  // Retain full positional precision. The four dimensionless catalogue
  // fields fit in normalized 16-bit channels, including the bright tail.
  const spectrum=new T.BufferAttribute(new Uint16Array(total*4),4,true)
  let angle=0,r=0,spread=0,heat=0
  const normal=()=>rand()+rand()+rand()-1.5
  for(let start=0;start<total;start+=4096)queue.push(()=>{
    for(let i=start;i<Math.min(total,start+4096);i++){
      let x,y,z,kind,bias=0
      if(i<disk){
        const grouped=i>=disk*.435
        if(!grouped||i%19===0){
          // Form associations in the unwound frame of the density field.
          // Leave a fraction among the fainter, interleaved gas spurs.
          angle=grouped&&rand()<.62?(rand()<.5?0:Math.PI)+.63*normal():TAU*rand()
          r=grouped?.248+.856*rand()**.88:1.134*rand()**.61
          spread=.00089+.0159*rand()**2.3
          heat=rand()
        }
        const phi=angle+(grouped?normal()*spread*3:0)
        const rho=r+(grouped?spread*normal():0)
        x=rho*Math.cos(phi)
        y=rho*Math.sin(phi)
        z=(grouped?.0047:.014+.054*rand()**2.3)*normal()
        kind=grouped?1:0
        bias=heat
      }else if(i<disk+bulge){
        const a=TAU*rand(),lat=rand()*2-1
        const r=.00079+.443*rand()**2.25,f=r*Math.sqrt(1-lat*lat)
        const b=i%3===0
        const dx=f*Math.cos(a),dy=f*Math.sin(a)*(b?.227:.73)
        x=.892*dx+.453*dy
        y=-.453*dx+.892*dy
        z=r*lat*(b?.173:.51)
        kind=2
      }else{
        const field=i>=disk+bulge+halo
        const a=TAU*rand(),lat=rand()*2-1
        const r=field?120+rand()*868:Math.exp(-3.61+6.51*rand()),f=r*Math.sqrt(1-lat*lat)
        x=f*Math.cos(a)
        y=f*Math.sin(a)
        z=r*lat
        kind=field?4:3
      }
      origin[3*i]=x
      origin[3*i+1]=y
      origin[3*i+2]=z
      spectrum.setXYZW(i,kind*.25,rand(),rand(),kind<=1?bias:rand())
    }
  })
  const g=new T.BufferGeometry()
  // The deep field ends at 988 disk radii. Three sorts even uncullable
  // geometry and would otherwise scan the whole catalogue on first draw.
  g.boundingSphere=new T.Sphere(new T.Vector3(),988)
  g.setAttribute('position',new T.BufferAttribute(origin,3))
  g.setAttribute('spectrum',spectrum)
  const mesh=new T.Points(g,new T.ShaderMaterial({
    uniforms,defines:{MOBILE:compact?1:0},vertexShader:common+galaxy+stars,fragmentShader:light,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=-1930
  mesh.name='Milky Way • resolved populations, halo and deep field'
  return mesh
}
