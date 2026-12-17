// No cloud account, Chrome, GPU, FFmpeg, video, scene or sound generation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable,Writable} from 'node:stream'
import {setImmediate as defer} from 'node:timers/promises'
import {runInNewContext} from 'node:vm'
import {duration,chapters,titleTracks} from '../src/mission.ts'
import {byteLimit,cards,devices,isolatedModel,hosts,parts,total,fps,gop,samples,width,height} from './cloud/plan.mjs'
import {reader,command} from './cloud/ssh.mjs'
import {load,receive,schedule,stem,validate} from './cloud/parts.mjs'
import {prepareCapture} from './cloud/capture.mjs'
import {checkEncoder,encoderArgs,frameBytes,offsetsFor,sinkFor} from './cloud/encoder.mjs'
import {indexGops,overlap,split} from './cloud/split.mjs'
import {checkTracks,readGroups} from './cloud/assemble.mjs'
import {scoreBytes,announcements} from './film-sound.mjs'
import {outputMetadata} from './film-mux.mjs'

const temp=t=>{
  const dir=mkdtempSync(join(tmpdir(),'astra-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const slots=n=>Array.from({length:n},(_,i)=>({label:'test-'+i}))

test('safe default and one to many 8-GPU hosts',()=>{
  const plan=JSON.parse(execFileSync(process.execPath,['scripts/cloud/cli.mjs','--hosts','scripts/cloud/hosts.example'],
    {encoding:'utf8'}).split('\n')[0])
  assert.deepEqual([plan.workers,plan.maxFileBytes,plan.overlapSeconds],[16,16e9,10])
  assert.deepEqual(plan.supportedGpuModels,['A10','L20'])
  assert.deepEqual([width,height,fps,samples,cards],[3840,2160,60,4,8])
  assert.equal(hosts('  # A10\nuser@fog-01\nfog-02 # comment\n').length,2)
  for(const invalid of ['foo\nfoo','-V','bad host','a;echo',''])assert.throws(()=>hosts(invalid))
  for(const bad of ['0','-1','1e2','nan','1.0000000001','9007199254'])assert.throws(()=>byteLimit(bad))
  assert.equal(byteLimit('1.23'),1230000000)
})

test('A10 and L20 require eight unique devices per host and the assigned GPU alone per container',()=>{
  const uuids=slots(cards).map((_,i)=>'GPU-1234000'+i+'-abcd-1234-1234-123456789abc')
  for(const model of ['A10','L20']){
    const lines=uuids.map(s=>s+', NVIDIA '+model)
    const gpuList=lines.join('\n')
    assert.deepEqual(devices(gpuList),uuids)
    assert.throws(()=>devices(gpuList.replace(uuids[0],uuids[1])))
    assert.throws(()=>devices(lines[0]))
    assert.equal(isolatedModel(lines[4],uuids[4]),model)
    assert.throws(()=>isolatedModel(lines[4],uuids[3]),/isolation/)
    assert.throws(()=>isolatedModel(gpuList,uuids[0]))
    const run=command(uuids[4],'sha256:fake','render','test')
    assert.ok(run.includes('--network=none')&&run.includes('device='+uuids[4]))
  }
  for(const unsupported of ['A100','L200','L20X','L20-48Q','L20, extra','A10G'])
    assert.throws(()=>isolatedModel(uuids[0]+', NVIDIA '+unsupported,uuids[0]))
})

test('both WebGL contexts must use the assigned NVIDIA model in check and render',()=>{
  // Like page.evaluate, run the function without Node module bindings.
  const context=name=>({
    getExtension:()=>name?{UNMASKED_RENDERER_WEBGL:1}:null,
    getParameter:()=>name,
    createProgram(){throw Error('reached shader setup')}
  })
  function verify(model,scene,conversion,probe,frameRate=fps){
    const renderer={getContext:()=>context(scene)}
    return runInNewContext('('+prepareCapture.toString()+')(options)',{
      options:{model,probe,width,height,fps:frameRate},
      document:probe?{createElement:()=>renderer}:undefined,
      window:probe?undefined:{stage:{cinema:{renderer}}},
      OffscreenCanvas:class{getContext(){return context(conversion)}}
    })
  }
  for(const model of ['A10','L20']){
    const good='ANGLE (NVIDIA Corporation, Vulkan 1.3 (NVIDIA '+model+' (0x1234)), NVIDIA)'
    verify(model,good,good,true)
    assert.throws(()=>verify(model,good,good,false,null),/frame rate/)
    assert.throws(()=>verify(model,good,good,false),/reached shader setup/)
    for(const bad of [null,'NVIDIA '+model+'0','NVIDIA '+(model==='A10'?'L20':'A10'),
      good+' SwiftShader',good+' llvmpipe','Google SwiftShader']){
      assert.throws(()=>verify(model,bad,good,true),/hardware WebGL/)
      assert.throws(()=>verify(model,good,bad,false),/hardware WebGL/)
    }
  }
})

test('capture uses the movie clock even when the page has an element named fps',async()=>{
  const times=[],posts=[]
  let luma=80
  const gl=new Proxy({
    getExtension:()=>({UNMASKED_RENDERER_WEBGL:1}),getParameter:()=> 'NVIDIA L20',
    getShaderParameter:()=>true,getProgramParameter:()=>true,
    readPixels(x,y,w,h,format,type,data){data.fill(luma)}
  },{get:(target,key)=>target[key]??(()=>{})})
  let collections=0
  const window={stage:{cinema:{renderer:{getContext:()=>gl}}},astraExpose(t){times.push(t)},gc(){collections++}}
  const sandbox={window,Blob,fps:{id:'fps'},options:{width:8,height:4,fps:60,model:'L20'},
    OffscreenCanvas:class{getContext(){return gl}},
    fetch(url,{body}){posts.push([url,body.size]);return {ok:true}}}
  runInNewContext('('+prepareCapture.toString()+')(options)',sandbox)
  await window.astraCapture({first:720,frames:2})
  assert.deepEqual(times,[12,721/60])
  assert.equal(collections,1)
  assert.deepEqual(posts,[['/frames/720',48],['/frames/721',48]])
  luma=16
  await assert.rejects(window.astraCapture({first:1440,frames:1}),/Blank scene/)
})

test('NVENC preflight requires a confirmed HEVC stream and never supplies frames',()=>{
  const stderr='Stream #0:0: Video: hevc, nv12, 3840x2160'
  checkEncoder((cmd,args,opts)=>{
    assert.equal(cmd,'ffmpeg')
    assert.equal(opts.input,'')
    assert.equal(args[args.indexOf('-frames:v')+1],'0')
    assert.equal(args[args.indexOf('-c:v')+1],'hevc_nvenc')
    assert.equal(args.at(-1),'pipe:1')
    return {status:0,stderr}
  })
  assert.throws(()=>checkEncoder(()=>({status:0,stderr:'hevc_nvenc'})),/initialization/)
  assert.throws(()=>checkEncoder(()=>({status:1,stderr})),/initialization/)
  assert.throws(()=>checkEncoder(()=>({error:Error('timeout')})),/timeout/)
  assert.ok(!encoderArgs('film').includes('-frames:v'))
})

test('no gaps, no double jobs, even when a node vanishes on the last job',async()=>{
  assert.equal(total,duration*fps)
  assert.equal(parts.at(-1).first+parts.at(-1).frames,total)
  for(const n of [1,2,7]){
    let failure=true
    const done=new Set()
    await schedule(parts,slots(n*cards),async()=>({
      async run(part){
        await defer()
        if(part===parts.at(-1)&&failure){failure=false;await defer();throw Error('preempted')}
        return part.first
      },close(){}
    }),async(part,first)=>{
      assert.equal(part.first,first)
      assert.ok(!done.has(first))
      done.add(first)
    },()=>{})
    assert.deepEqual([...done].sort((a,b)=>a-b),parts.map(p=>p.first))
    assert.ok(!failure)
  }
  await assert.rejects(schedule(parts,slots(8),async()=>{throw Error('offline')},()=>{},()=>{}),/unfinished/)
  await assert.rejects(schedule(parts,slots(1),async()=>({run:async()=>1,close(){}}),()=>{throw Error('disk full')}),/disk full/)
})

test('fragmented SSH data, checksum, restart and stale metadata',async t=>{
  const dir=temp(t),body=Buffer.from('arbitrary test data\nwith binary delimiters\x00')
  const part=parts[0],meta={first:0,frames:part.frames,job:'a',bytes:body.length,sha256:sha(body),offsets:[0,1,2,3,4,5]}
  const bytes=Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),body,Buffer.from('{"end":1}\n')])
  const wire=reader(Readable.from([bytes.subarray(0,8),bytes.subarray(8,13),bytes.subarray(13)]))
  const header=await wire.header()
  await receive(dir,part,header,wire.body(header.bytes),'a')
  assert.deepEqual(await wire.header(),{end:1})
  assert.deepEqual(await load(dir,part,'a'),meta)
  assert.equal(await load(dir,part,'b'),undefined)
  assert.throws(()=>validate(parts[1],meta,'a'))
  assert.throws(()=>validate(part,{...meta,offsets:[0,1,2,3,3,5]},'a'))
  await assert.rejects(receive(dir,part,meta,[Buffer.from('bad')],'a'),/checksum/)
  assert.deepEqual(await load(dir,part,'a'),meta)
  const data=[]
  for await(const fragment of readGroups([{file:stem(dir,part)+'.hevc',offset:3,bytes:8}]))data.push(fragment)
  assert.deepEqual(Buffer.concat(data),body.subarray(3,11))
  writeFileSync(stem(dir,part)+'.hevc',Buffer.alloc(body.length))
  assert.equal(await load(dir,part,'a'),undefined)
  await assert.rejects(wire.header(),/disconnected/)
})

