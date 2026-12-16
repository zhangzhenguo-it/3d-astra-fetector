import * as T from 'three'
import {donorSurface,gravityNormal} from './cygnus'
import {rng,TAU,V} from './math'
import {compact} from './files'

// A radius and normal atlas for the tenuous gas and lensed images. The
// optical surface itself is displaced geometry. All three use the same
// equipotential, including the much lower gravity at the inner nose.
export async function donorGeometry(preload:boolean){
  if(preload)await new Promise(requestAnimationFrame)
  const w=compact?256:384,h=w/2,stride=w+1,count=stride*(h+1)
  const radius=donorSurface()
  const mesh=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*3),3)
  const norm=new T.BufferAttribute(new Float32Array(count*3),3)
  const triangles=new (count>65535?Uint32Array:Uint16Array)(6*w*(h-1))
  const acceleration=new Float32Array(count)
  const map=new Uint8Array(w*h*4)
  const p=V(),cosine=Math.cos(Math.PI/2)
  // Construct the polar grid along with the displaced surface. Avoid
  // allocating, rotating and then rewriting a temporary sphere in a
  // single frame of the preceding shot.
  let next=0,start=0
  for(let i=0;i<count;i++){
    if(preload&&i%2048===0&&performance.now()-start>3){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const x=i%stride,row=Math.floor(i/stride),y=h-row
    if(x<w&&row<h){
      const below=i+stride
      if(row>0){
        triangles[next++]=i+1
        triangles[next++]=i
        triangles[next++]=below+1
      }
      if(row<h-1){
        triangles[next++]=i
        triangles[next++]=below
        triangles[next++]=below+1
      }
    }
    // The first meridian starts at -X and winds via -Y.
    const theta=row/h*Math.PI,phi=x/w*TAU,s=Math.sin(theta)
    // Round the unit sphere and its quarter turn as the original two
    // Float32 position buffers did, including the polar texels.
    const pole=Math.fround(Math.cos(theta)),equator=Math.fround(Math.sin(phi)*s)
    p.set(Math.fround(-Math.cos(phi)*s),Math.fround(pole*cosine-equator),Math.fround(pole+equator*cosine)).normalize()
    const r=radius(p.x,p.y,p.z)
    p.multiplyScalar(r)
    pos.setXYZ(i,p.x,p.y,p.z)
    const g=gravityNormal(p.x,p.y,p.z)
    acceleration[i]=g.length()
    g.normalize()
    norm.setXYZ(i,g.x,g.y,g.z)
    if(x<w&&y<h){
      const k=4*(x+y*w)
      map[k]=Math.round(127.5*(g.x+1))
      map[k+1]=Math.round(127.5*(g.y+1))
      map[k+2]=Math.round(127.5*(g.z+1))
      map[k+3]=Math.round((r-.36)*1530)
    }
  }
  mesh.setIndex(new T.BufferAttribute(triangles,1))
  mesh.setAttribute('position',pos)
  mesh.setAttribute('normal',norm)
  mesh.setAttribute('gravity',new T.BufferAttribute(acceleration,1))
  mesh.computeBoundingSphere()
  const surface=new T.DataTexture(map,w,h)
  surface.magFilter=surface.minFilter=T.LinearFilter
  surface.wrapS=T.RepeatWrapping
  surface.needsUpdate=true
  return {mesh,surface}
}

function ribbons(segments:number){
  const plane=new T.PlaneGeometry(2,1,1,segments)
  const g=new T.InstancedBufferGeometry()
  g.setIndex(plane.index)
  g.setAttribute('position',plane.getAttribute('position'))
  plane.dispose()
  return g
}
function attribute(geo:T.InstancedBufferGeometry,key:string,array:number[],size=4){
  geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(array),size))
}

// Filaments start just below their own patch of photosphere. The cone
// facing the accretor feeds a separately integrated, lagging stream.
export function outflow(captured:boolean){
  const random=rng(captured?226868:1971)
  const g=ribbons(captured?(compact?48:76):(compact?13:21))
  const n=captured?(compact?510:960):(compact?2200:4200)
  const radius=donorSurface()
  const roots=[],seeds=[]
  for(let i=0;i<n;i++){
    const az=i*2.39996323,x=captured?1-.126*random()**1.6:1-2*(i+.5)/n
    const s=Math.sqrt(1-x*x),y=s*Math.cos(az),z=s*Math.sin(az)
    const r=radius(x,y,z)
    roots.push(x*r,y*r,z*r,r)
    const gust=i%4===0
    const extent=captured?1:gust?.16+1.14*random()**2:.019+.134*random()**1.5
    const width=captured?.0015+.012*random()**2:gust?.004+.017*random():.0011+.0056*random()
    seeds.push(extent,width,TAU*random(),random())
  }
  attribute(g,'root',roots)
  attribute(g,'seed',seeds)
  g.instanceCount=n
  return g
}

// One continuous outflow on each pole, from the collimation region to
// a few full orbital windings. The shader evaluates the retarded phase at
// every vertex, so seeking does not reset the bends or knots.
export function jetGeometry(){
  const g=ribbons(compact?368:640),seeds=[]
  const random=rng(202604)
  for(const sign of [-1,1]){
    // Central spine, soft outer cocoon, and counter-wound flux strands.
    seeds.push(sign,0,0,0,sign,1,0,0)
    const count=compact?15:28
    for(let i=0;i<count;i++)seeds.push(sign,2+random(),random()*TAU,(i%2?1:-1)*(.64+random()*.78))
  }
  attribute(g,'strand',seeds)
  g.instanceCount=seeds.length/4
  return g
}

// Modest differential parallax at great distances, very fast nearby.
// Populate a long cylinder around this flight path, with no periodic
// wrap and no screen-space recycling of stars.
export function crossingField(heading:T.Vector3,length:number,seed=6432,deferred?:(()=>void)[]){
  const g=new T.BufferGeometry(),p=V()
  const random=rng(seed)
  const x=V().crossVectors(heading,V(0,0,1)).normalize()
  const y=V().crossVectors(heading,x)
  const n=compact?26000:49000
  const points=new Float32Array(n*3),spectrum=new Float32Array(n*4)
  function populate(start:number,end:number){
    for(let i=start;i<end;i++){
      const offset=(random()-.5)*6200+length*.5+length*(random()-.5)
      const r=42+Math.sqrt(random())*2280,a=random()*TAU
      p.copy(heading).multiplyScalar(offset).addScaledVector(x,r*Math.cos(a)).addScaledVector(y,r*Math.sin(a))
      p.toArray(points,i*3)
      spectrum[i*4]=random()
      spectrum[i*4+1]=random()**8
      spectrum[i*4+2]=random()*TAU
      spectrum[i*4+3]=random()*.53+.47
    }
  }
  // Preloading spreads the star field over several frames. On a resize
  // or direct seek we need every point immediately, in the same order.
  if(deferred){
    const batch=6144
    for(let i=0;i<n;i+=batch)deferred.push(()=>populate(i,Math.min(i+batch,n)))
  }else populate(0,n)
  g.setAttribute('position',new T.BufferAttribute(points,3))
  g.setAttribute('spectrum',new T.BufferAttribute(spectrum,4))
  return g
}
