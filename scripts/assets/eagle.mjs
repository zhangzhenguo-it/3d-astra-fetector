// npm dependencies are unchanged. Supply the four credited sources in
// RAW_DIR (see docs/assets.en.md), a C++17 compiler and ffmpeg.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {strict as assert} from 'node:assert'
import {gzipSync} from 'node:zlib'
import {clamp,mix,rad,rng,smooth,unit,V} from '../../src/math.ts'

const source=file=>resolve(process.env.RAW_DIR||'.work/m16',file)
const hashes={
  'pillars.stl':'7895b0b7446b5793e51b4bc560f6a90b26ef8cfef70fcc39ef5017616f5d4489',
  'wfi.jpg':'a740601e5c860b8c5b483e000a40813b25266c891e55e7dca33f66ccdc2bdb24',
  'hst.jpg':'3dfcd16bb0a6cf11fb09d51d81686156d3a23401deef335a2613f5689992ff20',
  'nir.jpg':'d2a36e72ecb9bb0653159b29860105bda1fcaf95167c7915f56eafe54f19ec2f'
}
for(const [name,hash] of Object.entries(hashes)){
  assert.equal(createHash('sha256').update(readFileSync(source(name))).digest('hex'),hash,name)
}
const random=rng(661116),gauss=()=>random()+random()+random()-1.5
const byte=x=>Math.round(unit(x)*255)
const contents=[]
function add(name,array){
  console.log(name,array.byteLength)
  contents.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength))
}
const bin=source('density'),raw=source('density.raw')
execFileSync(process.env.CXX||'c++',['-O3','-std=c++17','scripts/assets/pillars.cpp','-o',bin])
execFileSync(bin,[source('pillars.stl'),raw],{stdio:'inherit'})
const volumes=readFileSync(raw)
const voxels=volumes.subarray(0,208*320*384*2),bank=volumes.subarray(voxels.length)
assert.equal(bank.length,176*160*192*2)
add('Pillars and UV exposure',voxels)
add('Molecular cloud and wind shadows',bank)

// Streamers start on illuminated surface cells. Keep a spread of short,
// dense tufts and a much sparser family of long escaping filaments.
const fibres=[],stars=[]
for(let i=0;i<voxels.length;i+=2){
  const light=voxels[i+1]/255
  if(Math.abs(voxels[i]-104)>3||light<.091||random()>.316*light)continue
  const p=i/2,x=p%208,y=Math.floor(p/208)%320,z=Math.floor(p/(208*320))
  const n=V(...[2,416,416*320].map(dx=>voxels[i+dx]-voxels[i-dx])).normalize()
  fibres.push((x+random())/4-26,(y+random())/4-31,(z+random())/4-30,light,
    n.x,n.y,n.z,random())
}

// A tileable 3-D fractal. Pre-integrating six scales keeps the marching
// cost independent of the number of octaves. The other channels carry
// an uncorrelated pair of distortions and a high-frequency ridge field.
function turbulence(){
  const size=80,field=new Float32Array(size**3*4)
  for(const n of [4,8,16,32,64,80]){
    const a=Float32Array.from({length:n*n*n*4},()=>gauss())
    const weight=(n/4)**-.62
    function index(i,j,k){return 4*((i%n)+n*((j%n)+n*(k%n)))}
    for(let k=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=i*n/size,y=j*n/size,z=k*n/size
      const u=Math.floor(x),v=Math.floor(y),w=Math.floor(z)
      const dx=smooth(0,1,x-u),dy=smooth(0,1,y-v),dz=smooth(0,1,z-w)
      const p=4*(i+size*(j+k*size))
      for(let c=0;c<4;c++){
        const row=(j,k)=>mix(a[index(u,j,k)+c],a[index(u+1,j,k)+c],dx)
        const plane=k=>mix(row(v,k),row(v+1,k),dy)
        const f=mix(plane(w),plane(w+1),dz)
        field[p+c]+=c===3?(.36-Math.abs(f))*Math.sqrt(weight):f*weight
      }
    }
  }
  const data=Buffer.alloc(field.length)
  for(let c=0;c<4;c++){
    let avg=0,ss=0
    for(let i=c;i<field.length;i+=4){avg+=field[i];ss+=field[i]**2}
    avg/=size**3
    const sigma=Math.sqrt(ss/size**3-avg*avg)
    for(let i=c;i<field.length;i+=4)data[i]=byte(.5+(field[i]-avg)*.178/sigma)
  }
  return data
}
add('Gas turbulence',turbulence())

