// Exercise the single file offline or an isolated Pages build on loopback.
import {chromium,webkit,firefox} from 'playwright'
import {testApproachPlayer} from './test-approach.mjs'
import {longApproaches,skipInvitation} from '../src/approach.ts'
import {testBarnard} from './test-barnard.mjs'
import {testSirius,testSiriusLayout} from './test-sirius.mjs'
import {testCentauri} from './test-centauri.mjs'
import {testJupiter} from './test-jupiter.mjs'
import {testEncounter} from './test-encounter.mjs'
import {testOrientation} from './test-orientation.mjs'
import {testRouteScroll} from './test-route-scroll.mjs'
import {testRed,testRedLayout} from './test-betelgeuse.mjs'
import {testGiant,testGiantLayout} from './test-arcturus.mjs'
import {testCygnus,testCygnusLayout} from './test-cygnus.mjs'
import {testGalactic,testGalacticLayout} from './test-galactic.mjs'
import {centralObject} from '../src/galacticStory.ts'
import {testArches,testArchesLayout} from './test-arches.mjs'
import {testWR,testWRLayout} from './test-wr104.mjs'
import {testEagle,testEagleLayout} from './test-eagle.mjs'
import {testCrab,testCrabLayout} from './test-crab.mjs'
import {testCassiopeia,testCassiopeiaLayout} from './test-cassiopeia.mjs'
import {testFPS} from './test-fps.mjs'
import {testBackground} from './test-background.mjs'
import {testLookback} from './test-lookback.mjs'
import {mkdtemp,rm,copyFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chapters,chapterAt,duration,shotHeading,titleTracks} from '../src/mission.ts'
import {greetings} from '../src/greetings.ts'
import {AU,stellarTransit,stellarWindows,stops} from '../src/centauri.ts'
import {legs,flightPlan,screenTime,beltTime,orbitStart,parentBody,names,voyagerStart,lookbackStart} from '../src/voyage.ts'
import {observationWindows,encounterWindows,readings,earthMasses} from '../src/observations.ts'

const engine=process.env.BROWSER||'chrome'
const mobile=process.env.MOBILE==='1'
const wk=engine==='webkit'
const flight=process.argv.includes('--flight')
const skipLongEnabled=flight&&process.env.SKIP_LONG==='1'
const rate=Number(process.env.RATE||1)
const englishFlight=flight&&process.env.LANGUAGE==='en'
const browser=wk?await webkit.launch():engine==='firefox'?await firefox.launch():
  await chromium.launch({channel:'chrome',args:['--enable-gpu']}).catch(()=>chromium.launch({args:['--enable-gpu']}))
