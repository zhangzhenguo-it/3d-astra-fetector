import assert from 'node:assert/strict'
import {centauriDeparture,longApproaches} from '../src/approach.ts'

// Playwright keeps its tabs visible, even after bringToFront on another tab.
// Change just the visibility signal. Use the real decoder and count 3D draws.
export async function testBackground(page,click){
  const control='#background-playback'
  const toggle=async()=>{
    await click('#settings')
    await click(control)
    await page.keyboard.press('Escape')
  }
  const visibility=hidden=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
    document.dispatchEvent(new Event('visibilitychange'))
    return {...astra.state,draws:window.draws,now:performance.now()}
  },hidden)
  const stats=()=>page.evaluate(()=>({...astra.state,draws:window.draws}))
  const key=key=>page.keyboard.press(key)
  await page.evaluate(()=>{
    window.draws=0
    const fly=stage.fly,play=HTMLMediaElement.prototype.play
    stage.fly=function(t){window.draws++;return fly.call(this,t)}
    window.backgroundTest={play,times:[]}
    HTMLMediaElement.prototype.play=function(...args){
      backgroundTest.audio=this
      backgroundTest.times.push(astra.state.time)
      return play.apply(this,args)
    }
  })
  try{
    assert.equal(await page.locator(control).getAttribute('aria-checked'),'false')
    const away=await visibility(true)
    assert.ok(!away.playing&&!away.audio)
    await page.waitForTimeout(160)
    assert.equal((await stats()).time,away.time)
    await visibility(false)
    await page.waitForFunction(t=>astra.state.time>t&&astra.state.audio,away.time)
    await toggle()
    assert.equal(await page.locator(control).getAttribute('aria-checked'),'true')
    await click('#speed')
    await click('[data-rate="2"]')
    await page.evaluate(()=>astra.seek(14,true))
    await page.waitForFunction(()=>!astra.state.waiting&&astra.state.audioTime>14)
    const start=await visibility(true)
    await page.waitForFunction(t=>astra.state.time>t+1.1,start.time)
    const hidden=await stats()
    assert.ok(hidden.playing&&hidden.audio&&hidden.rate===2)
    assert.equal(hidden.draws,start.draws)
    await page.evaluate(()=>backgroundTest.audio.pause())
    await page.waitForFunction(()=>!astra.state.playing)
    const stopped=await stats()
    await page.evaluate(()=>backgroundTest.audio.play())
    await page.waitForFunction(t=>astra.state.playing&&astra.state.time>t,stopped.time)
    const calls=await page.evaluate(()=>backgroundTest.times.length)
    const back=await visibility(false)
    assert.ok(back.time>=hidden.time&&Math.abs(back.time-back.audioTime)<.3)
    await page.waitForFunction(n=>window.draws>n,start.draws)
    assert.equal(await page.evaluate(()=>backgroundTest.times.length),calls,'Returning restarted the score')
    assert.ok(await page.locator('#flight-prompt').isVisible())
    await key('k')
    const paused=await visibility(true)
    await page.waitForTimeout(160)
    const held=await visibility(false)
    assert.ok(!held.playing&&!held.audio&&held.time===paused.time)
    await key('m')
    await key('k')
    const muted=await visibility(true)
    await page.waitForTimeout(380)
    const resumed=await visibility(false)
    assert.ok(!resumed.audio&&resumed.playing)
    assert.ok(Math.abs(resumed.time-muted.time-(resumed.now-muted.now)*.002)<.1)
    await key('m')
    await page.waitForFunction(()=>astra.state.audio&&!astra.state.waiting)
    // The decision at Alpha Centauri still belongs to the viewer.
    await visibility(true)
    await page.evaluate(t=>astra.seek(t-.7,true),centauriDeparture.start)
    await page.waitForFunction(()=>document.getElementById('crossing-prompt').open)
    const stop=await visibility(false)
    assert.equal(stop.time,centauriDeparture.start)
    assert.ok(!stop.playing&&!stop.audio)
    await click('#crossing-yes')
    await page.waitForFunction(()=>astra.state.audio&&!astra.state.waiting)
    const next=longApproaches[1]
    await visibility(true)
    await page.evaluate(t=>astra.seek(t-.8,true),next.start)
    await page.waitForFunction(t=>astra.state.audioTime>=t&&astra.state.time>=t,next.landing)
    assert.ok(await page.evaluate(t=>backgroundTest.times.includes(t),next.landing),'Late audio event shortened the approach')
    await visibility(false)
    await page.waitForFunction(()=>!astra.state.waiting&&Math.abs(astra.state.audioTime-astra.state.time)<.3)
    await click('#skip-light-years')
    await toggle()
    await click('#speed')
    await click('[data-rate="1"]')
    await click('#home')
    await page.waitForFunction(()=>astra.state.active==='title')
    await click('#begin')
    await page.waitForFunction(()=>astra.state.audio&&astra.state.time>.1)
    console.log('Background playback, paused and muted clocks, rendering, prompts and foreground sync passed.')
  }finally{
    await page.evaluate(()=>{
      delete stage.fly
      delete window.draws
      HTMLMediaElement.prototype.play=backgroundTest.play
      delete window.backgroundTest
      delete document.hidden
    })
  }
}
