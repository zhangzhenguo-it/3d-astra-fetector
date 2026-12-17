// Render a clean uninterrupted take from the exact same 3D stage as Astra.html.
// Requires Chrome with WebCodecs, a hardware encoder, Playwright and FFmpeg.
import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createWriteStream,mkdirSync,readFileSync,writeFileSync,renameSync,unlinkSync,existsSync,statSync,truncateSync} from 'node:fs'
import {once} from 'node:events'
import {duration} from '../src/mission.ts'
import {prepareExposure} from './film-frame.mjs'
import {prepareLayers} from './film-layers.mjs'
import {addCues} from './film-sound.mjs'
import {muxFilm} from './film-mux.mjs'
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
mkdirSync('.work',{recursive:true})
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
    await p.evaluate(prepareExposure,{width,height,fps,samples})
    addCues(sound)
    begin=Date.now()
    await p.evaluate(async ({start,from,total,width,height,samples,fps,codec,bitrate,hevc})=>{
      const {cinema}=window.stage
      const config={codec,width,height,framerate:fps,bitrate,latencyMode:'quality',hardwareAcceleration:'prefer-hardware',bitrateMode:'variable'}
      if(hevc)config.hevc={format:'annexb'}
      else config.avc={format:'annexb'}
      if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('Encoder unavailable. Try CODEC=avc1.640033')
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
      for(let frame=from;frame<total;frame++){
        const t=start+frame/fps
        const exposed=await window.astraExpose(t)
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
const finished=muxFilm({base,start,length,fps,raw,sound,hevc})
renameSync(finished,movie)
if(!process.env.KEEP_RAW&&!process.env.MUX_ONLY)unlinkSync(raw)
console.log(movie,Math.round(statSync(movie).size/1e6)+' MB')
