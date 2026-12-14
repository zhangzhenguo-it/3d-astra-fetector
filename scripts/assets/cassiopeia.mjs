// Derive an optically thin, *three-dimensional* emissivity field. Nothing
// in the output is a screen texture. The CXC print gives the corrugations
// of the shell. Webb's two projections constrain which knots are bright,
// not their depth, ion abundance or absolute flux. See docs/assets.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {rng,mix,smooth,clamp,rad,V,TAU} from '../../src/math.ts'
import {remnant} from '../../src/cassiopeia.ts'
const raw=process.env.RAW_DIR||'.work/raw',out=process.env.OUTPUT_DIR||'public/media'
const read=(name,width)=>{
  const result=execFileSync('ffmpeg',['-v','error','-i',resolve(raw,name+'.png'),'-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:16e6})
  assert.equal(result.length,width*2000*3)
  return result
}
const mid=read('miri',2000),near=read('nir',1746)
const glb=readFileSync(resolve(raw,'cxc-2023.glb'))
assert.equal(glb.toString('ascii',0,4),'glTF')
assert.equal(glb.readUInt32LE(8),glb.length)
const end=20+glb.readUInt32LE(12),d=JSON.parse(glb.toString('utf8',20,end))
const pos=d.accessors[d.meshes[0].primitives[0].attributes.POSITION]
assert.equal(pos.count,3860946)
assert.equal(d.bufferViews[pos.bufferView].byteOffset,0)
const points=new Float32Array(glb.buffer,glb.byteOffset+end+8,pos.count*3)
const random=rng(2323279)
const signed=()=>random()*2-1
const gauss=()=>signed()+signed()+signed()
const ratio=remnant.shell/4.99,angle=27.62*rad
const field=remnant.shell/539
const sample=V(),direction=V()
function vertex(i){
  const x=points[3*i],y=points[3*i+1],z=points[3*i+2]
  return sample.set(x*.866+z*.5,-x*.5+z*.866,-y).multiplyScalar(ratio)
}
// Project each half of the CXC surface separately. Blend the depths of
// nearby samples, not just the most extreme spike along the line of sight.
const grid=320,pixels=grid*grid
const weight=new Float32Array(pixels*2),depth=new Float32Array(pixels*2)
const bin=(x,y,front)=>Math.floor(x*14+160)+grid*Math.floor(y*14+160)+(front?pixels:0)
for(let i=0;i<pos.count;i+=3){
  const v=vertex(i)
  if(v.length()>9.6)continue
  const j=bin(v.x,v.y,v.z>0)
  weight[j]++
  depth[j]+=v.z
}
function zBuffer(x,y,front){
  const j=bin(x,y,front)
  let sum=0,w=0
  for(let k=-2;k<=2;k++)for(let i=-2;i<=2;i++){
    const b=j+i+k*grid,p=1/(1+.7*(k*k+i*i))
    sum+=p*depth[b];w+=p*weight[b]
  }
  const edge=Math.sqrt(Math.max(.06,remnant.shell**2-x*x-y*y))*(front?1:-1)
  return mix(edge,sum/Math.max(.01,w),.87*smooth(0,12,w))
}
// Pack a position (1/2048 ly), logarithmic Gaussian half-width, class,
// linear RGB radiance, aspect ratio, oriented major axis and phase seed.
const bytes=Buffer.alloc(16*350000)
let count=0
const stats=[]
const pack=(v,size,kind,color,stretch,axis)=>{
  const o=count++*16
  stats[kind]=(stats[kind]||0)+1
  assert.ok(v.length()<15.99&&o<bytes.length)
  for(let j=0;j<3;j++){
    bytes.writeInt16LE(Math.round(v.getComponent(j)*2048),o+2*j)
    bytes[o+8+j]=clamp(Math.round(255*Math.sqrt(color[j]/2)),0,255)
    bytes.writeInt8(Math.round(127*axis.getComponent(j)),o+12+j)
  }
  bytes[o+6]=clamp(Math.round((Math.log2(size)+10)*24),0,255)
  bytes[o+7]=kind
  bytes[o+11]=clamp(Math.round((stretch-1)*25),0,255)
  bytes[o+15]=random()*256
}
// Dense 3-D clumps, including the lobes that project past the limb. Keep
// them independent of the Webb sight line as the viewer rounds the back.
const normal=V()
for(let i=0;i<37200;i++){
  const v=vertex(Math.floor(random()*pos.count))
  const r=v.length(),jet=smooth(7,9,r)
  const large=random()<.16
  const s=large?.19+.24*random():.028+.069*random()
  const fold=Math.sin(v.y*1.45+.71*v.x+Math.sin(3*v.z))+.48*Math.cos(v.z*1.7-v.y)
  const density=(.22+.78*smooth(-.83,.77,fold))*(.45+.69*random())
  const b=density*(large?.019:.154)*(1-.60*jet)
  const tone=smooth(-.37,.52,Math.sin(v.x*1.37+v.z*.66)+.21*signed())
  const col=[b*mix(.225,1,tone),b*mix(.61,.253,tone),b*mix(1,.081,tone)]
  normal.copy(v).normalize()
  direction.crossVectors(normal,V(.07,.97,.23)).normalize().lerp(normal,.36+.62*jet).normalize()
  v.addScaledVector(normal,gauss()*s*.23)
  pack(v,s,large?0:1,col,1+random()*(large?1.3:3.34),direction)
}
// Register the two mosaics using gas ridges and field stars. Near-IR
// orange/pink knots are strong enough to keep even below a screen pixel.
// The blue, unresolved foreground stars and diffraction spikes are cut.
const cos=Math.cos(angle),sin=Math.sin(angle)
function nebula(x,y,nir){
  const u=Math.floor(x),v=Math.floor(y),width=nir?1746:2000
  if(u<1||u>=width-1||v<1||v>=1999)return [0,0,0]
  const img=nir?near:mid,i=(u+v*width)*3
  const r=img[i]/255,g=img[i+1]/255,b=img[i+2]/255
  const f=nir?smooth(-.05,.105,r-b):smooth(-.31,.018,r-b)
  return [r*f,g*f,b*f]
}
function intensity(x,y,nir){
  const [r,g,b]=nebula(x,y,nir)
  return r+.51*g+.12*b
}
function packet(nir,n){
  const p=V()
  let emitted=0
  for(let i=0;emitted<n;i++){
    assert.ok(i<20e6)
    const x=nir?random()*1746:random()*2000,y=random()*2000
    const [r,g,b]=nebula(x,y,nir)
    if(r<.136)continue
    const sx=nir?988+.939*((x-800)*cos+(y-950)*sin):x
    const sy=nir?1039+.939*((y-950)*cos-(x-800)*sin):y
    const a=(sx-996)*field,c=(1038-sy)*field,rho=Math.hypot(a,c)
    if(rho>10.31)continue
    const dust=!nir&&r>g*1.19&&g>b*1.15
    const green=!nir&&!dust&&g>r*.91&&g>b*1.056
    const hot=nira(r,g,nir)
    const accept=hot*smooth(10.3,8.85,rho)*(nir?1:smooth(.36,.67,r+g))
    if(accept<random())continue
    // Split into neighbouring groups so that a coherent filament stays
    // together across the near/far ambiguity of a single projection.
    const swirl=Math.sin(2.6*a+.61*c+.82*Math.sin(c*2.7))+.7*Math.cos(c*2.8-.42*a)
    const face=green||swirl+.41*signed()>0
    let z=zBuffer(a,c,face)
    const lobe=Math.sin(.77*a+2.08*c)+.84*Math.cos(a*1.44-2.18*c)
    if(dust){
      const outer=remnant.shock+.28*lobe
      z=(face?1:-1)*Math.sqrt(Math.max(.02,outer*outer-rho*rho))+.2*swirl
    }else if(green&&rho<3.6)z=5.6+.26*lobe
    const broad=!nir&&random()<(dust?.79:.22)
    p.set(a,c,z+gauss()*(broad?.26:.046)+.047*Math.sin(a*3.7-c*4.1))
    const h=broad?7:2
    const dx=intensity(x+h,y,nir)-intensity(x-h,y,nir),dy=intensity(x,y+h,nir)-intensity(x,y-h,nir)
    const rot=Math.atan2(dx,dy)-(nir?-angle:0)+signed()*.29
    const tx=Math.cos(rot),ty=Math.sin(rot)
    direction.set(tx,ty,clamp(-(a*tx+c*ty)/(z+(face?.35:-.35)),-1,1)+.27*gauss()).normalize()
    const width=broad?.055+.128*random():nir?.009+.023*random():.019+.047*random()
    const pow=(.34+.95*random())*(broad?.062:nir?.86:.21)
    const tint=green?[.225,.984,.664]:dust?[1.1,.292,.046]:
      nir?[1,.231+.36*g,.088+.34*b]:[.95,.21+.64*g,.086+.66*b]
    pack(p,width,broad?0:nir?3:2,tint.map(v=>v*pow),1.24+random()*(broad?1.34:2.96),direction)
    emitted++
  }
}
function nira(r,g,nir){
  return nir?smooth(.26,.84,r)**2:Math.min(1,(.83*r+.18*g)**2)
}
packet(false,66400)
packet(true,74500)
assert.equal(count,178100)
writeFileSync(resolve(out,'cassiopeia.bin'),bytes.subarray(0,count*16))
console.log('Cas A •',count,'parcels, by scale:',stats)
