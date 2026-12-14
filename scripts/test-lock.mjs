import assert from 'node:assert/strict'
import {duration} from '../src/mission.ts'

// Called on a playing chapter after resources and audio have started.
// Trigger real clicks/taps and key presses, including an idle/wake cycle.
export async function testLock(page,mobile){
  const activate=selector=>mobile?page.tap(selector):page.click(selector)
  const state=()=>page.evaluate(()=>astra.state)
  const view=page.viewportSize()
  const lock=page.locator('#lock')
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const locked=async()=>{
    const s=await state()
    assert.ok(s.locked)
    assert.equal(await lock.getAttribute('aria-pressed'),'true')
    assert.equal(await lock.getAttribute('aria-label'),s.language==='en'?'Unlock controls':'解锁')
    assert.deepEqual(await page.locator('.mast button:visible,.hud :is(button,input):visible,.popup:visible,dialog:visible').evaluateAll(els=>els.map(el=>el.id)),['lock'])
    assert.ok(await page.locator('.hud').isHidden())
    assert.ok(await page.locator('#scrub').isHidden())
  }
  const before=await state()
  assert.ok(before.playing&&before.audio&&!before.locked)
  const position=await lock.boundingBox()
  assert.ok(position.x>view.width*.75&&position.y<view.height*.2)
  await activate('#settings')
  await activate('#show-fps')
  await activate('#lock')
  await locked()
  const after=await lock.boundingBox()
  assert.ok(Math.abs(position.x-after.x)<.5&&Math.abs(position.y-after.y)<.5)
  // No input for long enough to dim the corner button, then move across
  // the former click targets, the scrubber and the center of the scene.
  await page.waitForFunction(()=>document.getElementById('overlay').classList.contains('idle'))
  await locked()
  assert.ok(await page.locator('#fps').isVisible())
  assert.ok(Number(await page.locator('#fps-value').textContent())>0)
  const s=await state()
  assert.ok(s.time>before.time&&s.playing&&s.audio)
  const x=view.width,y=view.height
  for(const [px,py] of [[.2*x,.5*y],[.85*x,y-(mobile?79:100)],[.7*x,36]]){
    if(mobile)await page.touchscreen.tap(px,py)
    else{
      await page.mouse.move(px,py,{steps:5})
      await page.mouse.click(px,py)
    }
    await locked()
  }
  for(const key of ['Space','k','l','ArrowRight',']','m','c','d','p'])await page.keyboard.press(key)
  await locked()
  assert.ok(await page.locator('#fps').isVisible())
  const playing=await state()
  assert.ok(playing.playing&&playing.audio&&playing.time>=s.time&&playing.time<s.time+5)
  assert.equal(playing.cc,before.cc)
  assert.equal(playing.showNavigation,before.showNavigation)
  await activate('#lock')
  assert.equal((await state()).locked,false)
  await page.keyboard.press('p')
  assert.ok(await page.locator('#fps').isHidden())
  assert.equal(await lock.getAttribute('aria-pressed'),'false')
  assert.ok(await page.locator('#scrub').isVisible())
  await activate('#play')
  const paused=await state()
  assert.equal(paused.playing,false)
  await activate('#lock')
  await locked()
  await page.mouse.move(23,36)
  await page.keyboard.press('k')
  assert.equal((await state()).time,paused.time)
  await page.keyboard.press('Escape')
  assert.ok(!(await state()).locked)
  if(!mobile){
    await lock.focus()
    await page.keyboard.press('Enter')
    await locked()
    assert.equal(await focus(),'lock')
    await page.keyboard.press('Enter')
    assert.equal((await state()).locked,false)
  }
  await page.evaluate(t=>astra.seek(t,true),duration-2)
  await page.waitForFunction(()=>!astra.state.waiting)
  await activate('#lock')
  await locked()
  await page.waitForFunction(()=>astra.state.active==='end')
  assert.equal((await state()).locked,false)
  await page.locator('#again').waitFor({state:'visible'})
  assert.ok(await lock.isHidden())
  await activate('#again')
  await page.waitForFunction(()=>astra.state.active==='flight'&&astra.state.time>0)
  await page.locator('#scrub').waitFor({state:'visible'})
  assert.ok(!(await state()).locked)
  await page.keyboard.press('k')
  console.log('Control lock passed for '+(mobile?'touch':'mouse')+', idle, keyboard, pause, end and replay.')
}
