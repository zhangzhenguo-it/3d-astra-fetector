// Build an east/north tangent-normal + altitude GPU texture from LOLA
// half-metre unsigned DEM samples. Run with Node, sharp, and NASA's 64 ppd TIFF.
import fs from 'node:fs'
import { createRequire } from 'node:module'
const sharp=createRequire(process.cwd()+'/.work/package.json')('sharp')
const h=fs.readFileSync('.work/raw/ldem64.tif')
if(h.readUint32LE(4)!==8+23040*11520*2)throw Error('Unexpected LOLA raster format')
const heights=new Uint16Array(h.buffer,h.byteOffset+8,23040*11520)
const w=7680, n=3840
const data=Buffer.alloc(w*n*3)
const elev=new Float32Array(w*n)
for(let y=0;y<n;y++)for(let x=0;x<w;x++){
  let i=y*3*23040+x*3,sum=0
  for(let j=0;j<3;j++,i+=23040)sum+=heights[i]+heights[i+1]+heights[i+2]
  elev[y*w+x]=sum/9
}
for(let y=0;y<n;y++){
 const cos=Math.max(.17,Math.sin((y+.5)/n*Math.PI))
 for(let x=0;x<w;x++){
  const i=y*w+x
  const sx=-(elev[i+(x===w-1?1-w:1)]-elev[i+(x===0?w-1:-1)])*.5/(2*1421*cos)*3.05
  const sy=(elev[Math.min(i+w,w*n-1)]-elev[Math.max(0,i-w)])*.5/(2*1421)*3.05
  const mul=127/Math.hypot(sx,sy,1)
  data[3*i]=Math.round(128+sx*mul)
  data[3*i+1]=Math.round(128+sy*mul)
  data[3*i+2]=Math.round(elev[i]*255/65535)
 }
}
console.log(await sharp(data,{raw:{width:w,height:n,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile('public/media/relief.jpg'))
console.log(await sharp('public/media/relief.jpg').resize(3072)
  .jpeg({quality:91,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile('public/media/lite/relief.jpg'))
