// Exercise the native media decoder while the loopback origin deliberately
// withholds bytes. No bitrate or timing assumptions about the test machine.
import assert from 'node:assert/strict'
import {scoreFile} from './assets/earthlight.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,statSync} from 'node:fs'
import {chromium,firefox,webkit} from 'playwright'
import {servePagesDirectory} from './test-cloudflare.mjs'
import {voyagerStart} from '../src/voyage.ts'
import {flightEnd,stops} from '../src/centauri.ts'
import {burstPeak,minimumLight} from '../src/betelgeuse.ts'
import {redClassicStart,cygnusClassicStart,galacticClassicStart,archesClassicStart,crabClassicStart,eagleClassicStart,wrClassicStart} from '../src/approach.ts'

const engine=process.env.BROWSER||'chrome'
const scoreBytes=statSync(scoreFile()).size
const browser=engine==='webkit'?await webkit.launch():engine==='firefox'?await firefox.launch():
  await chromium.launch({channel:'chrome',args:['--enable-gpu']}).catch(()=>chromium.launch({args:['--enable-gpu']}))
let allow=0,tail=Infinity,truncate=true,damaged=false
const allowed=start=>start<allow||start>=tail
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
  if(allowed(start))return false
  held.add({start,res,data})
  return true
})
function release(limit=Infinity,from=Infinity){
  allow=limit
  tail=from
  for(const item of held)if(allowed(item.start)){
    held.delete(item)
    item.res.end(item.data)
  }
}
const check=async (fallback=false)=>{
  const p=await browser.newPage({reducedMotion:'reduce',locale:'zh-CN',viewport:{width:960,height:540}})
  // Include all music blocks plus the rest of the page in the timing log.
  // The default buffer can fill up before the last part of a long score.
  await p.addInitScript(n=>performance.setResourceTimingBufferSize(n+256),site.blockCount)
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
      const loaded=site.requests.length
      await p.evaluate(t=>astra.seek(t,true),wrClassicStart)
      await p.waitForFunction(t=>astra.state.audioTime>t+.2&&Math.abs(astra.state.audioTime-astra.state.time)<.3,wrClassicStart)
      assert.equal(site.requests.length,loaded,'Fallback downloaded the score again after a jump')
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
    release(2e6) // keep the background queue busy before testing direct seeks
    await p.waitForFunction(()=>astra.state.time>8&&Math.abs(astra.state.audioTime-astra.state.time)<.35)
    await p.evaluate(()=>document.querySelector('[data-rate="1"]').click())
    // Interrupt a long seek, then replace it before the server responds.
    allow=0
    await p.evaluate(t=>astra.seek(t,true),stops.siriusB)
    await busy()
    await p.evaluate(t=>astra.seek(t,true),voyagerStart+23.9)
    await busy()
    assert.equal((await read()).time,voyagerStart+23.9)
    const lateOffset=scoreBytes*stops.siriusB/flightEnd
    assert.ok([...held].some(r=>Math.abs(r.start-lateOffset)<512*1024),'The late chapter must bypass the background queue')
    // Some decoders finish the previous read before issuing the new one.
    // Release both seeks while the sequential queue is still blocked.
    release(2e6,13e6)
    await p.waitForFunction(t=>astra.state.audioTime>t&&Math.abs(astra.state.time-astra.state.audioTime)<.25&&
      document.querySelector('.record-language')?.textContent==='普通话',voyagerStart+24)
    assert.ok(site.requests.some(b=>b.start>13e6&&b.start<15e6))
    assert.ok(!site.requests.some(b=>b.start>5e6&&b.start<12e6))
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
    release()
    await p.click('#reload')
    await p.waitForFunction(t=>astra.state.audioTime>t+.15&&Math.abs(astra.state.time-astra.state.audioTime)<.3,stopped)
    assert.equal(await p.evaluate(()=>score.playbackRate),2)
    await p.keyboard.press('k')
    console.log(engine,'Title independent of audio, first-block playback, stall, interrupted seek, integrity checks and recovery passed.')
  }catch(e){console.error(errors,await read().catch(()=>null),site.requests.slice(-8));throw e}
  finally{release();await p.close()}
}
async function completeInBackground(mode){
  // Hold the continuation, then require the whole score without another
  // gesture. Disable the HTTP cache to catch duplicate downloads on replay.
  const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:960,height:540}})
  await p.addInitScript(n=>performance.setResourceTimingBufferSize(n+256),site.blockCount)
  await p.route('**/assets/score/*.bin',route=>route.continue())
  const before=site.requests.length
  const onTitle=mode==='title'||mode==='home'
  allow=1
  try{
    await p.goto(site.url+'?qa',{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>window.loaded)
    if(mode!=='title'){
      await p.click('#begin')
      await p.waitForFunction(()=>astra.state.audioTime>.1&&astra.state.time>.1)
      if(mode==='paused')await p.keyboard.press('k')
      if(mode==='muted')await p.keyboard.press('m')
      if(mode==='home')await p.click('#home')
    }
    const initial=await p.evaluate(()=>astra.state)
    assert.equal(initial.active,onTitle?'title':'flight')
    assert.equal(initial.playing,mode==='playing'||mode==='muted')
    assert.equal(initial.audio,mode==='playing')
    release()
    await p.waitForFunction(count=>performance.getEntriesByType('resource')
      .filter(r=>r.name.endsWith('.bin')&&r.name.includes('/assets/score/')).length===count,
      site.blockCount,{timeout:15000})
    const done=await p.evaluate(()=>astra.state)
    assert.equal(done.active,initial.active)
    assert.equal(done.playing,initial.playing)
    assert.equal(done.audio,initial.audio)
    if(!initial.playing)assert.equal(done.time,initial.time)
    assert.equal(new Set(site.requests.slice(before).map(b=>b.start)).size,site.blockCount)
    allow=0 // replay and distant seeks must work without the origin
    if(onTitle)await p.click('#begin')
    else if(mode==='paused')await p.keyboard.press('k')
    else if(mode==='muted')await p.keyboard.press('m')
    await p.waitForFunction(t=>astra.state.audio&&astra.state.audioTime>t+.15,initial.time)
    for(const at of [
      redClassicStart,stops.betelgeuseCells,stops.betelgeuse+burstPeak,stops.betelgeuse+minimumLight,
      cygnusClassicStart,crabClassicStart,eagleClassicStart,stops.eagleDisk,stops.eagleFactory+23,stops.eagleYoung,
      wrClassicStart,stops.wrCarbon,stops.wrTurn+18,archesClassicStart,stops.archesOrbit+8,stops.archesVista,
      galacticClassicStart,stops.minispiral,stops.s2Orbit+32,stops.sagittarius,stops.magnetic+13,
      stops.slingshot+36,stops.escape+25,stops.milkyWay+54,stops.onward+11,flightEnd-5
    ]){
      await p.evaluate(t=>astra.seek(t,true),at)
      await p.waitForFunction(t=>astra.state.audioTime>t+.2&&Math.abs(astra.state.audioTime-astra.state.time)<.3,at)
    }
    assert.equal(site.requests.length-before,site.blockCount,'A cached block was fetched twice')
    console.log(engine,mode,site.blockCount,'blocks completed. Playback state preserved, no repeat transfers.')
  }finally{release();await p.close()}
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
      const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))
      const ranged=await digest(bytes)
      const entire=await fetch(track)
      if(entire.status!==200||Number(entire.headers.get('Content-Length'))!==size)throw Error('Bad full MP3 response')
      return [ranged,await digest(await entire.arrayBuffer())]
    },site.track)
    const original=readFileSync(scoreFile())
    const expected=createHash('sha256').update(original).digest()
    for(const hash of result)assert.deepEqual(Buffer.from(hash),expected)
    console.log(engine,'Full and ranged responses match the original MP3. All',original.length,'bytes verified.')
  }finally{await p.close()}
}
try{
  await check()
  allow=0
  await check(true)
  for(const mode of ['title','playing','paused','muted','home'])await completeInBackground(mode)
  await verifyTrack()
}finally{release();await browser.close();site.close()}
