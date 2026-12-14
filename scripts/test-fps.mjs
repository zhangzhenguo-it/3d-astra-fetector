import assert from 'node:assert/strict'
import {AdaptiveResolution,frameRateDisplay} from '../src/frameRate.ts'

// Long crossings can run into a brief GPU load spike. A 60 Hz display
// must be able to recover its full resolution before the close-ups.
for(const hz of [60,120]){
  const quality=new AdaptiveResolution()
  let now=0
  function sample(seconds,duration){
    const end=now+seconds*1000
    let count=0,changes=0
    while(now<end){
      const dt=duration(count++)
      now+=dt*1000
      if(quality.sample(now,dt,1.48*quality.scale))changes++
    }
    return changes
  }
  quality.resized(now)
  assert.equal(sample(12,()=>1/30),3)
  assert.ok(Math.abs(quality.scale-.85**3)<1e-6)
  assert.equal(sample(6,i=>i%4?1/60:1/30),0,'Jittering frames must not raise resolution')
  assert.ok(sample(17,()=>1/hz)>0)
  assert.equal(quality.scale,1)
  // Start a separate run with no frames left in the sample buffer.
  quality.resized(now)
  assert.equal(sample(4.1,()=>1/30),1)
  const stable=quality.scale
  assert.equal(sample(3,()=>1/hz),1)
  assert.ok(quality.scale>stable)
  assert.equal(sample(4.1,()=>1/30),1)
  assert.equal(quality.scale,stable)
  assert.equal(sample(5,()=>1/hz),0,'A failed increase must not oscillate')
  sample(10,()=>1/hz)
  assert.equal(quality.scale,1)
}

// Synthetic timestamps cover high-refresh displays independently of the
// refresh rate a headless browser makes available to the test runner.
const value={textContent:'—'}
const frame=frameRateDisplay(value)
for(const hz of [24,60,120,144,240]){
  frame()
  for(let i=0;i<hz/2;i++)frame(i*1000/hz)
  assert.equal(value.textContent,'—')
  frame(500)
  assert.equal(value.textContent,String(hz))
}
frame()
for(const t of [0,100,200,300,700])frame(t)
assert.equal(value.textContent,'6') // Four intervals, including a long frame.
frame()
frame(60000)
assert.equal(value.textContent,'—')
for(let i=1;i<=60;i++)frame(60000+i*1000/120)
assert.equal(value.textContent,'120')

export async function testFPS(page,click){
  const meter=page.locator('#fps'),toggle=page.locator('#show-fps')
  assert.ok(await meter.isHidden())
  await click('#settings')
  await click('#show-fps')
  assert.equal(await toggle.getAttribute('aria-pressed'),'true')
  assert.equal(await page.evaluate(()=>localStorage.getItem('astra.showFPS')),'true')
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>Number(document.getElementById('fps-value').textContent)>0)
  const box=await meter.boundingBox()
  const home=await page.locator('#home').boundingBox()
  const buttons=await page.locator('.header-buttons').boundingBox()
  assert.equal(await page.locator('#skip-light-years [data-copy]:visible').count(),1)
  assert.ok(buttons.x+buttons.width<=page.viewportSize().width)
  assert.ok(box.x>=0&&box.x<=12&&box.y>=0&&box.y<=10)
  assert.ok(box.x+box.width<home.x&&home.x+home.width<buttons.x)
  await page.keyboard.press('k')
  assert.equal(await meter.textContent(),'— FPS')
  await page.keyboard.press('p')
  assert.ok(await meter.isHidden())
  assert.equal(await toggle.getAttribute('aria-pressed'),'false')
  assert.equal(await page.evaluate(()=>localStorage.getItem('astra.showFPS')),'false')
  await page.keyboard.press('k')
}
