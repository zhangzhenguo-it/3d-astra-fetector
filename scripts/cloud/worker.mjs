// One long-lived, network-isolated container per physical GPU. Only the
// compressed HEVC bytes and their index travel back over the SSH channel.
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createReadStream,unlinkSync} from 'node:fs'
import {createServer} from 'node:http'
import {createInterface} from 'node:readline'
import {pipeline} from 'node:stream/promises'
import {chromium} from 'playwright'
import {prepareExposure} from '../film-frame.mjs'
import {prepareLayers} from '../film-layers.mjs'
import {prepareCapture} from './capture.mjs'
import {checkEncoder,encode} from './encoder.mjs'
import {checksum} from './parts.mjs'
import {isolatedModel,fps,height,parts,samples,width} from './plan.mjs'

const [mode,uuid,job]=process.argv.slice(2)
const list=execFileSync('nvidia-smi',['--query-gpu=uuid,name','--format=csv,noheader'],{encoding:'utf8'})
const model=isolatedModel(list,uuid)
const encoders=execFileSync('ffmpeg',['-hide_banner','-encoders'],{encoding:'utf8'})
if(!/\bhevc_nvenc\b/.test(encoders))throw Error('FFmpeg lacks hevc_nvenc')
const chrome=execFileSync('google-chrome',['--version'],{encoding:'utf8'}).trim()
if(mode==='check'){
  const browser=await launchChrome()
  try{
    const page=await browser.newPage()
    await page.evaluate(prepareCapture,{model,probe:true})
    checkEncoder()
    console.log(uuid,'NVIDIA',model,chrome,'WebGL2 hevc_nvenc')
  }finally{await browser.close()}
}else if(mode==='render'&&/^[a-f0-9]{64}$/.test(job)){
  await serve()
}else throw Error('Expected check or render')

function launchChrome(){
  return chromium.launch({channel:'chrome',args:[
    '--js-flags=--expose-gc','--enable-gpu','--enable-webgl','--use-gl=angle','--use-angle=gl-egl',
    '--ignore-gpu-blocklist','--disable-software-rasterizer','--disable-background-timer-throttling',
    '--disable-renderer-backgrounding','--force-color-profile=srgb'
  ]})
}

async function serve(){
  const state={sink:null,error:null}
  // The input frame stays inside this container's private loopback namespace.
  const server=createServer(async(req,res)=>{
    try{
      if(req.method==='GET'&&req.url==='/?still&qa'){
        res.setHeader('Content-Type','text/html; charset=utf-8')
        await pipeline(createReadStream('Astra.html'),res)
        return
      }
      const match=/^\/frames\/(\d+)$/.exec(req.url)
      if(req.method!=='POST'||!match||!state.sink){res.writeHead(404).end();return}
      await state.sink.send(Number(match[1]),req)
      res.writeHead(204).end()
    }catch(e){
      state.error=e
      console.error(e.message)
      res.destroy()
    }
  })
  server.keepAliveTimeout=60000
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const browser=await launchChrome()
  const stop=()=>{void browser.close()}
  process.stdin.on('end',stop)
  process.on('SIGTERM',stop)
  try{
    const page=await browser.newPage({locale:'zh-CN',viewport:{width:width/2,height:height/2},deviceScaleFactor:2})
    page.on('pageerror',e=>{state.error=e})
    page.on('console',msg=>{if(msg.type()==='error')state.error=Error(msg.text().slice(0,500))})
    page.on('crash',()=>{state.error=Error('Chrome crashed')})
    await page.goto('http://127.0.0.1:'+server.address().port+'/?still&qa',{timeout:120000})
    await page.waitForFunction(()=>window.loaded,null,{timeout:120000})
    await page.evaluate(prepareExposure,{width,height,fps,samples})
    await page.evaluate(prepareCapture,{width,height,fps,model})
    await prepareLayers(page)
    if(state.error)throw state.error
    const lines=createInterface({input:process.stdin,terminal:false})
    console.log(JSON.stringify({ready:uuid,job}))
    for await(const line of lines){
      const id=JSON.parse(line)
      if(!Number.isInteger(id)||!parts[id])throw Error('Unknown part')
      const part=parts[id],file='/tmp/slice.hevc'
      const info=await encode(page,part,state,file)
      if(state.error)throw state.error
      console.log(JSON.stringify({job,first:part.first,frames:part.frames,...info,sha256:await checksum(file)}))
      for await(const chunk of createReadStream(file)){
        if(!process.stdout.write(chunk))await once(process.stdout,'drain')
      }
      unlinkSync(file)
    }
  }finally{
    server.close()
    await browser.close()
  }
}