const dir=await mkdtemp(resolve(tmpdir(),'astra-offline-'))
const errors=[]
const target=resolve(dir,'Astra 单文件测试.html')
let site
try{
  if(process.argv.includes('--pages')){
    const {servePagesDirectory}=await import('./test-cloudflare.mjs')
    site=await servePagesDirectory()
  }else if(process.argv.includes('--cloudflare')){
    const {servePagesArchive}=await import('./test-cloudflare.mjs')
    site=await servePagesArchive(dir)
  }else await copyFile('Astra.html',target)
  const file=site?.url??pathToFileURL(target).href
  // Playwright WebKit's offline simulator blocks even file:// navigations.
  // Block HTTP from the first request and switch it offline just after load.
  const context=await browser.newContext({
    locale:englishFlight?'en-US':'zh-CN',offline:!site&&!wk,viewport:mobile?{width:390,height:844}:flight?{width:1920,height:1080}:{width:1366,height:768},
    hasTouch:mobile,isMobile:mobile&&engine!=='firefox',reducedMotion:flight?'no-preference':'reduce'
  })
  await context.route(/^https?:/,r=>site&&r.request().url().startsWith(file)?r.continue():r.abort())
  const p=await context.newPage()
  // Observe real Web Audio starts without replacing the audio graph.
  await p.addInitScript(()=>{
    window.signals=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const panel=document.querySelector('#observation')
      const samples=this.buffer.getChannelData(0)
      const peak=samples.reduce((v,x)=>Math.max(v,Math.abs(x)),0)
      window.signals.push({id:panel.hidden?null:panel.dataset.body,time:astra.state.time,
        state:this.context.state,peak,seconds:this.buffer.duration})
      return start.apply(this,args)
    }
  })
  p.setDefaultTimeout(12500)
  p.on('pageerror',e=>errors.push(e.message.slice(0,240)))
  if(site)p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  p.on('request',r=>{
    const url=r.url()
    if(!url.startsWith(file)&&!url.startsWith('data:')&&!url.startsWith('blob:'))
      errors.push('Resource outside release '+url.slice(0,160))
  })
  const click=async selector=>{
    if(mobile){
      // Chromium synthesises the click after the touch sequence ends.
      await p.evaluate(selector=>{
        window.clickObserved=false
        document.querySelector(selector).addEventListener('click',()=>window.clickObserved=true,{once:true})
      },selector)
      await p.tap(selector)
      await p.waitForFunction(()=>window.clickObserved)
    }else await p.click(selector)
  }
  const key=s=>p.keyboard.press(s)
  const read=()=>p.evaluate(()=>window.astra.state)
  await p.goto(file+'?qa',{timeout:45000})
  if(wk&&!site)await context.setOffline(true)
  await p.waitForFunction(()=>window.loaded||!document.getElementById('error').hidden,null,{timeout:45000})
  assert.deepEqual(errors,[])
  assert.equal((await read()).active,'title')
  assert.equal((await read()).skipLong,false)
  if(skipLongEnabled)await click('#skip-light-years')
  assert.equal((await read()).skipLong,skipLongEnabled)
  assert.equal(await p.locator('.entry').count(),chapters.length)
  assert.equal(await p.locator('.stop.voyager').count(),1)
  assert.match(await p.locator('.stop.voyager').getAttribute('title'),englishFlight?/^Beyond the heliopause · 11:56$/:/^日球层外 · 11:56$/)
  assert.match(await p.locator('.crossing').nth(legs.length-1).textContent(),englishFlight?/Heliopause\s+About 120 AU from the Sun/:/日球层顶\s+距太阳约 120 AU/)
  for(const id of ['.intro','#chapter-list','#leg-list']){
    assert.doesNotMatch(await p.locator(id).textContent(),/旅行者|voyager/i)
  }
  assert.equal(await p.locator('.crossing').count(),flightPlan.length)
  if(site)await p.waitForFunction(()=>[...document.images].every(im=>im.complete))
  assert.ok(await p.evaluate(()=>[...document.images].every(im=>im.complete&&im.naturalWidth>0)))
  if(site)assert.deepEqual(site.requests[0],{start:0,size:128*1024},'Start downloading the score on the title screen')
  if(site&&!flight){
    await click('#routes')
    await click('.entry[data-to="'+chapterAt(voyagerStart)+'"]')
    await p.waitForFunction(t=>astra.state.audio&&astra.state.audioTime>t&&Math.abs(astra.state.time-astra.state.audioTime)<.3,voyagerStart)
    assert.ok(site.requests.some(b=>b.start>13e6&&b.start<15e6),'Missing audio for the encounter')
    await p.evaluate(t=>astra.seek(t,true),voyagerStart+23.8)
    await p.waitForFunction(t=>astra.state.audioTime>t&&Math.abs(astra.state.time-astra.state.audioTime)<.3&&
      document.querySelector('.record-language')?.textContent==='普通话',voyagerStart+24)
    await key('k')
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await p.evaluate(()=>{window.signals=[]})
    console.log('Pages audio and Mandarin label synchronized after chapter selection.')
  }
  if(flight){
    assert.ok([.5,1,1.5,2,4,8].includes(rate),'Unsupported playback rate')
    await p.evaluate(wrStart=>{
      const a=window.audit={names:[],titles:[],captions:[],observations:[],complete:[],focus:[],languages:[],frames:0,elapsed:0,longestFrame:0,renderErrors:[],landings:[],prompts:0,invitations:[]}
      a.wrFrames={}
      let lastWR
      let first,last,lastTime,invited=false
      const titles=document.querySelector('.titles'),heading=document.getElementById('name')
      let visible='',x,y
      const panel=document.getElementById('observation')
      function scan(now){
        if(document.getElementById('crossing-prompt').open){
          a.prompts++
          document.getElementById('crossing-no').click()
        }
        const s=window.astra.state
        if(s.active==='flight'&&s.playing){
          const shown=!document.getElementById('flight-prompt').hidden
          if(shown&&!invited)a.invitations.push(s.time)
          invited=shown
          first??=now
          // A normal frame advances at most 0.25 s × 8. Each automatic
          // seek is much longer, even on the shortest stellar crossing.
          if(s.time-lastTime>3)a.landings.push(s.time)
          // Report each shot separately. A stalled picture can still have
          // regular animation callbacks while the playhead is stationary.
          if(s.time>=wrStart&&s.time!==lastTime&&!s.waiting){
            const stat=a.wrFrames[titles.dataset.chapter]??={n:0,ms:0,peak:0}
            if(lastWR!==undefined){
              const dt=now-lastWR
              stat.n++
              stat.ms+=dt
              stat.peak=Math.max(stat.peak,dt)
            }
            lastWR=now
          }
          lastTime=s.time
          if(last)a.longestFrame=Math.max(a.longestFrame,now-last)
          last=now
          a.elapsed=now-first
          a.frames++
          if(!panel.hidden){
            const id=panel.dataset.body
            if(s.navDrawn)a.renderErrors.push('Chart overlap: '+id)
            if(id!==a.observations.at(-1))a.observations.push(id)
            if(id==='voyager'&&panel.dataset.focus!==a.focus.at(-1))a.focus.push(panel.dataset.focus)
            if(panel.dataset.focus==='record'){
              const language=panel.querySelector('.record-language')?.textContent
              if(language&&language!==a.languages.at(-1))a.languages.push(language)
            }
            if(id!==a.complete.at(-1)&&panel.querySelector('.reading-line:last-child')?.style.opacity==='1'&&
               panel.querySelector('.reading-periods')?.style.opacity==='1')a.complete.push(id)
          }
          // Reading textContent alone misses hidden, flashing or moving titles.
          const name=heading.textContent
          if(Number(getComputedStyle(titles).opacity)>.01){
            const box=heading.getBoundingClientRect()
            if(visible!==name){
              visible=name
              a.titles.push(name)
              x=box.x;y=box.y
            }
            if(Math.abs(box.x-x)>.5||Math.abs(box.y-y)>.5||s.navDrawn&&titles.dataset.chapter!=='belt'){
              if(a.renderErrors.at(-1)!==name)a.renderErrors.push(name)
            }
            const line=document.getElementById('caption')
            if(Number(getComputedStyle(line.parentElement).opacity)>.5&&line.textContent!==a.captions.at(-1))
              a.captions.push(line.textContent)
          }else visible=''
          if(name!==a.names.at(-1)){
            a.names.push(name)
            const gl=window.stage.cinema.renderer.getContext()
            if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)a.renderErrors.push(name)
          }
        }
        if(s.active!=='end')requestAnimationFrame(scan)
      }
      requestAnimationFrame(scan)
    },stops.toWR104)
    await click('#begin')
    await p.waitForFunction(()=>astra.state.time>.25&&astra.state.audio)
    if(rate!==1){
      await click('#speed')
      await click('[data-rate="'+rate+'"]')
    }
    await p.waitForFunction(()=>astra.state.active==='end'||!document.getElementById('error').hidden,
      null,{timeout:(duration/rate+90)*1000})
    const a=await p.evaluate(()=>window.audit)
    assert.equal((await read()).active,'end')
    assert.deepEqual(a.renderErrors,[])
    assert.deepEqual(errors,[])
    const shots=chapters.flatMap(ch=>ch.id==='sStars'?[ch,centralObject]:[ch])
    const nameOf=ch=>englishFlight?ch.english:ch.title
    assert.deepEqual(a.names,shots.map(nameOf))
    const crossings=skipLongEnabled?longApproaches:[]
    assert.equal(a.prompts,skipLongEnabled?0:1)
    assert.deepEqual(a.landings,crossings.map(l=>l.landing))
    const prompted=flightPlan.filter(l=>{
      const crossing=longApproaches.find(a=>a.to===l.to)
      return !(skipLongEnabled&&crossing)&&l.end-(crossing?.start??l.start)>10
    })
    assert.deepEqual(a.invitations.map(t=>skipInvitation(t,skipLongEnabled)?.to),['deployment',...prompted.map(l=>l.to)])
    const retained=(start,end)=>!crossings.some(l=>start>=l.start&&end<=l.landing)
    assert.deepEqual(a.titles,shots.filter(ch=>{
      const track=titleTracks[chapterAt(ch.start)]
      return retained(ch.start,track.end)
    }).map(nameOf),
      'A title was skipped or appeared twice')
    assert.deepEqual(a.captions,titleTracks.flatMap(t=>t.cues.filter(([a,b])=>retained(a,b)).map(c=>c[englishFlight?3:2])))
    const announcements=[...observationWindows,encounterWindows[0],...stellarWindows]
    assert.deepEqual(a.observations,announcements.map(w=>w.id))
    assert.deepEqual(a.focus,encounterWindows.map(w=>w.focus))
    assert.deepEqual(a.languages,greetings.map(c=>c[englishFlight?4:1]))
    assert.deepEqual(a.complete,a.observations)
    const signals=await p.evaluate(()=>window.signals)
    assert.deepEqual(signals.map(s=>s.id),a.observations)
    const invalidSignals=signals.flatMap(({id,time,state,peak,seconds},i)=>{
      const age=time-announcements[i].start
      return age>=.25&&age<1&&state==='running'&&peak>.015&&peak<.12&&Math.abs(seconds-.3)<.001
        ?[]:[{id,time,age,state,peak,seconds}]
    })
    assert.deepEqual(invalidSignals,[],'Observation tones at '+rate+'× (longest frame '+Math.round(a.longestFrame)+' ms)')
    assert.deepEqual(Object.keys(a.wrFrames),shots.filter(c=>c.start>=stops.toWR104).map(c=>c.id))
    console.log('WR 104, Arches and Galactic center by chapter (fps / longest interval in ms)',Object.entries(a.wrFrames)
      .map(([id,s])=>id+' '+(1000*s.n/s.ms).toFixed(1)+'/'+s.peak.toFixed(1)).join(', '))
    console.log(engine,englishFlight?'English':'Chinese',rate+'×',a.landings.length,'automatic seeks,',a.invitations.length,'nonblocking prompts,',a.titles.length,'stable titles,',a.captions.length,'captions,',signals.length,'observation cues,',a.languages.length,'languages,',(1000*a.frames/a.elapsed).toFixed(1),
      'fps, longest frame',Math.round(a.longestFrame),'ms. No external requests or errors.')
  }else{
    await click('#begin')
    await p.waitForFunction(()=>astra.state.time>.25&&astra.state.audio&&astra.state.audioTime>.1)
    if(wk&&!site){
      const joins=await p.evaluate(()=>{
        const list=[]
        for(let cue=window.__astraScoreCue;cue;cue=cue.next)list.push(cue.start+1)
        return list
      })
      assert.ok(joins.length>=2,'Offline score needs several seek windows')
      for(const join of joins){
        await p.evaluate(t=>astra.seek(t,true),join-1.5)
        await p.waitForFunction(t=>astra.state.audioTime>t+.7&&astra.state.audio&&
          Math.abs(astra.state.time-astra.state.audioTime)<.3,join)
      }
      await p.evaluate(()=>astra.seek(0,true))
      await p.waitForFunction(()=>astra.state.time>.25&&astra.state.audioTime>.1&&astra.state.audioTime<5)
    }
    await testBackground(p,click)
    await testFPS(p,click)
    const subtitles=p.locator('#subtitles')
    const captionIcon=async enabled=>{
      assert.equal(await subtitles.getAttribute('aria-pressed'),String(enabled))
      assert.equal(await p.locator('#show-captions').getAttribute('aria-pressed'),String(enabled))
      return subtitles.evaluate(button=>{
        const svg=button.querySelector('svg')
        return {color:getComputedStyle(svg).stroke,shape:svg.innerHTML}
      })
    }
    // Keep the pointer over the control across the click. Toolbar hover
    // styling used to make both states appear amber until the pointer left.
    if(!mobile)await subtitles.hover()
    const captionsOn=await captionIcon(true)
    await click('#subtitles')
    const captionsOff=await captionIcon(false)
    assert.notEqual(captionsOn.color,captionsOff.color)
    assert.notEqual(captionsOn.shape,captionsOff.shape)
    await key('Space')
    assert.equal((await read()).cc,false)
    assert.equal((await read()).playing,false)
    const paused=(await read()).time
    await key('ArrowRight')
    assert.ok(Math.abs((await read()).time-paused-5)<.11)
    await key('c')
    assert.equal((await read()).cc,true)
    assert.deepEqual(await captionIcon(true),captionsOn)
    await click('#sound')
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
    await key('m')
    assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true')
    await click('#speed')
    await click('[data-rate="2"]')
    assert.equal((await read()).rate,2)
    await click('#settings')
    await click('#show-captions')
    assert.deepEqual(await captionIcon(false),captionsOff)
    await click('#show-captions')
    assert.deepEqual(await captionIcon(true),captionsOn)
    assert.equal(await p.locator('#settings-panel [data-quality]').count(),0)
    assert.equal(await p.locator('#quality-value').textContent(),'自动')
    await click('#quality')
    assert.ok(await p.locator('#settings-panel').isHidden())
    assert.equal(await p.locator('#quality').getAttribute('aria-expanded'),'true')
    const [speed,quality,captions]=await Promise.all(['#speed','#quality','#subtitles'].map(id=>p.locator('.controls '+id).boundingBox()))
    assert.ok(speed.x+speed.width<=quality.x&&quality.x+quality.width<=captions.x,'Place quality between speed and captions')
    await click('[data-quality="2"]')
    assert.equal(await p.evaluate(()=>stage.cinema.quality),2)
    assert.equal(await p.locator('#quality-value').textContent(),'极致')
    assert.equal(await p.locator('#quality').getAttribute('aria-expanded'),'false')
    assert.ok(await p.locator('#quality-panel').isHidden())
    assert.equal((await read()).rate,2)
    assert.equal((await read()).playing,false)
    assert.deepEqual(await captionIcon(true),captionsOn)
    await click('#settings')
    await click('#about')
    await click('#dismiss-info')
    await click('#playlist')
    await click('.entry[data-to="15"]')
    await p.waitForFunction(()=>document.querySelector('#name').textContent==='土星'&&astra.state.playing&&!astra.state.waiting)
    await click('#play')
    const box=await p.locator('#scrub').boundingBox()
    const fraction=screenTime(168)/duration
    // WebKit touch events and Firefox mouse events can quantize clientX
    // to whole CSS pixels. Give all engines the same reachable target.
    const x=Math.round(box.x+box.width*fraction),y=Math.round(box.y+box.height/2)
    if(mobile)await p.touchscreen.tap(x,y)
    else{
      await p.mouse.move(box.x+box.width*.8,y)
      await p.mouse.down()
      await p.mouse.move(x,y,{steps:12})
      await p.mouse.up()
    }
    await p.waitForFunction(()=>!astra.state.waiting)
    const tappedTime=(await read()).time
    // Compare with the coordinate actually sent. On a long flight a single
    // CSS pixel can span several seconds on a portrait phone.
    const targetTime=(x-box.x)/box.width*duration
    assert.ok(Math.abs(tappedTime-targetTime)<.051,'Scrubber missed its target '+JSON.stringify({tappedTime,targetTime,x,y,box}))
    assert.equal((await read()).playing,false)
    await key(']')
    assert.equal((await read()).time,chapters[9].start)
    await key('[')
    assert.equal((await read()).time,chapters[8].start)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.centauri')
    await p.locator('#crossing-prompt').waitFor({state:'visible'})
    assert.ok(!(await read()).playing&&!(await read()).audio)
    await click('#crossing-no')
    await p.waitForFunction(()=>astra.state.playing&&!astra.state.waiting&&document.querySelector('#name').textContent==='飞向南门二')
    await click('#playlist')
    await click('#by-leg')
    await click('[data-leg="24"]')
    await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.time>t+1&&astra.state.audioTime>t,flightPlan[24].start)
    assert.ok((await read()).time<stops.toliman)
    await click('#playlist')
    assert.equal(await p.locator('[data-leg="24"]').getAttribute('aria-current'),'true')
    await click('#by-chapter')
    await click('.entry[data-to="'+chapterAt(stops.triad)+'"]')
    await p.waitForFunction(t=>document.querySelector('#observation').dataset.body==='triad'&&astra.state.time>t,stops.triad)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.toBarnard')
    await p.waitForFunction(()=>astra.state.playing&&!astra.state.waiting&&document.querySelector('#name').textContent==='飞向巴纳德星')
    await click('#playlist')
    await click('#by-leg')
    await click('[data-leg="25"]')
    await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.audioTime>t,stops.transfer)
    await click('#playlist')
    await click('#by-chapter')
    await click('.entry[data-to="'+chapterAt(stops.barnardE)+'"]')
    await p.waitForFunction(t=>document.querySelector('#observation').dataset.body==='barnardE'&&astra.state.audioTime>t,stops.barnardE)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.toSirius')
    await p.waitForFunction(()=>astra.state.playing&&!astra.state.waiting&&document.querySelector('#name').textContent==='飞向天狼星')
    await click('#playlist')
    await click('#by-leg')
    await click('[data-leg="30"]')
    await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.audioTime>t,stops.siriusFlight)
    await click('#playlist')
    await click('[data-leg="31"]')
    await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.audioTime>t,stops.toDwarf)
    await click('#playlist')
    await click('#by-chapter')
    await click('.entry[data-to="'+chapterAt(stops.siriusB)+'"]')
    await p.waitForFunction(t=>document.querySelector('#observation').dataset.body==='siriusB'&&astra.state.audioTime>t,stops.siriusB)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    // At this flight speed even one frame of drift changes the AU readout.
    await p.evaluate(()=>{
      const ctx=document.querySelector('#navigation').getContext('2d'),fill=ctx.fillText
      ctx.fillText=function(text,...args){
        if(text==='距目标')window.classicStart={time:astra.state.time,range:[]}
        else if(window.classicStart){
          window.classicStart.range.push(text)
          if(window.classicStart.range.length===2)delete this.fillText
        }
        return fill.call(this,text,...args)
      }
    })
    await click('[data-classic="cygnus"]')
    await p.waitForFunction(()=>window.classicStart&&astra.state.playing&&astra.state.audio&&!astra.state.waiting&&
      astra.state.audioTime>window.classicStart.time+.5&&Math.abs(astra.state.time-astra.state.audioTime)<.3)
    const first=await p.evaluate(()=>window.classicStart)
    assert.deepEqual(first.range,['50.00','AU'])
    assert.ok(Math.abs(stellarTransit(first.time).toKm/AU-50)<1e-8)
    assert.ok((await read()).time<stops.cygnus)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.toCygnus')
    await p.waitForFunction(t=>astra.state.playing&&!astra.state.waiting&&astra.state.audioTime>t&&
      document.querySelector('#name').textContent==='飞向天鹅座 X-1',stops.toCygnus)
    assert.ok((await read()).time<stops.cygnusFlight,'Skipped the departure from Betelgeuse')
    await click('#playlist')
    await click('#by-leg')
    for(const [i,time] of [[33,stops.betelgeuseFlight],[34,stops.cygnusFlight],[35,stops.x1Flight]]){
      await click('[data-leg="'+i+'"]')
      await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.time>t&&astra.state.audioTime>t,time)
      await click('#playlist')
      assert.equal(await p.locator('[data-leg="'+i+'"]').getAttribute('aria-current'),'true')
    }
    await click('#by-chapter')
    await click('.entry[data-to="'+chapterAt(stops.x1)+'"]')
    await p.waitForFunction(t=>document.querySelector('#observation').dataset.body==='x1'&&
      astra.state.audioTime>t&&Math.abs(astra.state.audioTime-astra.state.time)<.3,stops.x1)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.toCassiopeia')
    await p.waitForFunction(t=>astra.state.playing&&!astra.state.waiting&&astra.state.audioTime>t&&
      document.querySelector('#name').textContent==='飞向仙后座 A',stops.toCassiopeia)
    assert.ok((await read()).time<stops.casFlight,'Skipped the departure from Cygnus X-1')
    await click('#playlist')
    await click('#by-leg')
    for(const [i,time] of [[36,stops.casFlight],[37,stops.neutronFlight]]){
      await click('[data-leg="'+i+'"]')
      await p.waitForFunction(t=>astra.state.navDrawn&&astra.state.time>t&&astra.state.audioTime>t,time)
      await click('#playlist')
      assert.equal(await p.locator('[data-leg="'+i+'"]').getAttribute('aria-current'),'true')
    }
    await click('#by-chapter')
    await click('.entry[data-to="'+chapterAt(stops.neutron)+'"]')
    await p.waitForFunction(t=>document.querySelector('#observation').dataset.body==='neutron'&&
      astra.state.audioTime>t&&Math.abs(astra.state.audioTime-astra.state.time)<.3,stops.neutron)
    await click('#home')
    await p.waitForFunction(()=>astra.state.active==='title')
    await testApproachPlayer(p,click,mobile)
    if(mobile&&browser.browserType()===chromium)await testRouteScroll(p,click)
    if(mobile)await testOrientation(p,click)
    else assert.ok(await p.locator('#landscape').isHidden())
    await click('.stop.sun')
    await p.waitForFunction(()=>astra.state.active==='flight'&&document.querySelector('#name').textContent==='太阳'&&!astra.state.waiting)
    await key('k')
    assert.equal((await read()).playing,false)
    await click('#playlist')
    await click('#by-leg')
    assert.equal(await p.locator('#chapter-list').isHidden(),true)
    assert.match(await p.locator('[data-leg="1"]').textContent(),/1\.47 亿公里.*光行时 8 分 10 秒/)
    await click('[data-leg="1"]')
    await p.waitForFunction(t=>astra.state.time>t+.65&&astra.state.navDrawn,legs[1].start)
    await key('k')
    assert.ok((await read()).time<legs[1].end)
    assert.ok(await p.locator('#star-chart').isVisible())
    await key('d')
    assert.equal((await read()).showNavigation,false)
    assert.ok(await p.locator('#navigation').isHidden())
    await click('#settings')
    await click('#show-navigation')
    await key('Escape')
    assert.ok((await read()).navDrawn)
    await click('#playlist')
    assert.equal(await p.locator('[data-leg="1"]').getAttribute('aria-current'),'true')
    await click('#by-chapter')
    await click('#dismiss')
    const space=await p.evaluate(()=>{
      // Test actual alpha between the readout rows as well as the CSS panel.
      const data=document.getElementById('navigation')
      const {width:w,height:h}=data
      const alpha=data.getContext('2d').getImageData(0,0,w,h).data
      let ink=0
      for(let i=3;i<alpha.length;i+=4)if(alpha[i])ink++
      const transparent=(x,y)=>alpha[(Math.round(y*h/414)*w+Math.round(x*w/655))*4+3]===0
      if(!ink||!transparent(200,106)||!transparent(129,204)||!transparent(265,301)||
        !transparent(451,171))throw Error('Missing ink or painted background on flight data')
      const values=data.getBoundingClientRect()
      const chart=document.getElementById('star-chart').getBoundingClientRect()
      const bar=document.querySelector('.seek').getBoundingClientRect()
      return [bar.top+bar.height/2-(values.top+values.height*278/414),
        chart.top+chart.height*56/350-document.querySelector('.mast').getBoundingClientRect().bottom]
    })
    assert.ok(space[0]>10,'Flight data overlaps controls')
    if(mobile)assert.ok(space[1]>=0,'Flight chart overlaps header')
    const times=chapters.map((c,i)=>(c.start+(chapters[i+1]?.start??duration))*.5)
    times.push(...[0,4.4,5.72,10.4,18.64,24.3,26.46,30.9,38.2,44.6,48.999,49,67.3,88.9,115,170.6,243,305.9,344.6,468.7,486.7,520].map(screenTime))
    times.push(...flightPlan.flatMap(l=>[.15,.5,.85].map(u=>l.start+u*(l.end-l.start))))
    times.push(...[-11,-5,-2,0,2,6.3,9,12,15,17.5,20,23.4,24.3,25.4,29,31,33.2,34.6,37,40,43,45.5,46.8,47].map(age=>voyagerStart+age))
    times.push(...[12,16,20,22.6,25,29,32.99,33,37,40,44,51,54,65,73,orbitStart+.01],
      ...[-22,-16,-10,-4,-1.4,0,.2,1.4,3,6,10].map(offset=>beltTime+offset))
    const order=times.sort((a,b)=>a-b)
    await p.evaluate(()=>{window.signals=[]})
    const observed=await p.evaluate(async ({times,boundary,interstellar})=>{
      const results=[]
      for(const t of times){
        await astra.frame(t)
        const gl=stage.cinema.renderer.getContext()
        if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL error at '+t)
        if(!stage.journey.ready(t)||!Number.isFinite(stage.craft.root.position.z))throw Error('Scene missing at '+t)
        if(astra.state.navDrawn===document.getElementById('navigation').hidden||
           (astra.state.navDrawn&&(t<boundary||t>=interstellar))===document.getElementById('star-chart').hidden)throw Error('Navigation out of sync at '+t)
        for(const selector of ['.titles','#caption','#name','#segment','#navigation']){
          const el=document.querySelector(selector),style=getComputedStyle(el)
          if(style.backgroundColor!=='rgba(0, 0, 0, 0)'||style.backgroundImage!=='none'||style.boxShadow!=='none'||
             selector==='.titles'&&getComputedStyle(el,'::before').content!=='none')
            throw Error('Backdrop on '+selector+' at '+t)
        }
        results.push(document.getElementById('name').textContent)
      }
      return results
    },{times:order,boundary:legs.at(-1).start,interstellar:stops.crossing})
    assert.deepEqual(observed,order.map(t=>shotHeading(chapters[chapterAt(t)],t).title))
    await testLookback(p)
    await testJupiter(p)
    await testCentauri(p)
    await testBarnard(p)
    await testSirius(p)
    await testSiriusLayout(p)
    await testGiant(p)
    await testGiantLayout(p)
    await testRed(p)
    await testRedLayout(p)
    await testCygnus(p)
    await testCygnusLayout(p)
    await testCassiopeia(p)
    await testCassiopeiaLayout(p)
    await testCrab(p)
    await testCrabLayout(p)
    await testEagle(p)
    await testEagleLayout(p)
    await testWR(p)
    await testWRLayout(p)
    await testArches(p)
    await testArchesLayout(p)
    await testGalactic(p)
    await testGalacticLayout(p)
    const approach=await p.evaluate(async times=>{
      const samples=[]
      for(const t of times){
        await astra.frame(t)
        const j=stage.journey,moon=j.cache.get('enceladus')
        const q=moon.group.position.clone().project(stage.cinema.camera)
        const spot=j.glint.position.clone().project(stage.cinema.camera)
        samples.push({visible:moon.group.visible,lit:moon.u.fade.value,
          glint:j.glint.visible?j.glint.material.opacity:0,offset:Math.hypot(q.x-spot.x,q.y-spot.y),
          ice:j.eruption.group.visible?j.eruption.u.opacity.value:0})
      }
      return samples
    },[472.8,477,478.7,480.4,483.5])
    assert.ok(approach.every(s=>s.visible))
    assert.ok(approach.slice(0,2).every(s=>s.glint>0&&s.offset<1e-5&&s.ice===0))
    assert.ok(approach.slice(2).every(s=>s.glint===0&&s.lit===1))
    assert.ok(approach[2].ice<.01&&approach[3].ice>.02&&approach[4].ice>1)
    const seen=await p.evaluate(async ({targets,readings,parentBody,names})=>{
      const found=[]
      for(const {id,start,end,comparison} of targets){
        await astra.frame((start+end)/2)
        const panel=document.querySelector('#observation')
        if(panel.hidden||!document.querySelector('#star-chart').hidden||panel.querySelectorAll('dd').length!==7)throw Error('Missing observation at '+start)
        const r=readings[id],head=panel.querySelector('.reading-head')
        if(head.textContent.replace(/\s/g,'')!==names[id]+r.kind)throw Error('Unexpected status on '+id)
        const label=panel.querySelector('.reading-numbers div+div dt'),note=label.querySelector('.earth-masses')
        if(label.firstChild.textContent!=='质量'||Boolean(panel.querySelector('.mass-estimate'))!==(id==='arrokoth'))
          throw Error('Mass label for '+id)
        if(id==='earth'){
          if(note||label.textContent!=='质量'||!label.nextElementSibling.textContent.includes('kg'))throw Error('Earth mass')
        }else if(!note||note.textContent!==comparison||
            parseFloat(getComputedStyle(note).fontSize)>=parseFloat(getComputedStyle(label).fontSize)||
            note.getBoundingClientRect().right>panel.getBoundingClientRect().right+1)throw Error('Mass comparison for '+id)
        const style=getComputedStyle(panel)
        if(style.backgroundColor!=='rgba(0, 0, 0, 0)'||style.backgroundImage!=='none'||style.boxShadow!=='none'||
           getComputedStyle(panel,'::before').content!=='none')throw Error('Observation backdrop on '+id)
        const periods=panel.querySelector('.reading-periods')
        const [spin,orbit]=[...periods.querySelectorAll('dt')].map(el=>el.textContent)
        const [hours,days]=[...periods.querySelectorAll('dd')].map(el=>el.textContent.replace(/[\s,约]/g,''))
        const value=s=>parseFloat(s)*(s.includes('亿')?1e8:1)
        if(periods.style.opacity!=='1'||!spin.startsWith('自转周期')||!orbit.startsWith('公转周期')||
           !/^\d+(\.\d+)?小时$/.test(hours)||!/^\d+(\.\d+)?亿?天$/.test(days)||
           Math.abs(value(hours)-r.rotationHours)>.005||Math.abs(value(days)-r.orbitDays)>.0005||
           parentBody[id]&&!orbit.includes('绕'+names[parentBody[id]])||
           id==='sun'&&(!spin.includes('赤道')||!orbit.includes('绕银心')))throw Error('Incorrect periods for '+id)
        const box=panel.getBoundingClientRect(),title=document.querySelector('.titles').getBoundingClientRect()
        const seek=document.querySelector('.seek').getBoundingClientRect()
        if(panel.scrollWidth>panel.clientWidth+1||box.right>innerWidth||box.top<0||box.bottom>seek.top+seek.height*.5||
           box.left<title.right&&box.top<title.bottom)throw Error('Observation overlap at '+start)
        found.push(panel.dataset.body)
      }
      return found
    },{targets:observationWindows.map(w=>{
      const n=earthMasses(w.id)
      const comparison=w.id==='sun'?'约 33.3 万个地球':w.id==='arrokoth'?'约 1.3×10−10 个地球':'约 '+n+' 个地球'
      return {...w,comparison}
    }),readings,parentBody,names})
    assert.deepEqual(seen,observationWindows.map(t=>t.id))
    await testEncounter(p)
    const checks=await p.evaluate(async ({start,end,record})=>{
      const probe=stage.journey.voyager,cover=probe.record
      const panel=document.querySelector('#observation')
      const samples=[]
      for(const age of [-4,0,5,11,18,21,24.3,27,30.9,33.4,35,42,47,28,9,26]){
        await astra.frame(start+age)
        if(age===-4){
          if(!astra.state.navDrawn||!probe.spark.visible||!panel.hidden)throw Error('Missing point of light during approach')
          continue
        }
        if(start+age>=end){
          if(probe.root.visible||probe.spark.visible||!panel.hidden)throw Error('Voyager left on screen during lookback')
          continue
        }
        if(panel.hidden||panel.dataset.body!=='voyager'||!probe.root.visible||astra.state.navDrawn)throw Error('Missing flyby at '+age)
        const focus=start+age<record.start?'craft':start+age<record.end?'record':'departure'
        const words=focus==='record'?['金色唱片','55 种语言','115 幅图像']:focus==='craft'?['172.63','16.92','1977 年']:['木星','土星','2012 年']
        if(panel.dataset.focus!==focus||!words.every(v=>panel.textContent.includes(v)))throw Error('Wrong telemetry at '+age)
        const box=panel.getBoundingClientRect(),title=document.querySelector('.titles').getBoundingClientRect()
        const seek=document.querySelector('.seek').getBoundingClientRect()
        if(panel.scrollWidth>panel.clientWidth+1||box.right>innerWidth||box.top<0||box.bottom>seek.top+seek.height*.5||
           box.left<title.right&&box.top<title.bottom)throw Error('Encounter text overlap at '+age)
        if(getComputedStyle(panel).backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('Background on spacecraft data')
        if(age>=18&&age<=34){
          if(stage.craft.root.visible)throw Error('Astra blocks the shot')
          const middle=age>=25.32&&age<=32.24
          const moving=age>23.35&&age<34.56
          if(cover.lid.visible===middle||cover.disc.visible!==moving)throw Error('Missing record layer at '+age)
          const plate=middle?cover.disc:cover.lid
          const mesh=plate.geometry.attributes.position
          const q=plate.position.clone()
          let x0=1,x1=-1
          for(let i=0;i<mesh.count;i++){
            q.fromBufferAttribute(mesh,i).applyMatrix4(plate.matrixWorld).project(stage.cinema.camera)
            if(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>=1)throw Error('Record cropped at '+age)
            x0=Math.min(x0,q.x);x1=Math.max(x1,q.x)
          }
          if(middle&&(x1-x0)*innerWidth<.9*Math.min(innerWidth,innerHeight))throw Error('Disc too small')
          samples.push([age,cover.reveal.value])
        }
      }
      return samples
    },{start:voyagerStart,end:lookbackStart,record:encounterWindows[1]})
    assert.deepEqual(checks.map(v=>v[0]),[18,21,24.3,27,30.9,33.4,28,26])
    assert.ok(checks[2][1]>0&&checks[2][1]<1&&checks[5][1]>0&&checks[5][1]<1)
    await key('d')
    assert.ok(await p.locator('#observation').isHidden())
    await key('d')
    assert.ok(await p.locator('#observation').isVisible())
    await p.evaluate(()=>astra.frame(23))
    assert.ok(await p.locator('#observation').isHidden())
    assert.match(await p.locator('#segment').textContent(),/ALT/)
    const cues=()=>p.evaluate(()=>window.signals.map(s=>s.id))
    assert.deepEqual(await cues(),[],'Paused frames must be silent')
    const visit=async (id,offset=0)=>{
      const at=[...observationWindows,...stellarWindows].find(w=>w.id===id).start+offset
      await p.evaluate(t=>astra.seek(t,true),at)
      await p.waitForFunction(t=>!astra.state.waiting&&astra.state.time>t+.6,at)
    }
    await visit('earth')
    await key('k')
    await key('k')
    await key('m')
    await visit('moon')
    await key('m')
    await key('d')
    await visit('sun')
    await key('d')
    await visit('venus',3)
    await visit('jupiter')
    await visit('proxima')
    await visit('proximaB')
    await visit('triad')
    const extension=['barnard','barnardD','barnardB','barnardC','barnardE','quartet','siriusA','siriusB','siriusPair','arcturus',
      'betelgeuse','betelgeuseCells','betelgeuseBurst','betelgeuseDust','betelgeuseDimming','betelgeuseReturn',
      'cygnus','hde','cygnusWind','x1','cygnusLens','cygnusJets',
      'cassiopeia','casEcho','casShock','casEjecta','casWeb','neutron','neutronCarbon','neutronLens',
      'crab','crabSpin','crabBeam','crabSignal','crabWind','crabRing','crabWisps','crabJets','crabSynchrotron','crabFilaments','crabGuest',
      'eagle','eagleCluster','eaglePillars','eagleDepth','eagleEdge','eagleEggs','eagleCore','eagleDisk','eagleIgnition',
      'eagleFactory','eagleYoung','eagleJets','eagleShock','eagleVista',
      'wr104','wrSpiral','wrCompanion','wrShells','wrPair','wrCarbon','wrOB','wrShock','wrDust','wrTurn','wrTilt','wrVista',
      'arches','archesRim','archesCore','archesF2','archesBlue','archesWolf','archesOrbit','archesFront',
      'archesHot','archesChorus','archesArcs','archesVista',...stellarWindows.filter(w=>w.start>=stops.galactic).map(w=>w.id)]
    for(const id of extension)await visit(id)
    assert.deepEqual(await cues(),['earth','jupiter','proxima','proximaB','triad',...extension],'Pause, mute, hidden data or a seek replayed the cue')
    await p.evaluate(value=>astra.seek(value,true),duration-.55)
    await p.waitForFunction(()=>astra.state.active==='end')
    assert.equal((await read()).playing,false)
    await click('#again')
    await p.waitForFunction(()=>astra.state.active==='flight'&&astra.state.time>0&&astra.state.time<8)
    await key('k')
    await click('#home')
    assert.deepEqual(errors,[])
    console.log(engine,mobile?'portrait':'desktop',site?'passed from Pages.':'passed offline.',chapters.length+' chapters, '+times.length+' checkpoints, '+(seen.length+stellarWindows.length)+' observation windows, including the triple, quartet, binaries, black hole, Cas A, Crab Pulsar, Pillars of Creation, WR 104, Arches, Galactic center, Voyager, record, sound, controls, end and replay.')
  }
  site?.check(flight)
}finally{
  if(errors.length)console.error(errors.slice(0,5))
  await browser.close()
  site?.close()
  await rm(dir,{recursive:true,force:true})
}
