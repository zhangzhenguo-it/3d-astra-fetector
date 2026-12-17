import {createHash} from 'node:crypto'
import {createReadStream,readdirSync} from 'node:fs'
import {duration} from '../../src/mission.ts'

export const cards=8, fps=60, width=3840, height=2160, samples=4
export const total=duration*fps, gop=fps*2, partFrames=gop*6
export function byteLimit(gb='16'){
  const bytes=Math.round(Number(gb)*1e9)
  if(!/^\d+(\.\d{1,9})?$/.test(gb)||!Number.isSafeInteger(bytes)||bytes<=0)
    throw Error('--max-gb expects a positive size in decimal GB')
  return bytes
}
export const parts=Array.from({length:Math.ceil(total/partFrames)},(_,id)=>{
  const first=id*partFrames,frames=Math.min(partFrames,total-first)
  return {id,first,frames}
})
export function hosts(text){
  const list=text.split(/\r?\n/).map(line=>line.split('#')[0].trim()).filter(Boolean)
  if(!list.length||new Set(list).size!==list.length||
    list.some(s=>!/^([\w.][\w.-]*@)?[\w][\w.-]*$/.test(s)))
    throw Error('Expected unique SSH aliases, one per line')
  return list
}
export const gpuModels=['A10','L20']
function inventory(text,count){
  const list=text.trim().split('\n').map(line=>{
    const fields=line.trim().split(/,\s*/)
    const [uuid,name]=fields
    const model=gpuModels.find(m=>name==='NVIDIA '+m)
    if(fields.length!==2||!/^GPU-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(uuid)||!model)
      throw Error('Expected NVIDIA '+gpuModels.join(' or ')+' with GPU UUID: '+line)
    return {uuid,model}
  })
  if(list.length!==count||new Set(list.map(g=>g.uuid.toLowerCase())).size!==count)
    throw Error('Expected '+count+' independent NVIDIA GPUs')
  return list
}
export function devices(text,count=cards){
  return inventory(text,count).map(g=>g.uuid)
}
export function isolatedModel(text,expected){
  const [gpu]=inventory(text,1)
  if(gpu.uuid!==expected)throw Error('GPU isolation failed for '+expected)
  return gpu.model
}

// The same image and byte-identical sources are required on a resume.
// Never key checkpoints by server count, hostnames, modification times or SSH settings.
export async function revision(){
  const hash=createHash('sha256')
  const files=['Astra.html','package.json','package-lock.json',
    ...readdirSync('src',{recursive:true}).filter(f=>/\.(ts|glsl|css)$/.test(f)).map(f=>'src/'+f),
    ...readdirSync('scripts').filter(f=>/^(film-.*|chapter-language)\.mjs$/.test(f)).map(f=>'scripts/'+f),
    ...readdirSync('scripts/cloud').filter(f=>/\.mjs$|^Dockerfile/.test(f)).map(f=>'scripts/cloud/'+f),
    ...readdirSync('scripts/assets').filter(f=>/^(score\.|score-clock|greetings\.)|-score\.hpp$/.test(f)).map(f=>'scripts/assets/'+f)]
  for(const file of files.sort()){
    const part=createHash('sha256')
    for await(const chunk of createReadStream(file))part.update(chunk)
    hash.update(file+'\0').update(part.digest())
  }
  return hash.digest('hex')
}
