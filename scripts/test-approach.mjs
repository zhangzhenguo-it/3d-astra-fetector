import assert from 'node:assert/strict'
import {casClassicStart,crabClassicStart,eagleClassicStart,longApproaches,skipCrossing} from '../src/approach.ts'
import {casStops,remnant} from '../src/cassiopeia.ts'
import {casViews} from '../src/cassiopeiaView.ts'
import {AU,lightYear,stellarTransit} from '../src/centauri.ts'
import {chapterAt,chapters,duration,stamp} from '../src/mission.ts'
import {flightPlan} from '../src/voyage.ts'

const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
export function testApproachTimes(){
  const long=flightPlan.filter(l=>l.length>lightYear)
  assert.deepEqual(long.map(l=>l.to),['proxima','barnard','siriusA','arcturus','cygnus','cassiopeia','crab','eagle'])
  assert.deepEqual(longApproaches.map(a=>a.to),long.map(l=>l.to))
  for(const [i,leg] of long.entries()){
    const {start,landing}=longApproaches[i]
    assert.equal(start,chapters[chapterAt(leg.start)].start)
    for(const t of [start,leg.start,(start+landing)/2,landing-.001])assert.equal(skipCrossing(t),landing)
    for(const t of [start-.001,landing,landing+.001,leg.end])assert.equal(skipCrossing(t),t)
    const cas=leg.to==='cassiopeia',crab=leg.to==='crab'
    const unit=cas||crab?lightYear:AU,distance=cas?120:crab?100:50
    close(stellarTransit(landing).toKm/unit,distance)
    assert.ok(stellarTransit(landing-.01).toKm>distance*unit&&stellarTransit(landing+.01).toKm<distance*unit)
    if(leg.to==='eagle'){
      assert.equal(landing,eagleClassicStart)
      close(landing,3291)
      assert.equal(chapters[chapterAt(landing)].id,'toEagle')
    }
    if(crab){
      assert.equal(landing,crabClassicStart)
      assert.equal(chapters[chapterAt(landing)].id,'toCrab')
    }
    if(cas){
      assert.equal(landing,casClassicStart)
      assert.equal(chapters[chapterAt(landing)].id,'toCassiopeia')
      for(const ar of [390/844,16/9,21/9]){
        const v=casViews(landing,ar)
        close(v.ly,120)
        assert.ok(v.observer.length()>remnant.shock+100)
      }
    }
  }
  for(const l of flightPlan.filter(l=>l.length<=lightYear)){
    for(const t of [l.start,(l.start+l.end)/2,l.end-.001])assert.equal(skipCrossing(t),t,l.to)
  }
  console.log('Six 50 AU entries, Cas A at 120 ly and the Crab at 100 ly verified. All shorter legs retained.')
}

