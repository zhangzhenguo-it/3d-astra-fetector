// Derive two-component tangent normals and height from the original survey
// arrays. The texture centres on the 0° meridian; each source begins at 0°E.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const sharp=createRequire(process.cwd()+'/.work/package.json')('sharp')
const width=3840,height=1920
const sources=[
  {id:'mars',file:'mola.img',samples:11520,offset:0,metres:1,radius:3389500,exaggeration:4.6,range:32000,zero:.3},
  {id:'mercury',file:'mdis.tif',samples:23040,offset:92981,metres:.5,radius:2439400,exaggeration:3.9,range:15800,zero:.5}
]
for(const {id,file,samples,offset,metres,radius,exaggeration,range,zero} of sources){
  const b=readFileSync('.work/raw/'+file)
  if(b.length!==offset+samples*samples)throw Error('Unexpected DEM format '+file)
  if(id==='mars')b.swap16() // 16-bit big-endian MOLA MEGDR
  if(id==='mercury'&&(b.readUInt32LE(46310)!==offset||b.readUInt16LE(0)!==0x4949))throw Error('Unexpected MDIS TIFF directory')
  const m=samples/width,topo=new Float32Array(width*height)
  const data=Buffer.alloc(width*height*3)
  const dist=2*Math.PI*radius/width
  let min=Infinity,max=-Infinity
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      let v=0,n=0
      const column=((x+width/2)%width)*m
      for(let j=0;j<m;j++){
        let k=offset+((y*m+j)*samples+column)*2
        for(let q=0;q<m;q++,k+=2){
          const z=b.readInt16LE(k)
          if(z<=-32760)continue
          v+=z
          n++
        }
      }
      const alt=v*metres/Math.max(n,1)
      min=Math.min(min,alt);max=Math.max(max,alt)
      topo[y*width+x]=alt
    }
  }
  for(let y=0;y<height;y++){
    const cos=Math.max(.13,Math.sin((y+.5)/height*Math.PI))
    for(let x=0;x<width;x++){
      const i=y*width+x
      const east=topo[i+(x===width-1?1-width:1)]-topo[i+(x===0?width-1:-1)]
      const south=topo[i+(y<height-1?width:0)]-topo[i-(y?width:0)]
      const sx=-east*exaggeration/(2*dist*cos)
      const sy=south*exaggeration/(2*dist)
      const mul=127/Math.hypot(sx,sy,1)
      data[i*3]=Math.round(128+sx*mul)
      data[i*3+1]=Math.round(128+sy*mul)
      data[i*3+2]=Math.min(255,Math.max(0,Math.round((zero+topo[i]/range)*255)))
    }
  }
  const {size}=await sharp(data,{raw:{width,height,channels:3}}).jpeg({quality:88,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile('public/media/'+id+'-terrain.jpg')
  console.log(id,'altitude',min,max,'bytes',size)
}
