// Exercise the native media decoder while the loopback origin deliberately
// withholds bytes. No bitrate or timing assumptions about the test machine.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {chromium,firefox,webkit} from 'playwright'
import {servePagesDirectory} from './test-cloudflare.mjs'
import {voyagerStart} from '../src/voyage.ts'

const engine=process.env.BROWSER||'chrome'
const browser=engine==='webkit'?await webkit.launch():engine==='firefox'?await firefox.launch():
  await chromium.launch({channel:'chrome',args:['--enable-gpu']}).catch(()=>chromium.launch({args:['--enable-gpu']}))
let allow=0,truncate=true,damaged=false
const held=new Set()
const site=await servePagesDirectory(({start},res,data)=>{
  if(truncate){
    truncate=false
    // A truncated, otherwise successful 200 must never get to the decoder.
    res.end(data.subarray(0,500))
    return true
  }
  if(damaged&&start>7e6&&start<9e6){
    res.end(Buffer.alloc(data.length)) // correct length, wrong bytes
    return true
  }
  if(start<allow)return false
  held.add({start,res,data})
  return true
})
function release(limit=Infinity){
  allow=limit
  for(const item of held)if(item.start<limit){
    held.delete(item)
    item.res.end(item.data)
  }
}
const check=async (fallback=false)=>{
  const p=await browser.newPage({reducedMotion:'reduce',locale:'zh-CN',viewport:{width:960,height:540}})
  p.setDefaultTimeout(15000)
  if(fallback)await p.addInitScript(()=>Object.defineProperty(navigator,'serviceWorker',{value:undefined}))
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(...args){window.score=this;return play.apply(this,args)}
  })
  const read=()=>p.evaluate(()=>astra.state)
  const busy=()=>p.waitForFunction(()=>astra.state.waiting&&!document.querySelector('#busy').hidden&&
    document.querySelector('#busy').textContent==='正在载入配乐')
  try{
    const before=site.requests.length
    await p.goto(site.url+'?qa',{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>window.loaded)
    assert.equal((await read()).active,'title')
    assert.equal(site.requests[before]?.start,0)
    assert.ok(site.requests.slice(before).every(r=>r.start===0))
    await p.click('#begin')
    await busy()
    if(!fallback)assert.deepEqual(site.requests.slice(before).map(r=>r.start),[0,0])
    assert.equal((await read()).time,0,'The countdown started without the score')
    if(fallback){
      await p.keyboard.press('k')
      release()
      await p.waitForFunction(count=>performance.getEntriesByType('resource')
        .filter(r=>r.name.includes('/assets/score/')).length>=count,site.blockCount)
      assert.equal((await read()).audio,false,'A stale download restarted paused playback')
      await p.keyboard.press('k')
      await p.waitForFunction(()=>astra.state.audioTime>.1&&astra.state.time>.1)
      assert.equal(await p.evaluate(()=>score.src.startsWith('blob:')),true)
      assert.deepEqual(errors,[])
      console.log(engine,'Full-quality fallback passed with service workers disabled.')
      return
    }
    release(1) // the second block and the rest of the score stay offline
    await p.waitForFunction(()=>astra.state.time>.15&&astra.state.audioTime>.1)
    assert.ok(await p.evaluate(track=>score.src.endsWith(track),site.track))
    await p.evaluate(()=>document.querySelector('[data-rate="4"]').click())
    await busy()
    const stalled=await read()
    assert.ok(stalled.time>1&&stalled.time<7.1,'Unexpected stop at '+stalled.time)
    await p.waitForTimeout(400)
    assert.equal((await read()).time,stalled.time,'Picture drifted through a network stall')
    release()
    await p.waitForFunction(()=>astra.state.time>8&&Math.abs(astra.state.audioTime-astra.state.time)<.35)
    await p.evaluate(()=>document.querySelector('[data-rate="1"]').click())
    // Interrupt a long seek, then replace it before the server responds.
    allow=0
    await p.evaluate(t=>astra.seek(t,true),1330)
    await busy()
    await p.evaluate(t=>astra.seek(t,true),voyagerStart+23.9)
    await busy()
    assert.equal((await read()).time,voyagerStart+23.9)
    release()
    await p.waitForFunction(t=>astra.state.audioTime>t&&Math.abs(astra.state.time-astra.state.audioTime)<.25&&
      document.querySelector('.record-language')?.textContent==='普通话',voyagerStart+24)
    assert.deepEqual(errors,[])
    // A failed seek can otherwise retry forever inside the native decoder.
    damaged=true
    await p.evaluate(()=>{document.querySelector('[data-rate="2"]').click();astra.seek(393,true)})
    await p.waitForFunction(()=>!document.querySelector('#error').hidden)
    assert.equal(await p.locator('#error strong').textContent(),'无法载入配乐')
    assert.equal((await read()).playing,false)
    const stopped=(await read()).time
    assert.ok(Math.abs(stopped-393)<.3)
    damaged=false
    await p.click('#reload')
    await p.waitForFunction(t=>astra.state.audioTime>t+.15&&Math.abs(astra.state.time-astra.state.audioTime)<.3,stopped)
    assert.equal(await p.evaluate(()=>score.playbackRate),2)
    await p.keyboard.press('k')
    console.log(engine,'Title independent of audio, first-block playback, stall, interrupted seek, integrity checks and recovery passed.')
  }catch(e){console.error(errors,await read().catch(()=>null),site.requests.slice(-8));throw e}
  finally{release();await p.close()}
}
async function verifyTrack(){
  const p=await browser.newPage({reducedMotion:'reduce'})
  try{
    await p.goto(site.url+'?qa')
    await p.waitForFunction(()=>window.loaded&&navigator.serviceWorker.controller)
    const result=await p.evaluate(async track=>{
      const get=range=>fetch(track,{headers:{Range:'bytes='+range}})
      const probe=await get('0-1')
      const size=Number(probe.headers.get('Content-Range')?.split('/')[1])
      if(probe.status!==206||!size||(await probe.arrayBuffer()).byteLength!==2)throw Error('Bad MP3 probe')
      const suffix=await get('-10')
      if(suffix.status!==206||(await suffix.arrayBuffer()).byteLength!==10)throw Error('Bad suffix')
      for(const range of [size+'-','80-50','-0']){
        const invalid=await get(range)
        if(invalid.status!==416||invalid.headers.get('Content-Range')!=='bytes */'+size)throw Error('Bad unsatisfied range')
      }
      const bytes=new Uint8Array(size)
      for(let pos=0;pos<size;){
        const response=await get(pos+'-')
        const block=new Uint8Array(await response.arrayBuffer())
        if(!block.length||response.status!==206||response.headers.get('Content-Range')!=='bytes '+pos+'-'+(pos+block.length-1)+'/'+size)
          throw Error('Gap or overlap at '+pos)
        bytes.set(block,pos)
        pos+=block.length
      }
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
    },site.track)
    const original=readFileSync('public/media/score.mp3')
    assert.deepEqual(Buffer.from(result),createHash('sha256').update(original).digest())
    console.log(engine,'Browser range responses match the original MP3. All',original.length,'bytes verified.')
  }finally{await p.close()}
}
try{
  await check()
  allow=0
  await check(true)
  await verifyTrack()
}finally{release();await browser.close();site.close()}
