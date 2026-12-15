import assert from 'node:assert/strict'
import {chapterAt,duration} from '../src/mission.ts'
import {stops} from '../src/centauri.ts'
import {playerTurn} from '../src/viewport.ts'

// A screen angle change can precede or follow the resize. Hold the chosen
// physical edge at the top whenever an angle is available, including on
// devices with a naturally wide screen.
for(let anchor=0;anchor<4;anchor++)for(let screen=0;screen<4;screen++){
  const portrait=anchor%2!==screen%2
  assert.equal((playerTurn('landscape',portrait,anchor,screen)+screen)%4,anchor)
  assert.equal((playerTurn('reverse',portrait,anchor,screen)+screen)%4,(anchor+2)%4)
  for(const tall of [true,false]){
    assert.equal(playerTurn('auto',tall,anchor,screen),0)
    for(const m of ['landscape','reverse'])assert.equal(playerTurn(m,tall,anchor,screen)%2,Number(tall))
  }
}

export async function testOrientation(p,tap){
  const initial=p.viewportSize()
  const state=()=>p.evaluate(()=>astra.state)
  const control=p.locator('#landscape')
  const check=async mode=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const layout=await p.evaluate(()=>{
      const rect=id=>document.querySelector(id).getBoundingClientRect()
      const {width,height}=rect('#scene'),{camera,resolution}=stage.cinema
      const ids=['#landscape','#settings','#language','#sound','#fullscreen','#lock','#play','#speed','#quality','#subtitles','#playlist']
      const clipped=ids.filter(id=>{
        const box=rect(id)
        return box.width&&getComputedStyle(document.querySelector(id)).visibility!=='hidden'&&
          (box.left<-.5||box.right>innerWidth+.5||box.top<-.5||box.bottom>innerHeight+.5)
      })
      return {coverage:[width-innerWidth,height-innerHeight],aspect:camera.aspect,pixels:resolution.x/resolution.y,
        locked:document.querySelector('[data-orientation][aria-pressed=true]').dataset.orientation,clipped}
    })
    assert.equal(layout.locked,mode)
    assert.equal(await control.getAttribute('aria-pressed'),String(mode!=='auto'))
    assert.ok(layout.coverage.every(n=>Math.abs(n)<.5))
    const {width,height}=p.viewportSize()
    const ratio=mode==='auto'?width/height:Math.max(width,height)/Math.min(width,height)
    assert.ok(Math.abs(layout.aspect-ratio)<.001&&Math.abs(layout.pixels-ratio)<.01,JSON.stringify(layout))
    assert.deepEqual(layout.clipped,[])
  }
  await check('auto')
  await tap('#landscape')
  await check('landscape')
  assert.equal(await p.evaluate(()=>document.fullscreenElement===null),true)
  await tap('.stop.toArcturus')
  await p.waitForFunction(t=>astra.state.playing&&astra.state.time>t&&astra.state.audio,stops.toArcturus)
  const before=await state()
  await tap('#settings')
  await tap('[data-orientation=reverse]')
  await check('reverse')
  const after=await state()
  assert.ok(after.audio&&after.playing&&after.time>=before.time&&after.time<before.time+4)
  await tap('#playlist')
  await tap('.entry[data-to="'+chapterAt(stops.arcturus)+'"]')
  await p.waitForFunction(t=>astra.state.time>t+.35&&!astra.state.waiting,stops.arcturus)
  await tap('#play')
  const paused=await state()
  assert.ok(!paused.playing)
  assert.ok(await p.locator('#observation[data-body=arcturus]').isVisible())
  await tap('#lock')
  assert.ok(await control.isHidden())
  await p.setViewportSize({width:initial.height,height:initial.width})
  await check('reverse')
  await p.setViewportSize(initial)
  await check('reverse')
  assert.ok((await state()).locked)
  await tap('#lock')
  assert.equal((await state()).time,paused.time)
  for(const [mode,t] of [['reverse',stops.arcturusFlight+16],['landscape',stops.arcturus+36]]){
    if(mode==='landscape'){
      await tap('#settings')
      await tap('[data-orientation=landscape]')
      await check(mode)
    }
    const b=await p.locator('#scrub').boundingBox()
    const f=mode==='landscape'?t/duration:1-t/duration
    assert.ok(b.height>b.width)
    await p.touchscreen.tap(Math.round(b.x+b.width/2),Math.round(b.y+f*b.height))
    await p.waitForFunction(nav=>!astra.state.waiting&&astra.state.navDrawn===nav,mode==='reverse')
    const s=await state()
    assert.ok(!s.playing&&Math.abs(s.time-t)<duration/b.height+0.1,mode+' scrub at '+s.time)
    assert.equal(s.navDrawn,mode==='reverse')
    if(mode==='reverse'){
      // In this orientation the left side of the player lies against
      // the bottom of the phone. Measure the ink, excluding canvas padding.
      const margins=await p.evaluate(()=>{
        const style=document.getElementById('viewport').style
        style.setProperty('--safe-left','59px')
        style.setProperty('--safe-right','59px')
        const data=document.getElementById('navigation').getBoundingClientRect()
        const chart=document.getElementById('star-chart').getBoundingClientRect()
        style.removeProperty('--safe-left')
        style.removeProperty('--safe-right')
        return [innerHeight-data.bottom+110*data.height/655,chart.top+114*chart.height/450]
      })
      assert.ok(margins.every(n=>n>59),'Display cutout obscures telemetry '+margins)
    }
  }
  await tap('#language')
  await tap('[data-language=en]')
  assert.equal(await control.getAttribute('aria-label'),'Use automatic orientation')
  await tap('#language')
  await tap('[data-language=zh]')
  await tap('#settings')
  await tap('#about')
  await tap('#dismiss-info')
  await tap('#landscape')
  await check('auto')
  await tap('#home')
  await p.waitForFunction(()=>astra.state.active==='title')
  console.log('Mobile landscape lock passed. Both directions, resize, scrub, data, dialogs, controls, audio and release.')
}
