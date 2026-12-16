// Render a clean uninterrupted take from the exact same 3D stage as Astra.html.
// Requires Chrome with WebCodecs, a hardware encoder, Playwright and FFmpeg.
import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createWriteStream,mkdirSync,readFileSync,writeFileSync,renameSync,unlinkSync,existsSync,statSync,truncateSync} from 'node:fs'
import {once} from 'node:events'
import {chapters,chapterLabel,shotHeading,endOf,duration,titleTracks} from '../src/mission.ts'
import {prepareLayers,addCues} from './film-layers.mjs'
import {markChineseChapters} from './chapter-language.mjs'
const fps=Number(process.env.FPS||60)
const samples=Number(process.env.SAMPLES||4)
const width=3840,height=2160
const codec=process.env.CODEC||'hvc1.1.6.H153.B0'
const hevc=codec.startsWith('hvc1')
const bitrate=1000000*Number(process.env.MBPS||(hevc?48:64))
const start=Number(process.env.START||0)
const length=Number(process.env.LENGTH||duration)
if(!(fps>0&&Number.isInteger(fps)&&samples>=1&&Number.isInteger(samples)&&
  start>=0&&start+length<=duration&&length>0&&length*fps>=1))throw Error('Invalid render settings')
const total=Math.round(length*fps)
const test=start!==0||length!==duration
const base=resolve('.work/'+(test?'sample':'film'))
const movie=resolve(test?'.work/encode-test.mp4':'Astra-4K.mp4')
const raw=base+(hevc?'.hevc':'.h264')
const checkpoint=base+'.progress.json',sound=base+'.f32'
const settings=JSON.stringify({start,length,fps,samples,codec,bitrate,html:statSync('Astra.html').mtimeMs})
const clock=seconds=>new Date(seconds*1000).toISOString().slice(11,23).replace('.',',')
mkdirSync('.work',{recursive:true})
function outputMetadata(){
  const credits=[
    '原创配乐《Earthlight》',
    '天体纹理经重采样、调色和三维渲染。Solar System Scope https://www.solarsystemscope.com/textures/',
    '木星大红斑影像经校正、融合和动画处理。NASA/JPL-Caltech/SwRI/MSSS，原图处理 © Kevin M. Gill https://science.nasa.gov/photojournal/the-great-red-spot/',
    '上述两项素材采用 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',
    '其他观测、星历、模型及声音资料来自 NASA、Goddard SVS / Ernie Wright、JPL-Caltech、USGS、Space Science Institute 和 NASA / JPL 金色唱片问候录音。'
  ]
  const metadata=[';FFMETADATA1','title=Astra 号 · 星际远航',
    'description=Astra 号从地球出发，穿越太阳系，经南门二飞往参宿四和天鹅座 X-1，随后穿过拱门星团和中央分子区飞向银河系中心，借引力弹弓飞出银盘，回望银河系后启程飞向仙女星系。本片为三维模拟，飞行时间和空间尺度经过艺术处理。',
    'comment='+credits.join('  ·  ')]
  const subtitles=[]
  let count=0
  for(let i=0;i<chapters.length;i++){
    const ch=chapters[i],a=ch.start,b=endOf(i)
    // A player's chapter menu may be opened before the encounter.
    if(b>start&&a<start+length)metadata.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.max(0,Math.round(1000*(a-start))),'END='+Math.min(1000*length,Math.round(1000*(b-start))),'title='+chapterLabel(ch,start).title)
    for(const [lo,hi,text] of titleTracks[i].cues){
      const first=Math.max(0,lo-start),last=Math.min(length,hi-start)
      if(last-first<.05)continue
      subtitles.push(String(++count),clock(first)+' --> '+clock(last),shotHeading(ch,lo).title+'  ·  '+text,'')
    }
  }
  writeFileSync(base+'.meta',metadata.join('\n')+'\n')
  writeFileSync(base+'.srt',subtitles.join('\n')+'\n')
}
async function film(){
  let from=0,offset=0
  if(process.env.RESUME){
    const state=JSON.parse(readFileSync(checkpoint,'utf8'))
    if(state.settings!==settings||state.bytes>statSync(raw).size)throw Error('Incompatible export checkpoint')
    from=state.frames
    offset=state.bytes
    truncateSync(raw,offset)
  }
  if(!process.env.SCORE_READY){
    const mix=spawnSync('sh',['scripts/assets/score.sh','--pcm'],{stdio:'inherit'})
    if(mix.status!==0)throw Error('Unable to generate lossless soundtrack')
  }
  if(statSync('.work/score.f32').size!==44100*8*duration)throw Error('Incorrect stereo sample count')
  const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const out=createWriteStream(raw,{flags:from?'a':'w'})
  const p=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width:width/2,height:height/2},deviceScaleFactor:2})
  let runtimeError=null
  p.on('console',m=>{if(m.type()==='error'){runtimeError=m.text().slice(0,500);console.error(runtimeError)}})
  p.on('pageerror',e=>{runtimeError=e.message;console.error(runtimeError)})
  p.on('crash',()=>console.error('Rendering page closed unexpectedly'))
  try{
    let begin=Date.now(),bytes=offset,frameCount=from
    await p.exposeFunction('videoPart',async(str,n)=>{
      const data=Buffer.from(str,'base64')
      if(runtimeError)throw Error(runtimeError)
      await new Promise((done,fail)=>out.write(data,e=>e?fail(e):done()))
      bytes+=data.length
      frameCount+=n
      writeFileSync(checkpoint+'.tmp',JSON.stringify({settings,bytes,frames:frameCount}))
      renameSync(checkpoint+'.tmp',checkpoint)
      if(frameCount>=total||frameCount%(fps*12)===0){
        const seconds=(Date.now()-begin)/1000
        const speed=(frameCount-from)/seconds
        console.log(frameCount+'/'+total,(bytes/1e6).toFixed(1)+' MB',speed.toFixed(2)+' fps','ETA '+Math.ceil((total-frameCount)/speed)+'s')
      }
    })
    await p.goto(pathToFileURL(resolve('Astra.html')).href+'?still&qa',{timeout:30000})
    await p.waitForFunction(()=>window.loaded,null,{timeout:60000})
    await prepareLayers(p)
    await addCues(p,sound)
    begin=Date.now()
    await p.evaluate(async ({start,from,total,width,height,samples,fps,codec,bitrate,hevc})=>{
      const stage=window.stage,cinema=stage.cinema
      cinema.quality=2
      cinema.resize()
      const canvas=cinema.renderer.domElement
      if(canvas.width!==width||canvas.height!==height)throw Error('Unexpected framebuffer size')
      const config={codec,width,height,framerate:fps,bitrate,latencyMode:'quality',hardwareAcceleration:'prefer-hardware',bitrateMode:'variable'}
      if(hevc)config.hevc={format:'annexb'}
      else config.avc={format:'annexb'}
      if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('Encoder unavailable. Try CODEC=avc1.640033')
      const exposed=new OffscreenCanvas(width,height)
      const ctx=exposed.getContext('2d',{alpha:false,willReadFrequently:false})
      let fail,queue=[],last=-1
      const encoder=new VideoEncoder({
        error:e=>{fail=e},
        output:chunk=>{
          if(chunk.timestamp<=last)fail=new Error('Reordered frames')
          last=chunk.timestamp
          const bytes=new Uint8Array(chunk.byteLength)
          chunk.copyTo(bytes)
          queue.push(bytes)
        }
      })
      encoder.configure(config)
      let next=0
      for(let frame=from;frame<total;frame++){
        const t=start+frame/fps
        if(frame>=next){
          stage.journey.prune(t)
          await stage.journey.prepare(t,2.5)
          next=frame+2*fps
        }
        if(!stage.journey.ready(t))throw Error('Scene not ready at '+t)
        for(let j=0;j<samples;j++){
          const shutter=t+(j+.5)/samples*(.5/fps)
          stage.fly(shutter)
          if(ctx){ctx.globalAlpha=1/(j+1);ctx.drawImage(canvas,0,0)}
        }
        ctx.globalAlpha=1
        window.astraFilm.paint(ctx,width,height,t)
        if(fail)throw fail
        const capture=new VideoFrame(exposed,{timestamp:Math.round(frame*1e6/fps),duration:Math.round(1e6/fps),alpha:'discard'})
        encoder.encode(capture,{keyFrame:frame%(fps*2)===0})
        capture.close()
        if(encoder.encodeQueueSize>6){
          await new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
        }
        if((frame+1)%(fps*4)===0||frame+1===total){
          await encoder.flush()
          if(fail)throw fail
          const gl=cinema.renderer.getContext()
          if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error at '+t)
          if(queue.length!==frame%(4*fps)+1)throw Error('Missing frame before '+t)
          const data=new Uint8Array(queue.reduce((sum,chunk)=>sum+chunk.length,0))
          let offset=0
          for(const block of queue){data.set(block,offset);offset+=block.length}
          await window.videoPart(data.toBase64(),queue.length)
          queue=[]
        }
      }
      encoder.close()
    },{start,from,total,width,height,samples,fps,codec,bitrate,hevc})
    if(runtimeError)throw Error(runtimeError)
    if(frameCount!==total)throw Error('Missing frames '+frameCount+'/'+total)
  }finally{
    out.end()
    await once(out,'finish')
    await browser.close()
  }
}
if(!process.env.MUX_ONLY)await film()
if(!existsSync(raw))throw Error('Missing bitstream')
const state=JSON.parse(readFileSync(checkpoint,'utf8'))
if(state.settings!==settings||state.frames!==total||statSync(raw).size!==state.bytes)
  throw Error('Bitstream does not match the complete render')