test('NVENC uses high quality without a rate cap, keyframe and packet checks',()=>{
  const args=encoderArgs('unused')
  assert.ok(args.includes('hevc_nvenc')&&args.includes('constqp')&&!args.includes('-maxrate'))
  assert.equal(args[args.indexOf('-b:v')+1],'0')
  const packets=Array.from({length:2*gop},(_,i)=>({size:10,pos:i*10,flags:i%gop?'__':'K_'}))
  const probe={packets,streams:[{codec_name:'hevc',width,height,has_b_frames:0}]}
  assert.deepEqual(offsetsFor(probe,2*gop,20*gop),[0,10*gop])
  assert.throws(()=>offsetsFor(probe,2*gop+1,20*gop))
  packets[gop].flags='__'
  assert.throws(()=>offsetsFor(probe,2*gop,20*gop),/access point/)
})

test('frame sink rejects drops and reordering, waits for backpressure',async()=>{
  const input=new Writable({highWaterMark:16,write(chunk,encoding,cb){setImmediate(cb)}})
  const req=()=>Object.assign(Readable.from([Buffer.alloc(frameBytes)]),{headers:{'content-length':String(frameBytes)}})
  const sink=sinkFor(input,{first:7,frames:1})
  await assert.rejects(sink.send(6,req()))
  assert.throws(()=>sink.finish())
  await sink.send(7,req())
  await assert.rejects(sink.send(7,req()))
  sink.finish()
  assert.ok(input.writableEnded)
})

