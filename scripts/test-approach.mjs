import assert from 'node:assert/strict'
import {advanceWithSkips,redClassicStart,cygnusClassicStart,galacticClassicStart,archesClassicStart,casClassicStart,crabClassicStart,eagleClassicStart,wrClassicStart,longApproaches,offersSkip,skipCrossing,skipInvitation} from '../src/approach.ts'
import {casStops,remnant} from '../src/cassiopeia.ts'
import {casViews} from '../src/cassiopeiaView.ts'
import {AU,lightYear,stellarTransit} from '../src/centauri.ts'
import {chapterAt,chapters,duration,stamp} from '../src/mission.ts'
import {flightPlan,transitAt} from '../src/voyage.ts'

const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
export function testApproachTimes(){
  for(const seconds of [9.999,10,10.001,15,20]){
    assert.equal(offersSkip({start:123.5,end:123.5+seconds}),seconds>10)
  }
  const deployment=chapters.find(c=>c.id==='deployment').start
  for(const enabled of [false,true]){
    assert.equal(skipInvitation(14.999,enabled),undefined)
    assert.equal(skipInvitation(15,enabled).landing,deployment)
    assert.equal(skipInvitation(deployment-.001,enabled).end,deployment)
    assert.equal(skipInvitation(deployment,enabled),undefined)
  }
  const long=flightPlan.filter(l=>l.length>lightYear)
  assert.deepEqual(long.map(l=>l.to),['proxima','barnard','siriusA','arcturus','betelgeuse','cygnus','cassiopeia','crab','eagle','wr104','arches','galactic'])
  assert.deepEqual(longApproaches.map(a=>a.to),long.map(l=>l.to))
  const skipped=longApproaches.reduce((sum,leg)=>sum+leg.landing-leg.start,0)
  close(advanceWithSkips(0,duration-skipped),duration)
  assert.equal(stamp(Math.round(duration-skipped)),'106:59')
  const lightYears={cassiopeia:120,crab:100,wr104:2,galactic:30}
  for(const [i,leg] of long.entries()){
    const {start,landing}=longApproaches[i]
    close(advanceWithSkips(start-1,start-.01),start-.01)
    close(advanceWithSkips(start-1,start),landing)
    close(advanceWithSkips(start-1,start+.45),landing+.45)
    close(advanceWithSkips(landing,landing+1),landing+1)
    assert.equal(start,chapters[chapterAt(leg.start)].start)
    assert.equal(skipInvitation(start,false),longApproaches[i])
    assert.equal(skipInvitation(start,true),undefined)
    assert.equal(skipInvitation(landing,false),undefined)
    assert.equal(skipInvitation(start,false).end,leg.end)
    for(const t of [start,leg.start,(start+landing)/2,landing-.001])assert.equal(skipCrossing(t),landing)
    for(const t of [start-.001,landing,landing+.001,leg.end])assert.equal(skipCrossing(t),t)
    const unit=leg.to in lightYears?lightYear:AU,distance=lightYears[leg.to]??50
    close(stellarTransit(landing).toKm/unit,distance)
    assert.ok(stellarTransit(landing-.01).toKm>distance*unit&&stellarTransit(landing+.01).toKm<distance*unit)
    if(leg.to==='betelgeuse'){
      assert.equal(landing,redClassicStart)
      close(landing,1733.350432962)
      assert.equal(chapters[chapterAt(landing)].id,'toBetelgeuse')
    }
    if(leg.to==='cygnus'){
      assert.equal(landing,cygnusClassicStart)
      close(landing,2060.036515806)
    }
    if(leg.to==='galactic'){
      assert.equal(landing,galacticClassicStart)
      close(landing,5810.24691389)
      assert.equal(stamp(landing),'96:50')
      assert.equal(chapters[chapterAt(landing)].id,'toGalactic')
      assert.equal(leg.end-start,60)
    }
    if(leg.to==='arches'){
      assert.equal(landing,archesClassicStart)
      close(landing,5064)
      assert.equal(chapters[chapterAt(landing)].id,'toArches')
    }
    if(leg.to==='wr104'){
      assert.equal(landing,wrClassicStart)
      close(landing,4174)
      assert.equal(chapters[chapterAt(landing)].id,'toWR104')
      assert.equal(leg.end-start,86)
    }
    if(leg.to==='eagle'){
      assert.equal(landing,eagleClassicStart)
      close(landing,3606)
      assert.equal(chapters[chapterAt(landing)].id,'toEagle')
    }
    if(leg.to==='crab'){
      assert.equal(landing,crabClassicStart)
      assert.equal(chapters[chapterAt(landing)].id,'toCrab')
    }
    if(leg.to==='cassiopeia'){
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
    const one=skipInvitation(l.start,false)
    assert.equal(skipInvitation(l.start,true),one)
    if(l.end-l.start<=10){assert.equal(one,undefined);continue}
    assert.equal(one.to,l.to)
    assert.equal(one.end,l.end)
    const {landing}=one
    assert.ok(l.start<landing&&landing<l.end)
    assert.equal(skipInvitation(l.start-.001,false),undefined)
    assert.equal(skipInvitation(landing-.001,false),one)
    assert.equal(skipInvitation(landing,true),undefined)
    const range=t=>(l.stellar?stellarTransit(t):transitAt(t)).toKm
    const far=range(l.start),near=range(l.end)
    const km=range(landing)
    assert.ok(range(landing-.001)>km&&range(landing+.001)<km)
    if(far<AU)close((km-near)/(far-near),.1)
    else if(l.to==='heliosphere'||l.to==='neutron'||l.to==='rigil')close(km/AU,50)
    else assert.ok(km/AU>=1-1e-7&&km/AU<=3+1e-7,l.to)
  }
  // Large camera moves and individual chapters inside a survey are not
  // new departures. Sweep every gap between the real transfers.
  let previous=deployment
  for(const leg of flightPlan){
    const start=longApproaches.find(a=>a.to===leg.to)?.start??leg.start
    for(let t=previous;t<start;t+=.25)assert.equal(skipInvitation(t,false),undefined,'Unexpected invitation at '+t)
    previous=leg.end
  }
  for(let t=previous;t<duration;t+=.25)assert.equal(skipInvitation(t,false),undefined)
  console.log('One-off skips verified against the launch clock, strict 10 s boundary and all target ranges.')
  console.log('Eight 50 AU entries, Cas A at 120 ly, the Crab at 100 ly, WR 104 at 2 ly and the Galactic center approach at 30 ly verified. All shorter legs retained.')
}

// Observe the very first rendered frame. At cruise speed a single
// animation frame can move the probe well past the requested range.
export async function testApproachPlayer(page,click,mobile){
  const toggle='#skip-light-years'
  const state=()=>page.evaluate(()=>astra.state)
  const startTimes=()=>page.locator('.classic-time').allTextContents()
  const expectedStarts=[redClassicStart,cygnusClassicStart,casClassicStart,crabClassicStart,eagleClassicStart,wrClassicStart,archesClassicStart,galacticClassicStart].map(stamp)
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
    const range=landing===casClassicStart?['120','光年']:landing===crabClassicStart?['100','光年']:
      landing===wrClassicStart?['2.000','光年']:landing===galacticClassicStart?['30.000','光年']:['50.00','AU']
    assert.deepEqual(frame.text.slice(i+1,i+3),range)
  }

  assert.equal(await page.locator(toggle).getAttribute('aria-checked'),'false')
  const prompt=page.locator('#flight-prompt')
  const countdown=()=>page.locator('#flight-countdown').textContent()
  const question=()=>page.locator('#flight-question').textContent()
  const checkPrompt=async()=>{
    assert.ok(await prompt.isVisible())
    const issues=await prompt.evaluate(el=>{
      const box=id=>document.querySelector(id).getBoundingClientRect()
      const b=el.getBoundingClientRect(),lock=box('#lock'),gap=b.top-box('.mast').bottom
      const errors=[]
      if(Math.abs(b.right-lock.right)>1||gap<6||gap>18)errors.push('toolbar alignment')
      const style=getComputedStyle(el)
      if(style.backgroundColor!=='rgba(0, 0, 0, 0.18)'||style.opacity!=='1')errors.push('background')
      if(b.bottom>box('.seek').top||el.scrollWidth>el.clientWidth+1)errors.push('overflow')
      const label=box('#flight-question')
      const chart=box('#star-chart'),s=chart.width/450
      if(s&&b.top<chart.top+307*s&&b.bottom>chart.top+55*s&&
        b.left<chart.left+350*s&&b.right>chart.left+100*s)errors.push('chart')
      for(const btn of el.querySelectorAll('button')){
        const r=btn.getBoundingClientRect()
        if(label.right>r.left+.5&&label.bottom>r.top+.5&&label.top<r.bottom-.5)errors.push('question overlaps '+btn.id)
        if(r.right>b.right||!btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(btn.id)
      }
      return errors
    })
    assert.deepEqual(issues,[],JSON.stringify(page.viewportSize()))
  }
  const enterYes=()=>page.keyboard.press('Enter')
  const jumpOnce=async(landing,accept=()=>click('#flight-yes'))=>{
    const before=await state()
    assert.ok(await prompt.isVisible())
    await accept()
    await page.waitForFunction(()=>!astra.state.waiting)
    const after=await state()
    assert.equal(after.locked,before.locked)
    assert.equal(after.skipLong,before.skipLong)
    assert.equal(after.rate,before.rate)
    assert.equal(after.playing,before.playing)
    if(!before.playing){
      close(after.time,landing)
      assert.equal(after.audio,false)
      close(Number(await page.locator('#scrub').inputValue()),landing,.026)
      assert.equal(await page.locator('#time').textContent(),stamp(landing))
    }
    assert.ok(await prompt.isHidden())
  }
  // Cross the launch cue naturally without touching the player. No modal,
  // automatic pause, focus change, or clock tied to wall time.
  await click('#begin')
  await click('#lock')
  await seek(14.6,true)
  assert.ok(await prompt.isHidden())
  const focus=()=>page.evaluate(()=>document.activeElement.id)
  const before=await focus()
  await prompt.waitFor({state:'visible'})
  await page.waitForFunction(()=>astra.state.audio&&astra.state.time>15.25)
  assert.equal(await focus(),before)
  assert.ok((await state()).playing&&(await state()).locked)
  await checkPrompt()
  await seek(15)
  assert.equal(await countdown(),'1 分 1 秒')
  assert.match(await prompt.textContent(),/跳到释放探测器/)
  await click('#lock')
  await click('#speed')
  await click('[data-rate="2"]')
  assert.equal(await countdown(),'1 分 1 秒')
  await click('#lock')
  // Enter belongs to the prompt even if a control has focus. Holding
  // the key past the seek must not activate the unlock button.
  await page.focus('#lock')
  await jumpOnce(chapters.find(c=>c.id==='deployment').start,async()=>{
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
  })
  assert.equal(await page.locator('#name').textContent(),'释放探测器')
  assert.ok(await page.locator('#scrub').isHidden())
  const moon=flightPlan[0],sun=flightPlan[1]
  await seek(moon.start)
  await checkPrompt()
  assert.equal(await question(),'跳过飞往月球的航程？')
  assert.equal(await countdown(),'12 秒')
  await click('#flight-no')
  assert.ok((await state()).locked)
  assert.equal((await state()).time,moon.start)
  await click('#lock')
  await seek(moon.start+3)
  assert.ok(await prompt.isHidden())
  if(!mobile){
    const bar=await page.locator('#scrub').boundingBox()
    const point=t=>bar.x+bar.width*t/duration
    const y=bar.y+bar.height/2
    await page.mouse.move(point(sun.start+4),y)
    await page.mouse.down()
    assert.ok(await prompt.isHidden(),'No requests while dragging')
    await page.mouse.move(point(moon.start+4),y)
    await page.mouse.up()
    assert.ok(await prompt.isHidden(),'Scrubbing past the next leg must not undo a decline')
  }
  await seek(sun.start)
  assert.equal(await question(),'跳过飞往太阳的航程？')
  assert.equal(await countdown(),'25 秒')
  const unlocked=await prompt.boundingBox()
  await click('#lock')
  await checkPrompt()
  assert.deepEqual(await prompt.boundingBox(),unlocked)
  await click('#lock')
  await click('#language')
  assert.ok(await prompt.isHidden())
  await page.focus('[data-language="en"]')
  await page.keyboard.press('Enter')
  assert.equal((await state()).time,sun.start)
  assert.equal((await state()).language,'en')
  assert.ok(await page.locator('#language-panel').isHidden())
  assert.equal(await question(),'Skip the flight to the Sun?')
  assert.equal(await countdown(),'25 s')
  // The chart fades up after departure. Its arrival must not displace
  // the buttons or cover them with a transparent canvas.
  const initial=page.viewportSize()
  for(const size of [{width:320,height:568},{width:568,height:320},initial]){
    await page.setViewportSize(size)
    await seek(sun.start)
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const before=await prompt.boundingBox()
    await seek(sun.start+3)
    await page.waitForFunction(()=>astra.state.navDrawn)
    assert.deepEqual(await prompt.boundingBox(),before)
    await checkPrompt()
    // Exercise both upper dials and a long name on a narrow display.
    for(const [to,target] of [['venus','Venus'],['io','Io'],['neutron','the Cassiopeia A neutron star']]){
      await seek(flightPlan.find(l=>l.to===to).start+3)
      await page.waitForFunction(()=>astra.state.navDrawn)
      assert.equal(await question(),'Skip the flight to '+target+'?')
      await checkPrompt()
    }
  }
  await seek(flightPlan.find(l=>l.to==='voyager').start)
  assert.equal(await question(),'Skip the flight to interstellar space?')
  assert.doesNotMatch(await prompt.textContent(),/voyager/i)
  await seek(sun.start+3)
  await click('#lock')
  await checkPrompt()
  await jumpOnce(skipInvitation(sun.start,false).landing)
  await click('#lock')
  await click('#language')
  await click('[data-language="zh"]')
  await seek(flightPlan.find(l=>l.to==='voyager').start)
  assert.equal(await question(),'跳过飞往日球层外的航程？')
  assert.doesNotMatch(await prompt.textContent(),/旅行者|voyager/i)
  const first=longApproaches[0]
  await seek(first.start)
  assert.ok(await prompt.isHidden())
  await click('#crossing-no')
  assert.equal(await question(),'跳过飞往比邻星的航程？')
  assert.equal(await countdown(),'20 秒')
  await page.focus('#play')
  await jumpOnce(first.landing,enterYes)
  for(const [landing,expected] of [
    [redClassicStart,'跳过飞往参宿四的航程？'],
    [cygnusClassicStart,'跳过飞往天鹅座 X-1 的航程？'],
    [casClassicStart,'跳过飞往仙后座 A 的航程？'],
    [crabClassicStart,'跳过飞往蟹状星云脉冲星的航程？'],
    [eagleClassicStart,'跳过飞往鹰状星云的航程？'],
    [wrClassicStart,'跳过飞往 WR 104 风车星云的航程？'],
    [archesClassicStart,'跳过飞往拱门星团的航程？'],
    [galacticClassicStart,'跳过飞往银河系中心的航程？']
  ]){
    const leg=longApproaches.find(a=>a.landing===landing)
    await seek(leg.start)
    assert.equal(await question(),expected)
    if(landing===redClassicStart)assert.equal(await countdown(),'1 分 13 秒')
    if(landing===galacticClassicStart)assert.equal(await countdown(),'1 分')
    if(landing===wrClassicStart)assert.equal(await countdown(),'1 分 26 秒')
    if(landing===archesClassicStart)assert.equal(await countdown(),'2 分 42 秒')
    if(landing===eagleClassicStart)assert.equal(await countdown(),'2 分 24 秒')
    await jumpOnce(landing)
  }
  const barnard=longApproaches[1]
  await seek(barnard.start,true)
  await arm(barnard.landing)
  await click('#lock')
  await jumpOnce(barnard.landing,enterYes)
  await check(barnard.landing)
  await click('#lock')
  await page.keyboard.press('k')
  await click('#speed')
  await click('[data-rate="1"]')
  await click(toggle)
  await seek(moon.start+1)
  await jumpOnce(skipInvitation(moon.start,true).landing)
  await click(toggle)
  await home()
  console.log('Launch and flight prompts, toolbar alignment, lock, click, Enter, decline, rate, language and live audio passed.')
  await arm(0)
  await click('[data-classic="betelgeuse"]')
  await check(redClassicStart)
  await home()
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
  await arm(0)
  await click('[data-classic="wr104"]')
  await check(wrClassicStart)
  await home()
  await arm(0)
  await click('[data-classic="arches"]')
  await check(archesClassicStart)
  await home()
  await arm(0)
  await click('[data-classic="galactic"]')
  await check(galacticClassicStart)
  await home()
  // Reach the first crossing from the final seconds of the look back.
  await click('#begin')
  await click('#lock')
  await seek(first.start-.4,true)
  await page.locator('#crossing-prompt').waitFor({state:'visible'})
  const held=await state()
  assert.ok(!held.playing&&!held.audio&&!held.skipLong)
  close(held.time,first.start)
  await arm(first.landing)
  await enterYes()
  await check(first.landing)
  assert.ok((await state()).locked)
  await click('#lock')
  await home()
  assert.equal(await page.locator(toggle).getAttribute('aria-checked'),'true')
  assert.deepEqual(await startTimes(),expectedStarts)
  await arm(0)
  await click('.stop.toGalactic')
  await check(galacticClassicStart)
  await home()
  await arm(0)
  await click('.stop.toArches')
  await check(archesClassicStart)
  await home()
  await arm(0)
  await click('.stop.toWR104')
  await check(wrClassicStart)
  await home()
  await arm(0)
  await click('.stop.toEagle')
  await check(eagleClassicStart)
  await home()
  await arm(0)
  await click('.stop.toBetelgeuse')
  await check(redClassicStart)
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
    assert.ok(await prompt.isHidden())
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
  const target=(last.start+last.landing)/(2*duration)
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
  assert.deepEqual(await startTimes(),expectedStarts)
  console.log('Classic flights, automatic seeks, audio, pause, scrub and short flight passed.')
}
