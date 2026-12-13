import {asset} from './files'

// Pages responds to HTTP byte ranges with a full 200 response. A blob URL
// gives the media element a seekable source even on a cold chapter jump.
export async function preparePagesScore(audio:HTMLAudioElement,boot:HTMLElement,label:string){
  const hint=document.createElement('span')
  hint.style.cssText='position:absolute;top:calc(50% + 64px);font-size:13px;letter-spacing:.08em;color:#bbc7d4;font-variant-numeric:tabular-nums'
  hint.textContent=label
  const delay=setTimeout(()=>boot.append(hint),800)
  const url=asset('media/score.mp3')
  // A chunked Pages response may omit Content-Length. The local file size
  // is also a check against a prematurely terminated download.
  const expected=Number(import.meta.env.ASTRA_SCORE_BYTES)
  try{
    for(let attempt=0;attempt<2;attempt++){
      try{
        const response=await fetch(url,{cache:attempt?'reload':'default'})
        if(!response.ok||response.headers.get('Content-Type')?.includes('text/html'))
          throw Error('Audio unavailable: '+response.status)
        const total=expected||Number(response.headers.get('Content-Length'))
        const parts:BlobPart[]=[]
        let size=0,percent=-1
        if(response.body){
          const reader=response.body.getReader()
          for(;;){
            const {value,done}=await reader.read()
            if(done)break
            parts.push(value)
            size+=value.byteLength
            const next=Math.min(100,Math.floor(100*size/total))
            if(total&&next!==percent){
              percent=next
              hint.textContent=label+' '+percent+'%'
            }
          }
        }else parts.push(await response.arrayBuffer())
        const track=new Blob(parts,{type:'audio/mpeg'})
        if(!track.size||(expected&&track.size!==expected))throw Error('Incomplete audio response')
        audio.src=URL.createObjectURL(track)
        return
      }catch(error){
        if(attempt)throw error
      }
    }
  }finally{
    clearTimeout(delay)
    hint.remove()
  }
}
