import * as T from 'three'

export type ScoreCue={start:number,base64:number,next?:ScoreCue}
declare global {
  interface Window {
    __astra?:Record<string,string>
    __astraScoreCue?:ScoreCue
  }
}
export const asset=(name:string)=>window.__astra?.[name] ?? './'+name
export const compact = Math.min(innerWidth,innerHeight)<620 && matchMedia('(pointer:coarse)').matches

const jpeg='data:image/jpeg;base64,'
const codecs=Uint8Array as typeof Uint8Array & {fromBase64?:(data:string)=>Uint8Array<ArrayBuffer>}
export function base64Bytes(data:string){
  if(codecs.fromBase64)return codecs.fromBase64(data)
  const raw=atob(data),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
}
const bitmapOptions:ImageBitmapOptions={
  imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none',resizeQuality:'high'
}

async function decode(url:string,maxWidth?:number){
  // HTMLImageElement.decode() can leave a second JPEG decode to texSubImage2D.
  // Decode the embedded bytes to an upload-ready bitmap off the render thread.
  // Offline WebKit may route Blob decoding through a blocked blob: URL.
  // Give its image element the embedded data directly.
  const offlineWebKit=!navigator.onLine&&navigator.vendor.startsWith('Apple')
  if(!offlineWebKit&&url.startsWith(jpeg)&&codecs.fromBase64&&typeof createImageBitmap==='function'){
    try{
      const bytes=codecs.fromBase64(url.slice(jpeg.length))
      return await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),{
        ...bitmapOptions,resizeWidth:maxWidth
      })
    }catch{
      // Some devices have a smaller size limit on ImageBitmap than on <img>.
    }
  }
  const image=new Image()
  image.decoding='async'
  image.src=url
  await image.decode()
  if(maxWidth&&image.naturalWidth>maxWidth){
    const height=Math.max(1,Math.round(image.naturalHeight*maxWidth/image.naturalWidth))
    // WebKit can subsample a JPEG differently on the first canvas draw
    // and after a seek. Fix the bitmap size before sampling terrain heights.
    if(typeof createImageBitmap==='function'){
      try{
        return await createImageBitmap(image,{...bitmapOptions,resizeWidth:maxWidth,resizeHeight:height})
      }catch{
        // Keep the same texture budget on browsers without bitmap resizing.
      }
    }
    const canvas=document.createElement('canvas')
    canvas.width=maxWidth
    canvas.height=height
    const ctx=canvas.getContext('2d')!
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas
  }
  return image
}

export const loadMap = async (name:string,encoding=false,maxWidth?:number) => {
  const source=compact&&['moon','relief','galaxy'].includes(name)?'lite/'+name:name
  const image=await decode(asset('media/'+source+(['ring','steam'].includes(name)?'.png':'.jpg')),maxWidth)
  const texture=new T.Texture(image)
  if('close' in image){
    texture.flipY=false
    // Each map is immutable. The GPU owns its copy after the first upload.
    texture.onUpdate=()=>image.close()
  }
  texture.name=name
  texture.wrapS=name==='juno'||name==='pj07'?T.ClampToEdgeWrapping:T.RepeatWrapping
  if(name==='jets')texture.wrapT=T.RepeatWrapping
  texture.colorSpace=encoding?T.SRGBColorSpace:T.NoColorSpace
  texture.anisotropy=name==='juno'?1:4
  texture.needsUpdate=true
  return texture
}
export function canvasMap(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void,color=true){
  const can=document.createElement('canvas')
  can.width=w;can.height=h
  paint(can.getContext('2d')!)
  const map=new T.CanvasTexture(can)
  if(color)map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
