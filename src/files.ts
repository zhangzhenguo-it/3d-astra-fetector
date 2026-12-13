import * as T from 'three'

declare global {
  interface Window { __astra?: Record<string,string> }
}
export const asset=(name:string)=>window.__astra?.[name] ?? './'+name
export const compact = Math.min(innerWidth,innerHeight)<620 && matchMedia('(pointer:coarse)').matches

const jpeg='data:image/jpeg;base64,'
const codecs=Uint8Array as typeof Uint8Array & {fromBase64?:(data:string)=>Uint8Array<ArrayBuffer>}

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
        imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none',
        ...(maxWidth?{resizeWidth:maxWidth,resizeQuality:'high'}:{})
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
    // Safari and file: URLs can fall back to image.decode. Keep the same
    // memory budget when the entire system is visible in a single frame.
    const canvas=document.createElement('canvas')
    canvas.width=maxWidth
    canvas.height=Math.max(1,Math.round(image.naturalHeight*maxWidth/image.naturalWidth))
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
