import * as T from 'three'
import {asset,base64Bytes,compact} from './files'
import {strip} from './nebula'

async function bytes(file:string){
  const url=asset('media/'+file+'.bin')
  const response=url.startsWith('data:')?
    new Response(base64Bytes(url.slice(url.indexOf(',')+1)) as Uint8Array<ArrayBuffer>):await fetch(url)
  if(!response.ok||!response.body)throw Error(file+' '+response.status)
  const data=response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Response(data).arrayBuffer()
}

export async function loadEagle(pairedSlices:boolean,preload=false){
  const [buffer,fields]=await Promise.all([bytes('eagle'),bytes('eagle-light')])
  let offset=0
  function read(n:number){
    const a=new Uint8Array(buffer,offset,n)
    offset+=n
    return a
  }
  function filter(map:T.Texture,mips:boolean){
    map.generateMipmaps=mips
    map.minFilter=mips?T.LinearMipmapLinearFilter:T.LinearFilter
    map.magFilter=T.LinearFilter
    map.needsUpdate=true
  }
  const bytesPerField=2048*2048*4
  if(fields.byteLength!==2*bytesPerField)throw Error('Invalid Eagle optical data')
  async function field(start:number){
    const data=new Uint8Array(fields,start,bytesPerField)
    let since=performance.now()
    for(let i=4;i<data.length;){
      const end=Math.min(data.length,i+1048576)
      for(;i<end;i++)data[i]+=data[i-4]
      if(preload&&performance.now()-since>2){
        await new Promise(requestAnimationFrame)
        since=performance.now()
      }
    }
    const map=new T.DataTexture(data,2048,2048)
    filter(map,true)
    return map
  }
  // When a 384-deep volume exceeds the driver's limit, stack pairs of
  // consecutive Z slices vertically. This is the same byte layout, so
  // even this path needs no second copy or reduction in detail.
  const voxels=read(208*320*384*2)
  const shape=pairedSlices?new T.DataArrayTexture(voxels,208,640,192):new T.Data3DTexture(voxels,208,320,384)
  shape.format=T.RGFormat
  filter(shape,false)
  const bank=new T.Data3DTexture(read(176*160*192*2),176,160,192)
  bank.format=T.RGFormat
  filter(bank,false)
  const noise=new T.Data3DTexture(read(80**3*4),80,80,80)
  noise.wrapR=noise.wrapT=noise.wrapS=T.RepeatWrapping
  filter(noise,true)
  const nebula=await field(0),relief=await field(bytesPerField)
  const [n,m]=new Uint32Array(buffer,offset,2)
  offset+=8
  if(offset+(n+m)*32!==buffer.byteLength||!m||!n)throw Error('Invalid Eagle volume')
  const plumes=strip(compact?12:22)
  const points=strip(1)
  const stream=new T.InstancedInterleavedBuffer(new Float32Array(buffer,offset,n*8),8)
  const stars=new T.InstancedInterleavedBuffer(new Float32Array(buffer,offset+n*32,m*8),8)
  plumes.setAttribute('root',new T.InterleavedBufferAttribute(stream,4,0))
  plumes.setAttribute('flow',new T.InterleavedBufferAttribute(stream,4,4))
  plumes.instanceCount=n
  points.setAttribute('origin',new T.InterleavedBufferAttribute(stars,3,0))
  points.setAttribute('intensity',new T.InterleavedBufferAttribute(stars,1,3))
  points.setAttribute('spectrum',new T.InterleavedBufferAttribute(stars,4,4))
  points.instanceCount=m
  return {shape,bank,noise,nebula,relief,points,plumes}
}
