import {fps,gop} from './plan.mjs'

export const overlap=10*fps
export function indexGops(records,expected){
  const groups=[]
  let first=0
  for(const part of records){
    if(part.first!==first||part.offsets.length!==Math.ceil(part.frames/gop))throw Error('Missing or reordered part at '+first)
    for(const [i,offset] of part.offsets.entries()){
      const bytes=(part.offsets[i+1]??part.bytes)-offset
      const frames=Math.min(gop,part.frames-i*gop)
      if(bytes<=0||first%gop)throw Error('Invalid GOP at '+first)
      groups.push({file:part.file,offset,bytes,first,frames})
      first+=frames
    }
  }
  if(first!==expected)throw Error('Incomplete timeline: '+first+'/'+expected)
  return groups
}

// The first try includes the entire remaining timeline if its video fits.
// For multi-file exports estimate AAC + indexes, then measure the actual
// mux. Back off at whole IDRs only. No retry changes NVENC quality.
export async function split(groups,limit,pack,publish){
  const sizes=[0]
  for(const {bytes} of groups)sizes.push(sizes.at(-1)+bytes)
  const timeline=groups.at(-1).first+groups.at(-1).frames
  const boundary=i=>groups[i]?.first??timeline
  const result=[]
  let left=0
  while(left<groups.length){
    const first=boundary(left),repeat=left?overlap:0
    let right=groups.length
    const fitsVideo=()=>sizes[right]-sizes[left]<=limit
    while(right>left&&!fitsVideo())right--
    const estimate=()=>sizes[right]-sizes[left]+(boundary(right)-first)*42000/fps
    if(right<groups.length){
      while(right>left+overlap/gop+1&&estimate()>limit)right--
    }
    for(;;){
      const frames=boundary(right)-first
      if(right<=left||frames<=repeat||(right<groups.length&&frames<=overlap))
        throw Error('File limit too small for 10 seconds of overlap plus fresh footage near '+first/fps+'s')
      const slice={first,frames,repeat}
      const bytes=await pack(slice,groups.slice(left,right))
      if(!Number.isSafeInteger(bytes)||bytes<=0)throw Error('Invalid mux size')
      if(bytes<=limit){
        const name='Astra-4K'+(left===0&&right===groups.length?'':'-'+String(result.length+1).padStart(3,'0'))+'.mp4'
        const item={name,bytes,...slice,start:first/fps,end:(first+frames)/fps,newFrom:repeat/fps}
        await publish(item)
        result.push(item)
        break
      }
      // Account for the measured excess, retaining at least one new GOP.
      const overhead=bytes-(sizes[right]-sizes[left])
      do{right--}while(right>left+overlap/gop+1&&sizes[right]-sizes[left]+overhead>limit)
    }
    if(right===groups.length)break
    left=right-overlap/gop
  }
  return result
}
