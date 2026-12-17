import {execFileSync,spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {statSync} from 'node:fs'
import {fps,width,height,gop} from './plan.mjs'

export const frameBytes=width*height*3/2
export function encoderArgs(file,{probe=false}={}){
  return ['-hide_banner','-loglevel',probe?'info':'error','-nostdin','-y',
    '-f','rawvideo','-pixel_format','nv12','-video_size',width+'x'+height,'-framerate',String(fps),'-i','pipe:0',
    ...(probe?['-frames:v','0']:[]),
    '-an','-c:v','hevc_nvenc','-gpu','0','-preset','p6','-tune','hq','-rc','constqp','-qp','14',
    '-b:v','0','-bf','0','-g',String(gop),'-forced-idr','1','-force_key_frames','expr:gte(n,n_forced*'+gop+')',
    '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-chroma_sample_location','center','-flags','-global_header','-f','hevc',file]
}

// Empty stdin lets FFmpeg open the configured encoder without any video frames.
// A successful exit alone is insufficient if FFmpeg skipped initialization.
export function checkEncoder(run=spawnSync){
  const result=run('ffmpeg',encoderArgs('pipe:1',{probe:true}),{input:'',encoding:'utf8',timeout:30000})
  if(result.error)throw result.error
  if(result.status!==0||!/\bVideo: hevc\b/i.test(result.stderr))
    throw Error('Could not confirm HEVC NVENC initialization: '+result.stderr)
}

// A raw Annex B packet contains one whole picture. Retain keyframe offsets
// so that the coordinator can split or repeat GOPs without another encode.
export function offsetsFor({packets,streams},frames,bytes){
  const [video]=streams
  if(video.codec_name!=='hevc'||video.width!==width||video.height!==height||
     video.has_b_frames!==0||packets.length!==frames)throw Error('Unexpected HEVC stream')
  let pos=0
  const offsets=[]
  for(const [i,p] of packets.entries()){
    if(+p.pos!==pos||!(+p.size>0))throw Error('Discontinuous packet '+i)
    if(i%gop===0){
      if(!p.flags.includes('K'))throw Error('Missing random access point at '+i)
      offsets.push(pos)
    }
    pos+=Number(p.size)
  }
  if(pos!==bytes)throw Error('Incomplete HEVC stream')
  return offsets
}
export function inspectPart(file,part){
  const bytes=statSync(file).size
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-f','hevc','-show_entries',
    'packet=pos,size,flags:stream=codec_name,width,height,has_b_frames','-of','json',file]))
  return {bytes,offsets:offsetsFor(info,part.frames,bytes)}
}

// Only one frame is outstanding. Respect the pipe high-water mark so a
// stalled encoder cannot accumulate an entire 4K segment in Node or Chrome.
export function sinkFor(input,part){
  let next=part.first,writing=false
  return {
    async send(index,request){
      if(writing||index!==next||index>=part.first+part.frames||
         Number(request.headers['content-length'])!==frameBytes)throw Error('Unexpected input at '+index)
      writing=true
      let length=0
      for await(const chunk of request){
        length+=chunk.length
        if(length>frameBytes||input.destroyed)throw Error('Invalid encoder pipe')
        if(!input.write(chunk))await once(input,'drain')
      }
      if(length!==frameBytes)throw Error('Short frame '+index)
      writing=false
      next++
    },
    finish(){
      if(writing||next!==part.first+part.frames)throw Error('Missing input frames')
      input.end()
    }
  }
}
export async function encode(page,part,state,file){
  const child=spawn('ffmpeg',encoderArgs(file),{stdio:['pipe','ignore','inherit']})
  const closed=once(child,'close')
  child.stdin.on('error',e=>{state.error=e})
  state.sink=sinkFor(child.stdin,part)
  try{
    await Promise.race([
      page.evaluate(slice=>window.astraCapture(slice),part),
      closed.then(([code])=>{throw Error('NVENC exited early ('+code+')')})
    ])
    state.sink.finish()
    const [code]=await closed
    if(state.error)throw state.error
    if(code!==0)throw Error('NVENC failed ('+code+')')
    return inspectPart(file,part)
  }finally{
    state.sink=null
    if(child.exitCode===null)child.kill()
  }
}
