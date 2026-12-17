import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync,readFileSync,renameSync,statSync,writeFileSync} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {join} from 'node:path'
import {gop} from './plan.mjs'

export const stem=(dir,part)=>join(dir,String(part.id).padStart(6,'0'))
export function validate(part,meta,job){
  if(meta.job!==job||meta.first!==part.first||meta.frames!==part.frames||
     !Number.isSafeInteger(meta.bytes)||meta.bytes<1||
     !Array.isArray(meta.offsets)||meta.offsets.length!==Math.ceil(part.frames/gop)||
     meta.offsets[0]!==0||meta.offsets.some((off,i)=>!Number.isSafeInteger(off)||off>=meta.bytes||(i&&off<=meta.offsets[i-1]))||
     typeof meta.sha256!=='string'||!/^[a-f0-9]{64}$/.test(meta.sha256))
    throw Error('Invalid part header at frame '+part.first)
}
export async function checksum(file){
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(file))hash.update(chunk)
  return hash.digest('hex')
}
export async function receive(dir,part,meta,chunks,job){
  validate(part,meta,job)
  const base=stem(dir,part),hash=createHash('sha256')
  let size=0
  async function* checked(){
    for await(const chunk of chunks){
      size+=chunk.length
      if(size>meta.bytes)throw Error('Excess bytes for part '+part.id)
      hash.update(chunk)
      yield chunk
    }
    if(size!==meta.bytes||hash.digest('hex')!==meta.sha256)throw Error('Bad checksum for part '+part.id)
  }
  // The JSON sidecar is the commit record. A killed writer leaves no usable pair.
  await pipeline(checked(),createWriteStream(base+'.partial',{flush:true}))
  renameSync(base+'.partial',base+'.hevc')
  writeFileSync(base+'.json.tmp',JSON.stringify(meta),{flush:true})
  renameSync(base+'.json.tmp',base+'.json')
}
export async function load(dir,part,job){
  const base=stem(dir,part)
  if(!existsSync(base+'.json')||!existsSync(base+'.hevc'))return
  let meta
  try{
    meta=JSON.parse(readFileSync(base+'.json','utf8'))
    validate(part,meta,job)
  }catch(e){
    if(e.code)throw e
    return
  }
  if(statSync(base+'.hevc').size===meta.bytes&&await checksum(base+'.hevc')===meta.sha256)return meta
}

// An idle GPU stays available until the last in-flight interval succeeds.
// Only one worker owns an interval. Retire a broken worker before retrying.
export async function schedule(pending,slots,connect,commit,report=console.error){
  const queue=pending.slice(),failures=new Map(),idle=new Set()
  let remaining=queue.length,aborted
  function wake(){
    for(const resume of idle)resume()
    idle.clear()
  }
  await Promise.all(slots.slice(0,queue.length).map(async slot=>{
    let worker,part
    try{
      worker=await connect(slot)
      while(!aborted&&remaining){
        part=queue.shift()
        if(!part){await new Promise(resolve=>idle.add(resolve));continue}
        const result=await worker.run(part)
        try{await commit(part,result,slot)}
        catch(e){aborted=e;return}
        part=undefined
        if(--remaining===0)wake()
      }
    }catch(e){
      report(slot.label+' stopped: '+e.message)
      if(part){
        queue.push(part)
        const count=(failures.get(part.id)??0)+1
        failures.set(part.id,count)
        if(count>=3)aborted=Error('Repeated failures on part '+part.id+': '+e.message)
      }
    }finally{worker?.close();wake()}
  }))
  if(aborted)throw aborted
  if(remaining)throw Error(remaining+' unfinished parts. Re-run with healthy hosts to resume.')
}
