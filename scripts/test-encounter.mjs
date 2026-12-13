import assert from 'node:assert/strict'
import {chapterAt,duration} from '../src/mission.ts'
import {greetings,greetingEnd} from '../src/greetings.ts'
import {voyagerStart} from '../src/voyage.ts'

export async function testEncounter(page){
  // Revisit the same instant after the encounter. No stale chart, tooltip
  // or cached chapter thumbnail should give away the upcoming subject.
  const chapter=page.locator('.entry[data-to="'+chapterAt(voyagerStart)+'"]')
  for(const [t,revealed] of [[703,false],[voyagerStart+1,true],[712,false]]){
    await page.evaluate(t=>astra.frame(t),t)
    await page.keyboard.press('l')
    assert.equal(await chapter.locator('b').textContent(),revealed?'旅行者 1 号':'日球层外')
    assert.equal(await chapter.locator('small').textContent(),revealed?'Voyager 1':'Beyond the heliopause')
    await page.keyboard.press('l')
    const seek=page.locator('.seek'),b=await page.locator('#scrub').boundingBox()
    await seek.dispatchEvent('pointermove',{clientX:b.x+b.width*(voyagerStart+25)/duration,clientY:b.y+2})
    assert.ok((await page.locator('#hover-time').textContent()).startsWith(revealed?'旅行者 1 号':'日球层外'))
  }
  const labels=await page.evaluate(async ()=>{
    const canvas=document.querySelector('#navigation'),chart=document.querySelector('#star-chart')
    const ctx=canvas.getContext('2d'),log=[]
    const fill=ctx.fillText,clear=ctx.clearRect
    // A paused seek also redraws the old position. Inspect each complete
    // paint, regardless of how many times a frame is refreshed.
    ctx.clearRect=function(...args){log.push([]);return clear.apply(this,args)}
    ctx.fillText=function(text,...args){log.at(-1).push(text);return fill.call(this,text,...args)}
    try{
      for(const t of [699,703,709,712,715]){
        await astra.frame(t)
        if(canvas.hidden||!chart.hidden||!document.querySelector('#observation').hidden)throw Error('Boundary overlay at '+t)
      }
    }finally{delete ctx.fillText;delete ctx.clearRect}
    return log
  })
  assert.ok(labels.length>=5)
  for(const words of labels)assert.deepEqual(words,['日球层顶','距太阳约','120','AU'])
  await page.keyboard.press('d')
  assert.ok(await page.locator('#navigation').isHidden())
  await page.keyboard.press('d')
  assert.ok(await page.locator('#navigation').isVisible())
  assert.ok(await page.locator('#star-chart').isHidden())
  await page.evaluate(()=>astra.frame(680))
  assert.ok(await page.locator('#star-chart').isVisible())

  const lengths=await page.evaluate(async t=>{
    await astra.frame(t)
    const root=stage.journey.voyager.root
    const boom=root.children.find(c=>c.name.startsWith('MAG'))
    // Project the actual vertices on the three axes, in metres from their
    // mounting points. Include the 24.6 cm sensor at the tip of the mast.
    const reach=[0,0,0]
    for(const mesh of boom.children){
      const p=mesh.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        reach[0]=Math.max(reach[0],(-.798*(x+1.35)+.603*(y-.33))/Math.hypot(.798,.603))
        for(const s of [-1,1]){
          const d=(-.35*(x+.646)-.61441*(y+.185)+(s*z-.584)*Math.SQRT1_2)/Math.hypot(.35,.61441,Math.SQRT1_2)
          const j=s<0?1:2
          reach[j]=Math.max(reach[j],d)
        }
      }
    }
    return reach
  },voyagerStart+4)
  for(const [i,expected] of [8.046,6,6].entries())assert.ok(Math.abs(lengths[i]-expected)<.002,'Extension length '+lengths[i])
  await page.evaluate(async ({cues,start,end})=>{
    const go=async (t,name)=>{
      await astra.frame(start+t)
      const panel=document.querySelector('#observation'),label=panel.querySelector('.record-language')
      if(panel.hidden||label?.textContent!==name)throw Error('Greeting label at '+t)
      if(label.getBoundingClientRect().right>innerWidth||panel.scrollWidth>panel.clientWidth+1)throw Error('Label overflow at '+t)
    }
    await go(cues[0][0]-.05,'')
    for(const [at,name] of cues)await go(at,name)
    await go(end+.1,'')
    await go(30,'英语')
    await go(25,'普通话')
  },{cues:greetings,start:voyagerStart,end:greetingEnd})
  // Drop animation frames in the middle of the Mandarin greeting. The real
  // media element must keep playing without repeating the previous words.
  const rate=await page.evaluate(()=>astra.state.rate)
  await page.evaluate(()=>{
    document.querySelector('[data-rate="1"]').click()
    astra.play(true)
  })
  await page.waitForFunction(t=>{
    const s=astra.state
    return s.audio&&s.audioTime>t+.2&&Math.abs(s.time-s.audioTime)<.1
  },voyagerStart+25)
  const [during,after]=await page.evaluate(async rate=>{
    const raf=window.requestAnimationFrame,held=[]
    window.requestAnimationFrame=callback=>held.push(callback)
    try{
      await new Promise(resolve=>setTimeout(resolve,850))
    }finally{
      window.requestAnimationFrame=raf
      for(const callback of held)requestAnimationFrame(callback)
    }
    const gap=astra.state
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const resumed=astra.state
    astra.play(false)
    document.querySelector('[data-rate="'+rate+'"]').click()
    return [gap,resumed]
  },rate)
  assert.ok(during.audioTime-during.time>.5,'Audio did not advance during the frame gap')
  assert.ok(after.audioTime>=during.audioTime,'Playback rewound the greeting after a dropped frame')
  assert.ok(Math.abs(after.time-after.audioTime)<.12,'Camera did not catch up to the greeting')
  console.log('Boundary readout, timed reveal, language cues, audio continuity and extension dimensions passed.')
}
