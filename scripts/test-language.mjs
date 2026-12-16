// Check the actual single-file player or the contents of the Pages upload.
import assert from 'node:assert/strict'
import {copyFile,mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium,firefox,webkit} from 'playwright'
import {systemLanguage} from '../src/language.ts'
import {chapters,titleTracks,chapterAt,duration,stamp} from '../src/mission.ts'
import {stellarWindows,targetNames} from '../src/centauri.ts'
import {flightPlan,siteNames,voyagerStart} from '../src/voyage.ts'
import {observationWindows} from '../src/observations.ts'
import {greetings} from '../src/greetings.ts'
import {testLock} from './test-lock.mjs'
import {testCentauriUnits} from './test-centauri.mjs'
import {testRedLayout} from './test-betelgeuse.mjs'
import {testGiantLayout} from './test-arcturus.mjs'
import {testCygnusLayout} from './test-cygnus.mjs'
import {testGalacticLayout} from './test-galactic.mjs'
import {testArchesLayout} from './test-arches.mjs'
import {testWRLayout} from './test-wr104.mjs'
import {testEagleLayout} from './test-eagle.mjs'
import {testCrabLayout} from './test-crab.mjs'
import {testCassiopeiaLayout} from './test-cassiopeia.mjs'
import {testSiriusLayout} from './test-sirius.mjs'
import {servePagesArchive,servePagesDirectory} from './test-cloudflare.mjs'

for(const locale of ['zh','zh-CN','zh-TW','zh-Hant-HK','ZH_hans','zh-SG'])assert.equal(systemLanguage(locale),'zh')
for(const locale of ['en','ja-JP','fr-CA','ko','de','zhx','en-zh',''])assert.equal(systemLanguage(locale),'en')
const mobile=process.env.MOBILE==='1',engine=process.env.BROWSER||'chrome'
const browser=engine==='webkit'?await webkit.launch():engine==='firefox'?await firefox.launch():
  await chromium.launch({channel:'chrome',args:['--enable-gpu']}).catch(()=>chromium.launch({args:['--enable-gpu']}))