function groupsFor(partList){
  return indexGops(partList.map(({first,frames,id})=>{
    const offsets=[]
    let bytes=0
    for(let i=0;i<frames;i+=gop){offsets.push(bytes);bytes+=3e6+(id+i)%11*1e6}
    return {first,frames,offsets,bytes,file:String(id)}
  }),partList.at(-1).first+partList.at(-1).frames)
}
const packedSize=({frames},groups)=>groups.reduce((n,g)=>n+g.bytes,0)+frames/fps*41000+40000

test('exact fit stays a single MP4, one byte over backs off without dropping footage',async()=>{
  const groups=groupsFor(parts.slice(0,4))
  const size=packedSize({frames:groups.length*gop},groups)
  const single=await split(groups,size,packedSize,()=>{})
  assert.equal(single.length,1)
  assert.equal(single[0].name,'Astra-4K.mp4')
  const files=await split(groups,size-1,packedSize,()=>{})
  assert.equal(files.length,2)
  assert.equal(files[0].end-files[1].start,10)
  assert.equal(files[1].end,groups.length*gop/fps)
  await assert.rejects(split(groups,1000,packedSize,()=>{}),/too small/)
  assert.throws(()=>groupsFor([parts[0],parts[2]]),/Missing/)
})

test('every MP4 reuses the exact preceding 600 frames and stays under its own byte limit',async()=>{
  const groups=groupsFor(parts)
  for(const limit of [16e9,4e9,128e6]){
    let previous=[],merged=0
    const files=await split(groups,limit,async(item,picked)=>{
      assert.equal(item.first,picked[0].first)
      return packedSize(item,picked)+1e6 // force mux-size fallback
    },item=>{
      assert.ok(item.bytes<=limit)
      const picked=groups.slice(item.first/gop,(item.first+item.frames)/gop)
      if(previous.length){
        assert.deepEqual(picked.slice(0,5),previous.slice(-5))
        assert.equal(item.repeat,overlap)
        assert.equal(item.newFrom,10)
      }
      assert.equal(item.first+item.repeat,merged)
      merged+=item.frames-item.repeat
      previous=picked
    })
    assert.equal(merged,total)
    assert.equal(files.at(-1).end,duration)
    assert.equal(files[0].name,'Astra-4K-001.mp4')
  }
})