// Separate point sources from the slowly varying gas. These sample
// coordinates come from the published fields. Depth and colour temperature
// along the line of sight are illustrative, not catalogued parallaxes.
const coefficients=source('eagle-fields')
execFileSync(process.env.CXX||'c++',['-O3','-std=c++17','scripts/assets/eagle-fields.cpp','-o',coefficients])
const fields=[]
function observation(name,w,h){
  const rgb=execFileSync('ffmpeg',['-loglevel','error','-i',source(name+'.jpg'),'-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:64e6})
  assert.equal(rgb.length,w*h*3)
  if(name!=='nir'){
    const field=execFileSync(coefficients,[name],{input:rgb,maxBuffer:20e6})
    assert.equal(field.length,2048*2048*4)
    // Horizontal prediction before gzip. Reconstruct losslessly on load.
    for(let i=field.length-1;i>=4;i--)field[i]-=field[i-4]
    fields.push(field)
  }
  return (x,y,c=0)=>rgb[3*(clamp(Math.round(x),0,w-1)+w*clamp(Math.round(y),0,h-1))+c]/255
}
const wfi=observation('wfi',4000,4000),nir=observation('nir',1200,1200)
const hst=observation('hst',3835,4000)
const cos=Math.cos(35*rad),sin=Math.sin(35*rad)
function catalog(read,n,infrared){
  const candidates=[]
  const at=(x,y)=>read(x,y,0)*.35+read(x,y,1)*.5+read(x,y,2)*.15
  for(let y=5;y<n-5;y++)for(let x=5;x<n-5;x++){
    const f=at(x,y)
    if(f<(infrared?.415:.51)||f<=at(x-1,y)||f<at(x+1,y)||f<=at(x,y-1)||f<at(x,y+1))continue
    const edge=(at(x-4,y)+at(x+4,y)+at(x,y-4)+at(x,y+4))*.25
    if(f-edge<.142)continue
    let power=0
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)power+=Math.max(0,at(x+i,y+j)-edge)
    const hue=read(x,y,2)-read(x,y,0)+.58*(read(x+1,y,2)-read(x+1,y,0))
    candidates.push({x,y,power,hue})
  }
  candidates.sort((a,b)=>b.power-a.power)
  const used=new Uint8Array(n*n)
  let count=0
  for(const {x,y,power,hue} of candidates){
    if(used[x+y*n])continue
    const size=power>12?5:2
    for(let j=-size;j<=size;j++)for(let i=-size;i<=size;i++)used[x+i+(y+j)*n]=1
    const angle=(infrared?37.6:35)*rad,s=Math.sin(angle),c=Math.cos(angle)
    // Register on the three tips. The two narrow fields are independently
    // normalized to the STL, which uses the shorter pillar scale.
    const dx=infrared?(x-606)/16.15:(x*.32-606)*.83
    const dy=infrared?(600-y)/16.15:(824-y*.32)*.83
    const X=dx*c-dy*s+(infrared?-1:2.5),Y=dx*s+dy*c+(infrared?12.4:15.7)
    const cluster=!infrared&&Math.hypot(X-29,Y-168)<65
    const Z=infrared?-72-160*random():cluster?-3+gauss()*57:gauss()*376
    // At the end of the jet pass the entire narrow field can fit in
    // the frame. Let it blend into the much wider background sky.
    const feather=infrared?smooth(0,102,Math.min(x,n-1-x))*smooth(0,102,Math.min(y,n-1-y)):1
    const bright=unit((power/(infrared?9:23))**.82)*feather
    stars.push(X,Y,Z,bright,unit(.54+1.58*hue+.19*gauss()+(cluster?.26:0)),infrared?1:cluster?2:0,random(),random())
    if(++count===(infrared?11200:17600))break
  }
  console.log(infrared?'NIRCam':'WFI',count,'peaks')
}
catalog(wfi,4000,false)
catalog(nir,1200,true)
// Include the saturated cluster cores. Their broad plateaus do not pass
// the compact-source test. Give each its own depth within NGC 6611.
for(const [x,y,a] of [[766,711,1.6],[768,724,1.29],[728,621,1.33],[801,614,1.16],[704,680,1.31],[676,665,1.15],[753,669,1.21],[738,679,1.09],[806,758,1.11],[729,722,.96]]){
  const u=.83*(x-606),v=.83*(824-y)
  stars.push(2.5+u*cos-v*sin,15.7+u*sin+v*cos,-6+gauss()*29,a,.81+random()*.19,2,random(),random())
}
// Resolve point sources in the smaller optical field separately. They
// are registered on the same three peaks as the attenuation map. The
// near and far groups have different parallaxes and dust occultation.
function opticalStars(){
  const peaks=[]
  const W=3835,H=4000
  const l=(x,y)=>.27*hst(x,y)+.57*hst(x,y,1)+.16*hst(x,y,2)
  for(let y=19;y<H-19;y++)for(let x=19;x<W-19;x++){
    const v=l(x,y)
    if(v<.51||v<=l(x-1,y)||v<l(x+1,y)||v<=l(x,y-1)||v<l(x,y+1))continue
    let high=0,sky=0
    for(const [a,b] of [[14,0],[10,10],[0,14],[-10,10]]){
      const k=l(x+a,y+b),t=l(x-a,y-b)
      high=Math.max(high,Math.min(k,t))
      sky+=k+t
    }
    const signal=v-sky/8
    if(v-high<.207||signal<.23)continue
    let flux=0
    for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)flux+=Math.max(0,l(x+i,y+j)-sky/8)
    const bright=unit(flux/95)**.63
    const hue=hst(x+3,y,2)-hst(x+3,y,0)
    peaks.push({x,y,bright,hue})
  }
  peaks.sort((a,b)=>b.bright-a.bright)
  const used=new Uint8Array(W*H)
  let count=0
  for(const {x,y,bright,hue} of peaks){
    if(used[x+y*W])continue
    for(let j=-14;j<=14;j++)for(let i=-14;i<=14;i++)used[x+i+(y+j)*W]=1
    const X=(x*1280/W-600)/17.2,Y=(930-y*1335/H)/17.2
    const Z=random()<.16?68+44*random():-37-65*random()
    const border=smooth(0,250,Math.min(x,y,W-x,H-y))
    stars.push(X,Y,Z,(.14+1.18*bright)*border,unit(.33+hue+.27*gauss()),3,random(),random())
    count++
  }
  console.log('Hubble optical field',count,'peaks')
}
opticalStars()
const light=gzipSync(Buffer.concat(fields),{level:8})
writeFileSync(resolve(process.env.OUTPUT_DIR||'public/media','eagle-light.bin'),light)
console.log('Optical coefficients',light.length)
add('Counts',new Uint32Array([fibres.length/8,stars.length/8]))
add('Photoevaporation',Float32Array.from(fibres))
add('Stellar field',Float32Array.from(stars))
const out=gzipSync(Buffer.concat(contents),{level:8})
writeFileSync(resolve(process.env.OUTPUT_DIR||'public/media','eagle.bin'),out)
console.log('M16 compressed bytes',out.length)
