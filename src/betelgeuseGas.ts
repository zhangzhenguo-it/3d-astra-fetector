import * as T from 'three'
import {compact} from './files'
import {rng,TAU,V} from './math'

// A tileable 3-D turbulent flow. Three independent velocity components
// distort the layers together. The fourth channel carries finer density
// variations. Build in slices to avoid blocking the preceding flyby.
export async function turbulence(preload:boolean){
  const random=rng(39801),n=compact?64:96
  const field=new Float32Array(n**3*4)
  let start=performance.now()
  for(const [step,weight,fine] of [[16,.68,.42],[8,.31,.336],[4,.156,.242],[2,.086,.177]]){
    const size=n/step,grid=new Float32Array(size**3*4)
    for(let i=0;i<grid.length;i++){
      if(preload&&(i&65535)===0&&performance.now()-start>2){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      grid[i]=random()*2-1
    }
    const curve=Array.from({length:step},(_,i)=>i*i*(3*step-2*i)/step**3)
    for(let z=0;z<n;z++){
      if(preload&&performance.now()-start>2){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      const z0=Math.floor(z/step),z1=(z0+1)%size,fz=curve[z%step]
      for(let y=0;y<n;y++){
        const y0=Math.floor(y/step),y1=(y0+1)%size,fy=curve[y%step]
        const a=(z0*size+y0)*size*4,b=(z0*size+y1)*size*4
        const c=(z1*size+y0)*size*4,d=(z1*size+y1)*size*4
        let i=(z*n+y)*n*4
        for(let x=0;x<size;x++){
          let j=x*4,k=(x+1)%size*4
          for(let h=0;h<4;h++,j++,k++){
            const w=h===3?fine:weight
            const v0=((grid[a+j]*(1-fy)+grid[b+j]*fy)*(1-fz)+(grid[c+j]*(1-fy)+grid[d+j]*fy)*fz)*w
            const v1=((grid[a+k]*(1-fy)+grid[b+k]*fy)*(1-fz)+(grid[c+k]*(1-fy)+grid[d+k]*fy)*fz)*w
            for(let u=0;u<step;u++)field[i+u*4+h]+=v0+(v1-v0)*curve[u]
          }
          i+=step*4
        }
      }
    }
  }
  // The last octave has exactly one sample per voxel. Add it directly
  // while packing the texture, avoiding another full 3-D float grid.
  // Round at the same points as the coarser Float32 grids.
  const data=new Uint8Array(field.length)
  for(let i=0;i<data.length;i++){
    if(preload&&(i&65535)===0&&performance.now()-start>2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const grain=Math.fround(random()*2-1)*((i&3)===3?.132:.044)
    data[i]=Math.min(255,Math.max(0,128+142*Math.fround(field[i]+grain)))
  }
  const texture=new T.Data3DTexture(data,n,n,n)
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.generateMipmaps=texture.needsUpdate=true
  return texture
}

// A bundle shares the same base, launch time and radial acceleration.
// Its strands separate into twisting sheets as gas escapes the photosphere.
export function ejection(){
  const random=rng(20190918)
  const strip=new T.PlaneGeometry(2,1,1,compact?72:144)
  const origins:number[]=[],shapes:number[]=[],strands:number[]=[]
  const count=compact?29:52
  for(let i=0;i<count;i++){
    const angle=TAU*i/count+random()*.29,spread=Math.sqrt(random())
    const seed=TAU*random(),winding=(.62+random()*1.24)*(random()<.5?-1:1)
    const height=.235+.404*random(),onset=80+16*random()
    const n=compact?19:35
    for(let j=0;j<n;j++){
      const f=random(),g=f-.5
      const v=angle+g*.31+.121*(random()-.5)
      origins.push(Math.cos(v),Math.sin(v),spread+g*.135,seed+.73*g+.28*(random()-.5))
      shapes.push(height*(.97+.127*g+.051*random()),winding+.076*(random()-.5),onset+g*4+1.7*(random()-.5),f)
      strands.push(random(),.00091+.0235*random()**2.45,random(),random())
    }
  }
  // Keep the finest cores in the main multisampled view. Isolate only
  // the broad, overlapping sheets so their light can be integrated once.
  function bundle(broad:boolean){
    const geo=new T.InstancedBufferGeometry()
    geo.setIndex(strip.index)
    geo.setAttribute('position',strip.getAttribute('position'))
    const keep=(_:number,i:number)=>(strands[i-i%4+1]>.0046)===broad
    for(const [name,data] of [['source',origins],['evolution',shapes],['filament',strands]] as const){
      geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data.filter(keep)),4))
    }
    geo.instanceCount=geo.getAttribute('source').count
    return geo
  }
  const fine=bundle(false),sheets=bundle(true)
  strip.dispose()
  return {fine,sheets}
}

// Clumps of successive streamlines anchored to the same rising parcel.
// The mesh is a view-facing cross-section, with twist, expansion and
// acceleration evaluated in the frame of the star, not the screen.
export function winds(){
  const random=rng(88792)
  const strip=new T.PlaneGeometry(2,1,1,compact?20:36)
  const mesh=new T.InstancedBufferGeometry()
  mesh.setIndex(strip.index)
  mesh.setAttribute('position',strip.getAttribute('position'))
  const feet=[],side=[],parcels=[]
  const count=compact?452:904
  for(let i=0;i<count;i++){
    const h=(i+.5)*2/count-1,a=i*2.39996323,r=Math.sqrt(1-h*h)
    const n=V(Math.cos(a)*r,Math.sin(a)*r,h)
    const cross=V().crossVectors(n,V(0,1,0)).normalize().applyAxisAngle(n,TAU*random())
    const along=V().crossVectors(n,cross)
    const long=i%7===0,phase=TAU*random(),slant=random()-.5
    const ht=long?.26+random()**2*1.09:.042+random()**2*.224
    const size=long?.029+random()*.077:.0036+.024*random()
    const strands=long?13:6
    for(let j=0;j<strands;j++){
      const spread=(j/strands-.5)
      const root=n.clone().addScaledVector(cross,spread*size*1.2).addScaledVector(along,size*(random()-.5)).normalize()
      feet.push(root.x,root.y,root.z)
      side.push(cross.x,cross.y,cross.z,slant+spread*.21)
      parcels.push(ht*(.73+.4*random()),size*(.07+.79*random()**2),phase+spread*.31,random())
    }
  }
  for(const [name,arr,n] of [['foot',feet,3],['bend',side,4],['parcel',parcels,4]] as const){
    mesh.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(arr),n))
  }
  mesh.instanceCount=feet.length/3
  strip.dispose()
  return mesh
}