test('chapter and subtitle clocks reset to zero inside an overlapping scene',t=>{
  const base=join(temp(t),'meta')
  assert.equal(outputMetadata(base,0,duration),titleTracks.flatMap(t=>t.cues).length)
  assert.equal(readFileSync(base+'.meta','utf8').split('[CHAPTER]').length-1,chapters.length)
  const [lo,hi]=titleTracks.flatMap(t=>t.cues).find(([a,b])=>a>600&&b-a>5)
  const start=Math.ceil((lo+1)/2)*2,length=2
  assert.ok(hi>=start+length)
  assert.equal(outputMetadata(base,start,length),1)
  assert.match(readFileSync(base+'.srt','utf8'),/00:00:00,000 --> 00:00:02,000/)
  const metadata=readFileSync(base+'.meta','utf8')
  assert.match(metadata,/START=0\nEND=2000/)
  const title=metadata.split('title=').at(-1).trim()
  const common={start_time:'0',duration:'2'}
  const fake={streams:[
    {...common,codec_type:'video',codec_name:'hevc',codec_tag_string:'hvc1',width,height,nb_frames:'120',avg_frame_rate:'60/1'},
    {...common,codec_type:'audio',codec_name:'aac',sample_rate:'44100',channels:2},
    {codec_type:'data',tags:{language:'zho'}},
    {codec_type:'subtitle',tags:{language:'zho'},codec_name:'mov_text',disposition:{default:0}}
  ],chapters:[{tags:{title},start_time:0,end_time:2}]}
  const item={frames:gop,start,end:start+2}
  checkTracks(fake,item,true)
  fake.streams[1].duration='1'
  assert.throws(()=>checkTracks(fake,item,true))
  assert.ok(scoreBytes>2**31)
  assert.ok(announcements.every(w=>w.start+.55<=duration))
  assert.equal(announcements.filter(w=>w.id==='voyager').length,1)
})

test('first host schedules and renders on eight local devices without SSH',async()=>{
  const {placement,invocation,discover}=await import('./cloud/ssh.mjs')
  const job='f'.repeat(64)
  for(const count of [1,2,7]){
    const nodes=placement(slots(count).map(s=>s.label))
    const workers=await discover(nodes,job,async(node,program,...params)=>{
      const [exe,args]=invocation(node,program,...params)
      const i=nodes.indexOf(node)
      assert.equal(exe,i===0?program:'ssh')
      if(program==='docker'){
        if(!i)assert.equal(args[3],'{{.Id}} {{index .Config.Labels "astra.revision"}}')
        return 'sha256:'+job+' '+job
      }
      const model=i%2?'A10':'L20'
      return slots(8).map((_,j)=>'GPU-'+String(i*8+j).padStart(8,'0')+'-abcd-1234-1234-123456789abc, NVIDIA '+model).join('\n')
    })
    assert.equal(workers.length,count*8)
    assert.equal(workers.filter(w=>w.local).length,8)
    for(const [i,w] of workers.entries()){
      for(const mode of ['check','render']){
        const [exe,args]=invocation(w,...command(w.uuid,w.id,mode,job))
        assert.equal(exe,i<8?'docker':'ssh')
        assert.ok(args.some(a=>a.includes('--runtime=nvidia')))
        assert.ok(args.some(a=>a.includes('--log-driver=none')))
        assert.ok(args.some(a=>a.includes('device='+w.uuid)))
      }
    }
  }
})