if(statSync(sound).size!==44100*8*duration)throw Error('Invalid audio length')
outputMetadata()
const temp=base+'.tmp.mp4'
const ffmpeg=spawnSync('ffmpeg',['-hide_banner','-loglevel','warning','-y','-fflags','+genpts','-r',String(fps),'-i',raw,
  '-f','f32le','-ar','44100','-ac','2','-ss',String(start),'-t',String(length),'-i',sound,
  '-f','ffmetadata','-i',base+'.meta','-i',base+'.srt','-map','0:v:0','-map','1:a:0','-map','3:s:0','-map_metadata','2','-map_chapters','-1',
  // WebCodecs yields an ordered elementary stream with no container clocks.
  '-c:v','copy','-bsf:v','setts=ts=N:duration=1:time_base=1/'+fps,'-tag:v',hevc?'hvc1':'avc1',
  '-c:a','aac','-b:a','320k','-c:s','mov_text','-disposition:s:0','0',
  '-metadata:s:s:0','language=zho','-metadata:s:s:0','title=简体中文','-movflags','+faststart',temp],{stdio:'inherit'})
if(ffmpeg.status!==0)throw Error('MP4 mux failed')
// Add chapters after establishing the movie timebase. A raw HEVC stream
// can otherwise propagate nanosecond time units into the QT chapter track.
const finished=base+'.chaptered.mp4'
const markerPass=spawnSync('ffmpeg',['-v','error','-y','-i',temp,'-f','ffmetadata','-i',base+'.meta',
  '-map','0:v','-map','0:a','-map','0:s','-map_metadata','1','-map_chapters','1','-c','copy',
  '-disposition:s:0','0','-movflags','+faststart',finished],{stdio:'inherit'})
if(markerPass.status!==0)throw Error('Chapter mux failed')
markChineseChapters(finished)
renameSync(finished,movie)
unlinkSync(temp)
if(!process.env.KEEP_RAW&&!process.env.MUX_ONLY)unlinkSync(raw)
console.log(movie,Math.round(statSync(movie).size/1e6)+' MB')
