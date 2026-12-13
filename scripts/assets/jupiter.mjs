// Pack published observation rasters for WebGL. The cloud motion and
// registration of the two instruments are done on the ellipsoid in GLSL.
import {createRequire} from 'node:module'
const sharp=createRequire(process.cwd()+'/.work/package.json')('sharp')
if(!process.argv.includes('--weather-only'))for(const [id,name,width,height] of [['07782','jupiter',3601,1801],['23606','juno',2793,1156]]) {
  const raster=sharp('.work/raw/PIA'+id+'.tif')
  const meta=await raster.metadata()
  if(meta.width!==width||meta.height!==height)throw Error('Unexpected dimensions of PIA'+id)
  if(id==='07782')raster.extract({left:0,top:0,width:3600,height:1800})
  const out=await raster.jpeg({quality:97,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile('public/media/'+name+'.jpg')
  console.log(name,out.width,out.height,out.size)
}
// The tile is generated independently of the observational data.
import {readFileSync} from 'node:fs'
for(const [input,output,width,height,quality] of [
  ['jets','jets',2048,2048,94],['atmosphere','pj07',3584,2688,96]
]){
  const data=readFileSync('.work/'+input+'.raw')
  if(data.length!==width*height*3)throw Error('Unexpected size for '+input+'.raw')
  const out=await sharp(data,{raw:{width,height,channels:3}})
    .jpeg({quality,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile('public/media/'+output+'.jpg')
  console.log(output,width,height,out.size)
}
