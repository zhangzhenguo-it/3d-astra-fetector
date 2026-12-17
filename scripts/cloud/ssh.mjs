import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {once} from 'node:events'
import {pipeline} from 'node:stream/promises'
import {devices} from './plan.mjs'
import {receive,validate} from './parts.mjs'

const exec=promisify(execFile)
const args=(host,...cmd)=>['-T','-o','BatchMode=yes','-o','ConnectTimeout=15',
  '-o','ServerAliveInterval=15','-o','ServerAliveCountMax=3',host,...cmd]
// Run on the first machine itself. Its inventory, checks and workers
// use local processes, without an SSH daemon or a loopback key.
export function placement(names){
  return names.map((host,index)=>({host,local:index===0}))
}
export function invocation({host,local},program,...params){
  if(local)return [program,params]
  const quote=s=>"'"+s.replaceAll("'","'\\''")+"'"
  return ['ssh',args(host,program,...params.map(quote))]
}
const execute=async(node,...cmd)=>(await exec(...invocation(node,...cmd),{timeout:120000})).stdout.trim()
export const imageFor=revision=>'astra-render:'+revision
export async function deploy(host,image){
  const save=spawn('docker',['image','save',image],{stdio:['ignore','pipe','inherit']})
  const load=spawn('ssh',args(host,'docker','image','load'),{stdio:['pipe','inherit','inherit']})
  try{
    const [[a],[b]]=await Promise.all([once(save,'close'),once(load,'close'),pipeline(save.stdout,load.stdin)])
    if(a!==0||b!==0)throw Error('Image transfer failed on '+host)
  }catch(e){save.kill();load.kill();throw e}
}

export function command(uuid,imageId,mode,job){
  // stdout is an attached binary HEVC stream. Docker's JSON logger would
  // duplicate and escape the movie on each host's system disk.
  return ['docker','run','--rm','--pull=never','--init','-i','--network=none','--log-driver=none',
    '--shm-size=2g','--runtime=nvidia','--gpus','device='+uuid,'-e','NVIDIA_DRIVER_CAPABILITIES=all',
    imageId,mode,uuid,job].filter(Boolean)
}
export async function discover(hosts,revision,query=execute){
  const list=await Promise.all(hosts.map(async node=>{
    const {host,local}=node
    const image=await query(node,'docker','image','inspect','--format',
      '{{.Id}} {{index .Config.Labels "astra.revision"}}',imageFor(revision))
    const [id,label]=image.split(' ')
    if(!/^sha256:[0-9a-f]{64}$/.test(id)||label!==revision)throw Error('Image mismatch on '+host)
    const gpus=devices(await query(node,'nvidia-smi','--query-gpu=uuid,name','--format=csv,noheader'))
    return gpus.map((uuid,i)=>({host,local,id,uuid,label:host+'#'+i}))
  }))
  const slots=list.flat()
  if(new Set(slots.map(s=>s.id)).size!==1)throw Error('Deploy the same immutable image on every host')
  if(new Set(slots.map(s=>s.uuid)).size!==slots.length)throw Error('Two hosts refer to the same GPU')
  return slots
}
export async function preflight({host,local,id,uuid,label}){
  const report=await execute({host,local},...command(uuid,id,'check'))
  if(!report.startsWith(uuid+' NVIDIA ')||!report.endsWith(' WebGL2 hevc_nvenc'))throw Error('Invalid probe on '+label)
  console.log(label,report)
}

// JSON headers and binary payloads share a single SSH stream. Preserve bytes
// coalesced into the same TCP read and never buffer a whole segment in RAM.
export function reader(stream){
  const input=stream[Symbol.asyncIterator]()
  let buffer=Buffer.alloc(0)
  async function fill(){
    if(buffer.length)return
    const {done,value}=await input.next()
    if(done)throw Error('Worker disconnected')
    buffer=value
  }
  return {
    async header(){
      const line=[]
      let size=0
      for(;;){
        await fill()
        const i=buffer.indexOf(10)
        const bytes=i<0?buffer.length:i
        size+=bytes
        if(size>8192)throw Error('Invalid response from worker')
        line.push(buffer.subarray(0,bytes))
        buffer=buffer.subarray(bytes+1)
        if(i>=0)return JSON.parse(Buffer.concat(line).toString('utf8'))
      }
    },
    async *body(length){
      while(length>0){
        await fill()
        const chunk=buffer.subarray(0,length)
        buffer=buffer.subarray(chunk.length)
        length-=chunk.length
        yield chunk
      }
    }
  }
}

export async function connect({host,local,uuid,id,label},dir,job){
  const proc=spawn(...invocation({host,local},...command(uuid,id,'render',job)),{stdio:['pipe','pipe','inherit']})
  const abort=e=>{proc.stdout.destroy(e);proc.kill()}
  proc.on('error',abort)
  proc.stdin.on('error',abort)
  proc.stdout.on('error',()=>{})
  const wire=reader(proc.stdout)
  const timer=setTimeout(()=>abort(Error('Timeout: '+label)),300_000)
  timer.unref()
  proc.stdout.on('readable',refresh)
  function refresh(){timer.refresh()}
  function close(){
    clearTimeout(timer)
    proc.stdout.off('readable',refresh)
    proc.stdin.end()
    if(proc.exitCode===null)setTimeout(()=>proc.kill(),10000).unref()
  }
  try{
    const ready=await wire.header()
    if(ready.ready!==uuid||ready.job!==job)throw Error('Unexpected worker identity')
    return {close,async run(part){
      timer.refresh()
      proc.stdin.write(JSON.stringify(part.id)+'\n')
      const meta=await wire.header()
      validate(part,meta,job)
      await receive(dir,part,meta,wire.body(meta.bytes),job)
      return meta
    }}
  }catch(e){close();throw e}
}