// Observe the very first rendered frame. At cruise speed a single
// animation frame can move the probe well past the requested range.
export async function testApproachPlayer(page,click,mobile){
  const toggle='#skip-light-years'
  const state=()=>page.evaluate(()=>astra.state)
  const runtimes=()=>page.locator('.classic-length').allTextContents()
  const seek=async(t,play=false)=>{
    await page.evaluate(([t,play])=>astra.seek(t,play),[t,play])
    await page.waitForFunction(()=>!astra.state.waiting)
  }
  const home=async()=>{
    await click('#home')
    await page.waitForFunction(()=>astra.state.active==='title')
  }
  const arm=async from=>page.evaluate(from=>{
    const fly=stage.fly,ctx=document.querySelector('#navigation').getContext('2d'),fill=ctx.fillText
    window.entryFrame=null
    stage.fly=function(t){
      if(t>=from){
        delete this.fly
        const frame=window.entryFrame={time:t,text:[],chapter:document.querySelector('.titles').dataset.chapter,
          clock:document.querySelector('#time').textContent,slider:+document.querySelector('#scrub').value}
        ctx.fillText=function(text,...args){frame.text.push(text);return fill.call(this,text,...args)}
        queueMicrotask(()=>{delete ctx.fillText})
      }
      return fly.call(this,t)
    }
  },from)
  const check=async landing=>{
    await page.waitForFunction(t=>window.entryFrame&&astra.state.audio&&astra.state.playing&&
      !astra.state.waiting&&astra.state.audioTime>t+.2&&Math.abs(astra.state.time-astra.state.audioTime)<.3,landing)
    const frame=await page.evaluate(()=>window.entryFrame)
    close(frame.time,landing)
    close(frame.slider,landing,.026)
    assert.equal(frame.clock,stamp(landing))
    assert.equal(frame.chapter,chapters[chapterAt(landing)].id)
    const i=frame.text.indexOf('距目标')
    assert.ok(i>=0)
    const range=landing===casClassicStart?['120','光年']:landing===crabClassicStart?['100','光年']:['50.00','AU']
    assert.deepEqual(frame.text.slice(i+1,i+3),range)
  }

  assert.equal(await page.locator(toggle).getAttribute('aria-checked'),'false')
  await arm(0)
  await click('[data-classic="cassiopeia"]')
  await check(casClassicStart)
  await home()
  await arm(0)
  await click('[data-classic="crab"]')
  await check(crabClassicStart)
  await home()
  await arm(0)
  await click('[data-classic="eagle"]')
  await check(eagleClassicStart)
  await home()
  // Reach the first crossing from the final seconds of the look back.
  await click('#begin')
  const first=longApproaches[0]
  await seek(first.start-.4,true)
  await page.locator('#crossing-prompt').waitFor({state:'visible'})
  const held=await state()
  assert.ok(!held.playing&&!held.audio&&!held.skipLong)
  close(held.time,first.start)
  await arm(first.landing)
  await click('#crossing-yes')
  await check(first.landing)
  await home()
  assert.equal(await page.locator(toggle).getAttribute('aria-checked'),'true')
  assert.deepEqual(await runtimes(),['29:23','24:13','17:10','08:40'])
  await arm(0)
  await click('.stop.toEagle')
  await check(eagleClassicStart)
  await home()
  await arm(0)
  await click('.stop.toCrab')
  await check(crabClassicStart)
  await home()
  await arm(0)
  await click('.stop.toCassiopeia')
  await check(casClassicStart)
  // Start just before departure and let the real media clock run across it.
  for(const {start,landing} of longApproaches){
    await seek(start-.35)
    await arm(start)
    await page.keyboard.press('k')
    await check(landing)
    assert.ok(await page.locator('#crossing-prompt').isHidden())
  }
  const crossing=longApproaches[1]
  await click(toggle)
  await seek(crossing.start+2)
  assert.equal((await state()).time,crossing.start+2)
  await click(toggle)
  assert.equal((await state()).time,crossing.landing)
  assert.equal((await state()).playing,false)
  // Switch on during a running crossing, preserving the chosen speed.
  await click(toggle)
  await click('#speed')
  await click('[data-rate="2"]')
  const last=longApproaches.at(-1)
  await seek(last.start+20,true)
  await arm(last.landing)
  await click(toggle)
  await check(last.landing)
  assert.equal((await state()).rate,2)
  await page.keyboard.press('k')
  await click('#speed')
  await click('[data-rate="1"]')
  // Dragging remains continuous. Release inside a crossing to take the jump.
  const box=await page.locator('#scrub').boundingBox()
  const target=(last.start+25)/duration
  const x=box.x+target*box.width,y=box.y+box.height/2
  if(mobile)await page.touchscreen.tap(x,y)
  else{
    await page.mouse.move(x,y)
    await page.mouse.down()
    const t=(await state()).time
    assert.ok(t>=last.start&&t<last.landing)
    await page.mouse.up()
  }
  await page.waitForFunction(t=>!astra.state.waiting&&astra.state.time===t,last.landing)
  assert.equal((await state()).playing,false)
  await seek(last.landing+3)
  assert.equal((await state()).time,last.landing+3)
  await seek(casStops.neutronFlight+1)
  assert.equal((await state()).time,casStops.neutronFlight+1)
  await click(toggle)
  await home()
  assert.equal((await state()).skipLong,false)
  assert.deepEqual(await runtimes(),['34:26','27:48','19:24','08:40'])
  console.log('Classic flights, eight automatic seeks, audio, pause, scrub and short flight passed.')
}