const dir=await mkdtemp(resolve(tmpdir(),'astra-language-'))
const offline=resolve(dir,'Astra.html')
const errors=[]
let site
try{
  if(process.argv.includes('--pages'))site=await servePagesDirectory()
  else if(process.argv.includes('--cloudflare'))site=await servePagesArchive(dir)
  else await copyFile('Astra.html',offline)
  const url=site?.url??pathToFileURL(offline).href
  const makePage=async (locale,blockStorage=false)=>{
    const p=await browser.newPage({locale,offline:!site&&engine!=='webkit',reducedMotion:'reduce',
      viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile&&engine!=='firefox',hasTouch:mobile})
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message.slice(0,200)))
    p.on('request',r=>{
      if(![url,'blob:','data:'].some(prefix=>r.url().startsWith(prefix)))errors.push('Request outside release '+r.url().slice(0,160))
    })
    await p.route(/^https?:/,route=>site&&route.request().url().startsWith(url)?route.continue():route.abort())
    await p.addInitScript(block=>{
      if(block)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Unavailable','SecurityError')}})
      window.playStarts=0
      const play=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(...args){window.playStarts++;return play.apply(this,args)}
    },blockStorage)
    await p.goto(url+'?qa',{timeout:45000})
    await ready(p)
    return p
  }
  async function ready(p){
    await p.waitForFunction(()=>window.loaded||document.getElementById('error')?.hidden===false,null,{timeout:45000})
    assert.ok(await p.locator('#error').isHidden())
    await p.evaluate(()=>document.fonts.ready)
    // Reloading during a score fetch makes WebKit report the cancelled
    // requests as access errors. Let the local Pages download finish first.
    if(site&&engine==='webkit')await p.waitForLoadState('networkidle')
    assert.deepEqual(errors,[])
  }
  const page=await makePage('ja-JP')
  const state=()=>page.evaluate(()=>astra.state)
  const click=selector=>mobile?page.tap(selector):page.click(selector)
  const frame=t=>page.evaluate(t=>astra.frame(t),t)
  const value=selector=>page.locator(selector).textContent()
  const language=async (key,p=page)=>{
    assert.equal(await p.locator('html').getAttribute('lang'),key==='en'?'en':'zh-CN')
    assert.equal(await p.title(),'ASTRA · '+(key==='en'?'Interstellar Odyssey':'星际远航'))
    assert.equal(await p.locator('[data-language][aria-pressed="true"]').getAttribute('data-language'),key)
    assert.equal(await p.locator('.header-buttons #language').getAttribute('aria-label'),key==='en'?'Language':'语言')
    assert.equal(await p.locator('#language-value').textContent(),key==='en'?'EN':'中文')
    assert.equal(await p.locator('#settings-panel [data-language]').count(),0)
    assert.equal(await p.locator('#begin').textContent(),key==='en'?'Start journey':'开始旅程')
    assert.equal(await p.locator('#classic-heading').textContent(),key==='en'?'Classic flights':'经典航程')
    const red=p.locator('[data-classic="betelgeuse"]')
    assert.equal(await red.locator(':scope > [data-copy]').textContent(),key==='en'?'Betelgeuse':'参宿四红超巨星航程')
    assert.equal(await red.getAttribute('aria-label'),key==='en'?'Play the Betelgeuse red supergiant flight':'播放参宿四红超巨星航程')
    const cygnus=p.locator('[data-classic="cygnus"]')
    assert.equal(await cygnus.locator(':scope > [data-copy]').textContent(),key==='en'?'Cygnus X-1 Black Hole':'天鹅座 X-1 黑洞航程')
    assert.equal(await cygnus.getAttribute('aria-label'),key==='en'?'Play the Cygnus X-1 black hole flight':'播放天鹅座 X-1 黑洞航程')
    const cas=p.locator('[data-classic="cassiopeia"]')
    assert.equal(await cas.locator(':scope > [data-copy]').textContent(),key==='en'?'Cassiopeia A Neutron Star':'仙后座 A 中子星航程')
    assert.equal(await cas.getAttribute('aria-label'),key==='en'?'Play the Cassiopeia A neutron star flight':'播放仙后座 A 中子星航程')
    const crab=p.locator('[data-classic="crab"]')
    assert.equal(await crab.locator(':scope > [data-copy]').textContent(),key==='en'?'Crab Pulsar':'蟹状星云脉冲星航程')
    assert.equal(await crab.getAttribute('aria-label'),key==='en'?'Play the Crab Pulsar flight':'播放蟹状星云脉冲星航程')
    const eagle=p.locator('[data-classic="eagle"]')
    assert.equal(await eagle.locator(':scope > [data-copy]').textContent(),key==='en'?'Pillars of Creation':'鹰状星云 · 创生之柱')
    assert.equal(await eagle.getAttribute('aria-label'),key==='en'?'Play the Eagle Nebula flight':'播放鹰状星云创生之柱航程')
    const wr=p.locator('[data-classic="wr104"]')
    assert.equal(await wr.locator(':scope > [data-copy]').textContent(),key==='en'?'WR 104 Pinwheel':'WR 104 · 风车星云')
    assert.equal(await wr.getAttribute('aria-label'),key==='en'?'Play the WR 104 Pinwheel Nebula flight':'播放 WR 104 风车星云航程')
    const arches=p.locator('[data-classic="arches"]')
    assert.equal(await arches.locator(':scope > [data-copy]').textContent(),key==='en'?'Arches Cluster':'拱门星团 · 群星汇聚')
    assert.equal(await arches.getAttribute('aria-label'),key==='en'?'Play the Arches Cluster flight':'播放拱门星团航程')
    const centre=p.locator('[data-classic="galactic"]')
    assert.equal(await centre.locator(':scope > [data-copy]').textContent(),key==='en'?'Galactic Center':'银河系中心 · 终章')
    assert.equal(await centre.getAttribute('aria-label'),key==='en'?'Play the Galactic center finale':'播放银河系中心航程')
    const starts=await p.locator('.classic-flight').evaluateAll(cards=>cards.map(card=>({
      start:Number(card.dataset.start),time:card.querySelector('.classic-time').textContent,
      description:document.getElementById(card.getAttribute('aria-describedby')).textContent
    })))
    assert.equal(starts.length,8)
    for(const {start,time,description} of starts){
      assert.equal(time,stamp(start))
      assert.equal(description,(key==='en'?'From ':'起播 ')+time)
    }
    const skip=p.getByRole('switch',{name:key==='en'?'Skip long crossings':'跨越光年级航行'})
    const hint=await skip.getAttribute('title')
    assert.match(hint,key==='en'?/1 light-year.*50 AU.*120 light-years.*100 light-years.*Crab Pulsar.*2 light-years from WR 104.*Galactic center.*30 light-years/:/1 光年.*50 AU.*120 光年.*蟹状星云脉冲星.*100 光年.*WR 104 从 2 光年.*银心.*30 光年/)
    assert.equal(await p.locator('#crossing-detail').textContent(),hint)
    assert.equal(await p.locator('#settings').getAttribute('title'),key==='en'?'Playback settings':'播放设置')
    assert.equal(await p.locator('#quality-label').textContent(),key==='en'?'Quality':'画质')
    assert.deepEqual(await p.locator('#quality-panel [data-quality] span').allTextContents(),
      key==='en'?['Auto','Balanced','Ultra']:['自动','均衡','极致'])
    assert.equal(await p.locator('#background-playback').textContent(),key==='en'?'Background playback':'后台播放')
    assert.match(await p.locator('#background-playback').getAttribute('title'),key==='en'?/soundtrack/:/配乐/)
    assert.equal(await p.locator('#show-fps').textContent(),key==='en'?'Frame rate (FPS)':'实时帧率 (FPS)')
    assert.equal(await p.locator('#lock').getAttribute('aria-label'),key==='en'?'Lock controls':'锁定')
  }
  const choose=async key=>{
    await click('#language')
    assert.ok(await page.locator('#settings-panel').isHidden())
    assert.equal(await page.locator('#language').getAttribute('aria-expanded'),'true')
    await click('[data-language="'+key+'"]')
    assert.ok(await page.locator('#language-panel').isHidden())
    assert.equal(await page.locator('#language').getAttribute('aria-expanded'),'false')
    await language(key)
  }
  async function checkStations(p){
    const initial=p.viewportSize()
    try{
      const sizes=mobile?[[320,568],[568,320],[375,667],[812,375],[844,390],[390,844],[430,932],[540,900],[768,1024]]:
        [[920,580],[960,540],[961,600],[1024,660],[1024,768],[1101,660],[1211,690],[1280,720],[1366,768],
          [1440,600],[1440,900],[1441,810],[1600,900],[1920,560],[1920,1080],[1920,1280],[1920,1281],[2048,1294],[2560,1440]]
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height})
        const issues=await p.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const rail=document.querySelector('.rail'),issues=[]
          const box=selector=>document.querySelector(selector).getBoundingClientRect()
          const heading=box('#classic-heading'),skip=box('#skip-light-years')
          if(skip.left<box('#home').right||skip.right>box('#sound').left||box('.header-buttons').right>innerWidth||
             !box('#skip-light-years [data-copy]').width)issues.push('missing or clipped crossing switch')
          if(box('#language').left<box('#sound').right||box('#language').right>box('#settings').left||
             !box('#language-value').width)issues.push('missing or overlapping language picker')
          if(box('.copy').top<box('.mast').bottom||heading.top<box('.actions').bottom)issues.push('opening controls overlap')
          // Some planet icons extend beyond the station row and rise another 4px on hover.
          const list=box('.classic-list')
          const planets=[...rail.querySelectorAll('.planet')].map(el=>el.getBoundingClientRect().top)
          if(list.bottom+4>Math.min(rail.getBoundingClientRect().top,...planets))issues.push('classic flights crowd the route')
          const cards=[]
          for(const button of document.querySelectorAll('.classic-flight')){
            const card=button.getBoundingClientRect(),part=s=>button.querySelector(s).getBoundingClientRect()
            const label=part('[data-copy]')
            const overlap=(a,b)=>a.top<b.bottom-.2&&a.bottom>b.top+.2&&a.left<b.right-.2&&a.right>b.left+.2
            if(card.top<heading.bottom||card.top<list.top-.2||card.bottom>list.bottom+.2||cards.some(c=>overlap(c,card)))issues.push('clipped or overlapping classic flight')
            const startTime=part('.classic-start'),play=part('.classic-play')
            if(card.left<0||card.right>innerWidth||card.height<40||[label,startTime,play].some(r=>r.left<card.left||r.right>card.right||r.top<card.top||r.bottom>card.bottom)||
               overlap(label,startTime)||overlap(play,startTime)||overlap(play,label))issues.push('clipped '+button.dataset.classic)
            cards.push(card)
          }
          const stops=[...rail.querySelectorAll('.stop-name')]
          const icons=[...rail.querySelectorAll('.node')].map(el=>el.getBoundingClientRect().top)
          if(Math.max(...icons)-Math.min(...icons)>1)issues.push('uneven icons')
          let end=-Infinity
          for(const name of stops){
            const r=name.getBoundingClientRect()
            if(r.left<end+1||r.height>parseFloat(getComputedStyle(name).lineHeight)+1)issues.push(name.textContent)
            end=r.right
          }
          const scrollable=['auto','scroll'].includes(getComputedStyle(rail).overflowX)
          if(rail.scrollWidth>rail.clientWidth+1&&!scrollable)issues.push('unreachable stations')
          return issues
        })
        assert.deepEqual(issues,[],'Opening screen at '+width+'×'+height+' '+issues.join(', '))
      }
    }finally{await p.setViewportSize(initial)}
  }
  await language('en')
  const background=page.locator('#background-playback')
  assert.equal(await background.getAttribute('aria-checked'),'false')
  assert.equal((await state()).skipLong,false)
  assert.equal(await page.locator('#skip-light-years').getAttribute('aria-checked'),'false')
  await checkStations(page)
  assert.deepEqual(await page.locator('[data-language]').allTextContents(),['中文','English'])
  const stored=()=>page.evaluate(()=>{try{return localStorage.getItem('astra.language')}catch{return undefined}})
  const storage=await stored()
  assert.ok(storage==null)
  for(const id of ['.intro','#chapter-list','#leg-list'])assert.doesNotMatch(await value(id),/Voyager|旅行者/i)
  assert.match(await value('.crossing[data-leg="20"]'),/4\.24 ly · Light time 4\.24 yr/)
  assert.match(await value('.crossing[data-leg="22"]'),/Model 5\.12 million km/)
  assert.match(await value('.crossing[data-leg="23"]'),/12,200 AU/)
  assert.match(await value('.crossing[data-leg="25"]'),/6\.47 ly · Light time 6\.47 yr/)
  assert.match(await value('.crossing[data-leg="29"]'),/Model 5\.9 million km/)
  assert.match(await value('.crossing[data-leg="30"]'),/14\.42 ly · Light time 14\.42 yr/)
  assert.match(await value('.crossing[data-leg="32"]'),/41\.25 ly · Light time 41\.25 yr/)
  assert.match(await value('.crossing[data-leg="33"]'),/719 ly · Light time 719 yr/)
  assert.match(await value('.crossing[data-leg="34"]'),/6,889 ly · Light time 6,889 yr/)
  assert.match(await value('.crossing[data-leg="35"]'),/36\.5 million km · Light time 2 min 2 s/)
  assert.match(await value('.crossing[data-leg="39"]'),/12,877 ly · Light time 12,877 yr/)
  assert.match(await value('.crossing[data-leg="40"]'),/2,350 ly · Light time 2,350 yr/)
  assert.match(await value('.crossing[data-leg="41"]'),/16,653 ly · Light time 16,653 yr/)
  assert.match(await value('.crossing[data-leg="42"]'),/Model 61\.10 ly · Light time 61\.10 yr/)
  assert.equal(await page.locator('.stop.toGalactic').getAttribute('title'),'Galactic center · 96:20')
  assert.equal(await page.locator('.stop.toArches').getAttribute('title'),'Arches · 81:52')
  assert.equal(await page.locator('.stop.toWR104').getAttribute('title'),'WR 104 · 68:46')
  assert.equal(await page.locator('.stop.toEagle').getAttribute('title'),'Eagle Nebula · 57:52')
  assert.equal(await page.locator('.stop.toCygnus').getAttribute('title'),'Cygnus X-1 · 33:00')
  assert.equal(await page.locator('.stop.toBetelgeuse').getAttribute('title'),'Betelgeuse · 27:47')
  assert.equal(await page.locator('.stop.toArcturus').getAttribute('title'),'Arcturus · 25:44')
  assert.equal(await page.locator('.stop.toSirius').getAttribute('title'),'Sirius · 22:14')
  assert.equal(await page.locator('.stop.toBarnard').getAttribute('title'),'Barnard’s Star · 17:40')
  assert.match(await value('.crossing[data-leg="1"]'),/147 million km · Light time 8 min 10 s/)
  assert.equal(await page.locator('.stop.voyager').getAttribute('title'),'Beyond the heliopause · 11:56')
  assert.ok(await page.locator('#lock').isHidden())
  await click('#skip-light-years')
  await click('.stop.centauri')
  await page.waitForFunction(()=>astra.state.time>800&&astra.state.audio)
  assert.ok(await page.locator('#crossing-prompt').isHidden(),'Explicit opt-in skips the first crossing')
  await click('#home')
  await page.waitForFunction(()=>astra.state.active==='title')
  await click('#skip-light-years')
  assert.equal((await state()).skipLong,false)
  await click('#begin')
  await page.waitForFunction(()=>astra.state.time>.5&&astra.state.audio)
  await testLock(page,mobile)

  // One paused frame must switch all layers without modifying the flight.
  await frame(358)
  await click('#sound')
  await click('#speed')
  await click('[data-rate="2"]')
  await click('#quality')
  await click('[data-quality="1"]')
  assert.equal(await value('#quality-value'),'Balanced')
  await click('#settings')
  await page.locator('#volume').fill('43')
  await click('#show-captions')
  const snapshot=()=>page.evaluate(()=>{
    const {active,playing,cc,showNavigation,rate,time}=astra.state
    return {active,playing,cc,showNavigation,rate,time,volume:document.getElementById('volume').value,
      quality:stage.cinema.quality,plays:window.playStarts}
  })
  const prior=await snapshot()
  await choose('zh')
  assert.deepEqual(await snapshot(),prior)
  assert.equal(await value('#quality-value'),'均衡')
  assert.equal(await value('#name'),'木星')
  assert.match(await value('#observation'),/约 318 个地球/)
  assert.equal(await page.locator('#subtitles').getAttribute('aria-label'),'开启字幕 C')
  await choose('en')
  assert.deepEqual(await snapshot(),prior)
  assert.equal(await value('#quality-value'),'Balanced')
  assert.equal(await value('#name'),'Jupiter')
  assert.match(await value('#observation'),/≈ 318 Earths/)
  assert.equal(await page.locator('#subtitles').getAttribute('aria-label'),'Show captions C')
  await click('#settings')
  await click('#show-captions')
  await page.keyboard.press('Escape')

  const chaptersSeen=await page.evaluate(async tracks=>{
    const seen=[]
    for(const [index,track] of tracks.entries()){
      const [from,to]=track.cues[0]
      await astra.frame((from+to)/2)
      const get=selector=>document.querySelector(selector)
      const name=get('#name').textContent
      if(!get('#scrub').getAttribute('aria-valuetext').startsWith(name+' '))throw Error('Stale timeline label '+name)
      if(get('#segment').textContent.includes(name))throw Error('Repeated heading '+name)
      seen.push([name,...Array.from(document.querySelectorAll('.caption-lines span'),s=>s.textContent)])
    }
    return seen
  },titleTracks)
  assert.deepEqual(chaptersSeen,chapters.map((ch,i)=>[ch.english,...titleTracks[i].cues.map(c=>c[3])]))
  const readings=await page.evaluate(async windows=>{
    const seen=[]
    for(const {id,start,end} of windows){
      await astra.frame((start+end)/2)
      const panel=document.getElementById('observation')
      const rect=el=>el.getBoundingClientRect()
      const box=rect(panel),title=rect(document.querySelector('.titles'))
      if(panel.hidden||panel.scrollWidth>panel.clientWidth+1||box.right>innerWidth||box.top<0||
        box.left<title.right&&box.top<title.bottom||panel.querySelectorAll('dd').length!==7||
        /\p{Script=Han}/u.test(panel.textContent))throw Error('Bad English observation '+id+' at '+start)
      seen.push(panel.querySelector('strong').textContent)
    }
    return seen
  },[...observationWindows,...stellarWindows])
  assert.deepEqual(readings,[...observationWindows.map(w=>siteNames.en[w.id]),
    ...stellarWindows.map(w=>w.id==='triad'||w.id==='quartet'?'Orbital scales':w.id==='siriusPair'?'Binary orbit':
      ({betelgeuseCells:'Convection',betelgeuseBurst:'Mass ejection',betelgeuseDust:'Outer atmosphere',
        betelgeuseDimming:'Great Dimming',betelgeuseReturn:'Recovery',
        galactic:'Central Molecular Zone',cloudRidge:'Molecular filaments',cloudNursery:'Stellar nursery',nuclear:'Nuclear Star Cluster',
        redGiant:'Red giant',youngStars:'Young hot stars',minispiral:'Minispiral',westernArc:'Western Arc',northernArm:'Northern Arm',
        easternArm:'Eastern Arm',ionBar:'The Bar',sStars:'S stars',s2Orbit:'Star S2',s29Pass:'Star S29',s301Pass:'Star S301',
        sagittarius:'Sagittarius A*',shadow:'The shadow',plasma:'Accretion flow',magnetic:'Magnetic flare',lightRing:'Emission ring',
        slingshot:'Powered flyby',escape:'Leaving the center',bulge:'Galactic bulge',milkyWay:'Milky Way',spiralArms:'Spiral arms',
        archesRim:'Stellar density',archesCore:'Cluster core',archesF2:'Eclipsing binary',archesWolf:'Wolf–Rayet star',
        archesBlue:'Blue hypergiant',archesOrbit:'Binary orbit',archesFront:'Colliding winds',archesHot:'Cluster wind',
        archesChorus:'Hot envelope',archesArcs:'Arched Filaments',archesVista:'Arches Cluster',
        wr104:'Pinwheel Nebula',wrSpiral:'Dust spiral',wrCompanion:'Distant companion',wrShells:'Dust shells',
        wrPair:'Close binary',wrCarbon:'Wolf–Rayet star',wrOB:'OB companion',wrShock:'Wind collision',
        wrDust:'Carbon dust',wrTurn:'One revolution',wrTilt:'Orbit tilt',wrVista:'Pinwheel Nebula',eagleCluster:'Young cluster',eaglePillars:'Pillars of Creation',eagleDepth:'Four clouds',eagleEdge:'Photoevaporation',
        eagleEggs:'Globules',eagleCore:'Embedded source',eagleDisk:'Accretion disk',eagleIgnition:'Protostar',
        eagleFactory:'M16 survey',eagleYoung:'Irradiated rim',eagleJets:'Bipolar jets',eagleShock:'Bow shock',eagleVista:'Stellar nursery',
        crabSpin:'Polar pass',crabBeam:'Radiation beams',crabSignal:'Pulse profiles',crabWind:'Pulsar wind',
        crabRing:'Equatorial shock',crabWisps:'Moving wisps',crabJets:'Polar jets',crabSynchrotron:'Synchrotron',
        crabFilaments:'Filaments',crabGuest:'Crab Nebula',casEcho:'Light echo',casShock:'Blast wave',casEjecta:'Fast ejecta',neutronCarbon:'Carbon atmosphere',neutronLens:'Strong gravity',cygnusWind:'Focused wind',cygnusLens:'Gravitational lens',cygnusJets:'Bipolar jets',x1:'Cygnus X-1'})[w.id]??targetNames.en[w.id])])
  await testCentauriUnits(page,'en')
  await testSiriusLayout(page)
  await testGiantLayout(page)
  await testRedLayout(page)
  await testCygnusLayout(page)
  await testCassiopeiaLayout(page)
  await testCrabLayout(page)
  await testEagleLayout(page)
  await testWRLayout(page)
  await testArchesLayout(page)
  await testGalacticLayout(page)
  const chart=await page.evaluate(async times=>{
    let data=[],map=[]
    for(const [id,words] of [['navigation',data],['star-chart',map]]){
      const ctx=document.getElementById(id).getContext('2d')
      // Pausing before a seek may repaint the previous chart. Only check
      // the last visible paint of each surface.
      const fill=ctx.fillText,clear=ctx.clearRect
      ctx.clearRect=function(...args){words.length=0;return clear.apply(this,args)}
      ctx.fillText=function(s,...args){words.push(s);return fill.call(this,s,...args)}
    }
    const results=[]
    for(const time of times){
      data.length=map.length=0
      await astra.frame(time)
      results.push([data.join(' '),document.getElementById('star-chart').hidden?'':map.join(' ')])
    }
    await astra.frame(times[1])
    for(const key of ['zh','en']){
      data.length=map.length=0
      document.getElementById('language').click()
      document.querySelector('[data-language="'+key+'"]').click()
      results.push([data.join(' '),map.join(' ')])
    }
    for(const id of ['navigation','star-chart']){
      const ctx=document.getElementById(id).getContext('2d')
      delete ctx.fillText
      delete ctx.clearRect
    }
    return results
  },flightPlan.map(l=>(l.start+l.end)/2))
  for(const [i,leg] of flightPlan.entries()){
    const [words,map]=chart[i]
    assert.doesNotMatch(words+map,/\p{Script=Han}|Voyager/iu)
    if(leg.to==='voyager'){
      assert.match(words,/Heliopause.*120 AU/)
      assert.equal(map,'')
    }else{
      assert.match(words,/Light time/)
      if(leg.to==='eagle'){
        assert.match(map,/Sun/)
        assert.match(words,/near edge.*35 ly/)
      }
      const names=leg.stellar?targetNames.en:siteNames.en
      for(const id of [leg.from,leg.to]){
        const local=['proximaD','proximaB','barnardD','barnardB','barnardC','barnardE'].includes(leg.to)&&!['proxima','barnard'].includes(id)
        assert.ok(words.includes(leg.to==='galactic'&&id==='arches'?'Arches vista':names[id])&&map.includes(local?id.at(-1).toLowerCase():names[id]),words+' / '+map)
      }
    }
  }
  assert.match(chart.at(-2)[0],/光行时/)
  assert.match(chart.at(-2)[1],/太阳/)
  assert.match(chart.at(-1)[0],/Light time/)
  assert.match(chart.at(-1)[1],/Sun/)

  for(const [t,,from,to,en] of greetings){
    await frame(voyagerStart+t+(to-from)/2)
    assert.equal(await value('.record-language'),en)
  }
  await frame(voyagerStart+25)
  await choose('zh')
  assert.equal(await value('.record-language'),'普通话')
  await choose('en')
  assert.equal(await value('.record-language'),'Mandarin')
  assert.equal(await value('.entry[data-to="'+chapterAt(voyagerStart)+'"] b'),'Voyager 1')
  await page.keyboard.press('Escape')
  await frame(voyagerStart-5)
  await click('#playlist')
  assert.equal(await value('.entry[data-to="'+chapterAt(voyagerStart)+'"] b'),'Beyond the heliopause')
  await click('#dismiss')
  await page.evaluate(t=>astra.seek(t,true),voyagerStart+24)
  await page.waitForFunction(t=>astra.state.audioTime>t&&astra.state.audio,voyagerStart+24.2)
  const running=await snapshot()
  await choose('zh')
  const after=await snapshot()
  assert.equal(after.plays,running.plays)
  assert.ok(after.playing&&after.time>=running.time&&after.time<running.time+5)
  await page.keyboard.press('Escape')
  await page.keyboard.press('k')
  await frame(duration-1)
  for(const key of ['en','zh']){
    await choose(key)
    await click('#settings')
    await click('#about')
    const download=page.waitForEvent('download')
    await click('#acknowledgements')
    const file=await download
    assert.match(file.suggestedFilename(),key==='en'?/sources-and-licenses/:/来源与许可/)
    assert.deepEqual(await readFile(await file.path()),await readFile(key==='en'?'public/credits/Astra-en.txt':'public/credits/Astra.txt'))
    await click('#dismiss-info')
  }
  if(storage!==undefined){
    assert.equal(await stored(),'zh')
    await click('#home')
    await page.waitForFunction(()=>astra.state.active==='title')
    await click('.stop.centauri')
    await click('#crossing-yes')
    await page.waitForFunction(()=>astra.state.skipLong&&astra.state.playing)
    await page.keyboard.press('p')
    await click('#settings')
    await click('#background-playback')
    await page.reload({timeout:45000})
    await ready(page)
    assert.equal(await background.getAttribute('aria-checked'),'true')
    assert.ok(await page.locator('#fps').isVisible())
    assert.equal(await page.locator('#show-fps').getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('#skip-light-years').getAttribute('aria-checked'),'true')
    assert.deepEqual(await page.locator('.classic-time').allTextContents(),['28:53','34:20','40:58','49:22','60:06','69:34','84:24','96:50'])
    await click('.stop.centauri')
    await page.waitForFunction(()=>astra.state.time>800&&astra.state.audio)
    assert.ok(await page.locator('#crossing-prompt').isHidden())
    await click('#skip-light-years')
    await click('#settings')
    await click('#show-fps')
    await click('#background-playback')
    await page.reload({timeout:45000})
    await ready(page)
    assert.equal(await background.getAttribute('aria-checked'),'false')
    assert.ok(await page.locator('#fps').isHidden())
    assert.equal(await page.locator('#show-fps').getAttribute('aria-pressed'),'false')
    assert.equal((await state()).skipLong,false)
    await language('zh')
    await choose('en')
    assert.equal(await stored(),'en')
    if(site){
      assert.equal((await page.goto(url+'missing/page')).status(),404)
      assert.equal(await value('h1'),'Page not found')
    }
  }
  await page.close()
  const limited=await makePage('zh-TW',true)
  await language('zh',limited)
  await checkStations(limited)
  await limited.click('#settings')
  const ephemeral=limited.getByRole('switch',{name:'后台播放'})
  assert.equal(await ephemeral.getAttribute('aria-checked'),'false')
  await ephemeral.click()
  await limited.click('#language')
  await limited.click('[data-language="en"]')
  await limited.click('#settings')
  assert.equal(await limited.getByRole('switch',{name:'Background playback'}).getAttribute('aria-checked'),'true')
  await language('en',limited)
  // First playback can be a deep seek into the embedded score. Verify
  // that the decoder keeps playing past the cue in a fresh document.
  await limited.keyboard.press('Escape')
  assert.ok(await limited.locator('#fps').isHidden())
  await limited.keyboard.press('p')
  assert.ok(await limited.locator('#fps').isVisible())
  await limited.keyboard.press('p')
  assert.ok(await limited.locator('#fps').isHidden())
  assert.equal(await limited.evaluate(()=>astra.state.skipLong),false)
  await limited.click('#skip-light-years')
  assert.equal(await limited.evaluate(()=>astra.state.skipLong),true)
  await limited.click('#skip-light-years')
  assert.equal(await limited.evaluate(()=>astra.state.skipLong),false)
  const classic=limited.locator('[data-classic="cygnus"]')
  const start=Number(await classic.getAttribute('data-start'))
  if(mobile)await classic.tap()
  else await classic.click()
  await limited.waitForFunction(t=>astra.state.audio&&astra.state.playing&&astra.state.audioTime>t+1&&
    Math.abs(astra.state.time-astra.state.audioTime)<.25,start)
  assert.equal(await limited.locator('#name').textContent(),'To Cygnus X-1')
  await limited.close()
  assert.deepEqual(errors,[])
  console.log(engine,mobile?'mobile':'desktop',site?'Pages':'offline','passed. Two languages,',chapters.length,'chapters,',titleTracks.flatMap(t=>t.cues).length,'captions,',flightPlan.length,'legs,',readings.length,'readings,',greetings.length,'greetings, credits, playback continuity and storage.')
}finally{
  if(errors.length)console.error(errors.slice(0,4))
  await browser.close()
  site?.close()
  await rm(dir,{force:true,recursive:true})
}
