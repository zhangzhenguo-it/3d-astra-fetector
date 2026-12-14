import * as T from 'three'
import {rng,TAU,V} from './math'
import {compact} from './files'

// Periodic 3-D fields in the star's own frame. R measures the distance
// between the closest two fronts, G locates rising gas. B and A are
// independent turbulence seeds. Sample the same fields from both sides
// of the limb, including the gas above the optical surface.
export async function convectionField(preload:boolean,seed=69673){
  const random=rng(seed)
  const n=6,step=12,size=n*step,data=new Uint8Array(size**3*4)
  const cells=Array.from({length:n**3},()=>[.08+.84*random(),.08+.84*random(),.08+.84*random()])
  const neighbours=new Float32Array(81)
  // Keep the preceding Sirius shot moving while the volume is prepared.
  // Yield only between cells, preserving the random sequence on every GPU.
  let start=performance.now()
  for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(preload&&performance.now()-start>=2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    let l=0
    for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
      const c=cells[(i+x+n)%n+n*((j+y+n)%n+n*((k+z+n)%n))]
      neighbours[l++]=x+c[0]
      neighbours[l++]=y+c[1]
      neighbours[l++]=z+c[2]
    }
    for(let z=0;z<step;z++)for(let y=0;y<step;y++)for(let x=0;x<step;x++){
      const a=(x+.5)/step,b=(y+.5)/step,c=(z+.5)/step
      let first=8,second=8
      for(let p=0;p<81;p+=3){
        const u=a-neighbours[p],v=b-neighbours[p+1],w=c-neighbours[p+2]
        const d=u*u+v*v+w*w
        if(d<first){second=first;first=d}
        else if(d<second)second=d
      }
      const idx=4*(i*step+x+size*(j*step+y+size*(k*step+z)))
      data[idx]=Math.min(255,396*(Math.sqrt(second)-Math.sqrt(first)))
      data[idx+1]=255*Math.max(0,1-first*1.46)
      data[idx+2]=256*random()
      data[idx+3]=256*random()
    }
  }
  const texture=new T.Data3DTexture(data,size,size,size)
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

// Bundles fan from a common footpoint, with a dense fringe of short
// rising filaments beneath the wider, more tenuous streaming material.
export function windGeometry(){
  const random=rng(5340)
  const plane=new T.PlaneGeometry(2,1,1,compact?15:24)
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position',plane.getAttribute('position'))
  const roots=[],turns=[],seeds=[]
  const count=compact?490:920
  for(let i=0;i<count;i++){
    const z=2*(i+.5)/count-1,az=i*2.39996323,r=Math.sqrt(1-z*z)
    const u=V(Math.sin(az)*r,z,Math.cos(az)*r)
    const axis=V().crossVectors(u,V(0,1,0)).normalize().applyAxisAngle(u,TAU*random())
    const gust=i%5===0
    const reach=gust?.43+1.46*random()**2:.044+.206*random()**2
    const size=gust?.012+.032*random():.003+.011*random()
    const phase=TAU*random(),slant=(random()-.5)*.65
    const n=gust?9:5
    for(let j=0;j<n;j++){
      const spread=(j/n-.5)*size*2
      const root=u.clone().addScaledVector(axis,spread).normalize()
      roots.push(root.x,root.y,root.z)
      turns.push(axis.x,axis.y,axis.z,slant+spread*5)
      seeds.push(reach*(.75+.29*random()),size*(.26+.91*random()),phase+.58*random(),random())
    }
  }
  for(const [key,array,width] of [['origin',roots,3],['bearing',turns,4],['parcel',seeds,4]] as const){
    geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(array),width))
  }
  geo.instanceCount=roots.length/3
  plane.dispose()
  return geo
}
