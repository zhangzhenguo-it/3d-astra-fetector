import {execFile,execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {parseArgs,promisify} from 'node:util'
import {scoreBytes} from '../film-sound.mjs'
import {assemble,destination} from './assemble.mjs'
import {load,schedule,stem} from './parts.mjs'
import {byteLimit,cards,fps,gpuModels,height,hosts,parts,revision,samples,total,width} from './plan.mjs'
import {connect,deploy,discover,imageFor,placement,preflight} from './ssh.mjs'
import {overlap} from './split.mjs'

const exec=promisify(execFile)
const {values,positionals}=parseArgs({allowPositionals:true,options:{
  hosts:{type:'string'},'max-gb':{type:'string'},oss:{type:'string'},help:{type:'boolean'}
}})
async function main(){
  const mode=positionals[0]??'plan'
  if(values.help){
    console.log('npm run cloud -- [plan|image|deploy|check|render|assemble] [--hosts FILE] [--max-gb 16] [--oss oss://bucket/prefix]')
    return
  }
  if(positionals.length>1||!['plan','image','deploy','check','render','assemble'].includes(mode))
    throw Error('Unknown cloud command. See npm run cloud -- --help')
  const limit=byteLimit(values['max-gb'])
  const servers=placement(values.hosts===undefined?['local']:hosts(readFileSync(values.hosts,'utf8')))
  if(values.oss!==undefined&&(!/^oss:\/\/[a-z0-9][a-z0-9-]+\/[\w./-]+$/.test(values.oss)||values.oss.includes('..')||mode!=='render'))
    throw Error('--oss oss://bucket/prefix is only valid for render')
  console.log(JSON.stringify({width,height,fps,samples,totalFrames:total,parts:parts.length,
    coordinator:servers[0].host,localWorkers:cards,remoteWorkers:(servers.length-1)*cards,
    workers:servers.length*cards,supportedGpuModels:gpuModels,encoder:'hevc_nvenc constqp 14',
    maxFileBytes:limit,overlapSeconds:overlap/fps}))
  if(mode==='plan'){
    console.log('仅规划 / Plan only. No SSH, GPU, browser, audio or video activity.')
    return
  }
  if(mode==='image')execFileSync('npm',['run','build'],{stdio:'inherit'})
  const job=await revision(),image=imageFor(job)
  const dir=resolve('.work/cloud',job)
  console.log('Image:',image,'\nCoordinator:',dir)
  if(mode==='image'){
    execFileSync('docker',['build','--platform=linux/amd64','--load','-f','scripts/cloud/Dockerfile',
      '--build-arg','NODE_VERSION='+process.versions.node,'--build-arg','REVISION='+job,'-t',image,'.'],{stdio:'inherit'})
    return
  }
  if(mode==='deploy'){
    await Promise.all(servers.filter(s=>!s.local).map(s=>deploy(s.host,image)))
    return
  }
  const slots=mode==='assemble'?[]:await discover(servers,job)
  if(mode==='check'){
    await Promise.all(slots.map(preflight))
    console.log('Checked GPU isolation, hardware WebGL 2 and HEVC NVENC initialization. Throughput untested.')
    return
  }
  if(existsSync(destination(dir,limit)))throw Error('Output already exists: '+destination(dir,limit))
  const chunks=join(dir,'parts')
  mkdirSync(chunks,{recursive:true})
  const lock=join(dir,'coordinator.lock')
  writeFileSync(lock,String(process.pid),{flag:'wx'})
  process.once('exit',()=>unlinkSync(lock))
  process.once('SIGINT',()=>process.exit(130))
  process.once('SIGTERM',()=>process.exit(143))
  const manifest=join(dir,'job.json')
  if(!existsSync(manifest)){
    if(mode==='assemble')throw Error('No completed job')
    writeFileSync(manifest,JSON.stringify({job,imageId:slots[0].id,total,fps}),{flag:'wx',flush:true})
  }
  const saved=JSON.parse(readFileSync(manifest,'utf8'))
  if(saved.job!==job||saved.total!==total||saved.fps!==fps||slots.some(s=>s.id!==saved.imageId))
    throw Error('Job mismatch. Restore the original source and immutable worker image.')
  const bucket=values.oss&&values.oss.replace(/\/+$/,'')+'/'+job+'/'
  const mirror=async name=>{
    if(bucket)await exec('ossutil',['cp',join(dir,name),bucket+name,'-f'],{timeout:180000})
  }
  await mirror('job.json')
  const records=[],pending=[]
  function record(part,meta){
    records[part.id]={...meta,file:stem(chunks,part)+'.hevc'}
  }
  for(const part of parts){
    const meta=await load(chunks,part,job)
    if(meta)record(part,meta)
    else pending.push(part)
  }
  if(mode==='assemble'&&pending.length)throw Error(pending.length+' parts missing or corrupt. Resume render first.')
  for(const tool of ['ffmpeg','ffprobe'])execFileSync(tool,['-version'])
  const sound=join(dir,'mix.f32')
  const audioReady=existsSync(sound)&&statSync(sound).size===scoreBytes
  if(!audioReady)execFileSync(process.env.CXX||'c++',['--version'])
  console.log('Verified',parts.length-pending.length,'previous parts. Remaining:',pending.length)
  // Start the single master independently, so no GPU waits for score generation.
  const audio=audioReady?Promise.resolve():exec(process.execPath,['scripts/cloud/audio.mjs',dir])
  let soundError
  const finishedAudio=audio.catch(e=>{soundError=e;console.error('Score failed:',e.message)})
  if(pending.length){
    const begin=Date.now(),todo=pending.reduce((n,p)=>n+p.frames,0)
    let done=0
    await schedule(pending,slots,slot=>connect(slot,chunks,job),async(part,meta,slot)=>{
      record(part,meta)
      const key='parts/'+String(part.id).padStart(6,'0')
      await mirror(key+'.hevc')
      await mirror(key+'.json')
      done+=part.frames
      const rate=done*1000/Math.max(1,Date.now()-begin)
      console.log(slot.label,'part',part.id,'|',total-todo+done+'/'+total,rate.toFixed(1),'fps, ETA',Math.ceil((todo-done)/rate)+'s')
    })
    console.log('All GPU parts received. Remote hosts can be released. Keep the first host running through export and transfer.')
  }
  await finishedAudio
  if(soundError)throw soundError
  await assemble(dir,records,job,limit,sound)
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
