import './style.css'
import { isCentre } from './galacticReadings'
import { Stage } from './stage'
import { flightQuestion,layout,qualityOptions,showSkipping,translateInterface,updateEncounterEntry } from './interface'
import { frameRateDisplay } from './frameRate'
import { playerPoint,resizeViewport,viewport,type Orientation } from './viewport'
import { setupRouteScroll } from './routeScroll'
import { initialLanguage,rememberLanguage,type Language } from './language'
import { messages } from './messages'
import { icon } from './icons'
import { observationAt, observationDisplay } from './observations'
import { altitudeKm, liftoff } from './ascent'
import { asset } from './files'
import { chapters, chapterAt, chapterLabel, chapterTitle, shotHeading, cueText, duration, stamp, two, titleTracks, titleAt } from './mission'
import { Soundtrack } from './sound'
import { navigationDisplay,paintNavigation } from './navigation'
import { flightPlan, orbitStart } from './voyage'
import { advanceWithSkips,centauriDeparture,initialSkipping,rememberSkipping,skipCrossing,skipInvitation } from './approach'
import { clamp, mix } from './math'

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as E
const all=(selector:string)=>Array.from(document.querySelectorAll<HTMLElement>(selector))
let language=initialLanguage(),copy=messages[language]
const ui=el('overlay')
ui.innerHTML=layout()
translateInterface(ui,language,0)
const slider=el<HTMLInputElement>('scrub')
const timeline=slider.parentElement!
const controls=timeline.parentElement!
const volume=el<HTMLInputElement>('volume')
const drawer=el<HTMLDialogElement>('chapters')
const info=el<HTMLDialogElement>('credits')
const crossingPrompt=el<HTMLDialogElement>('crossing-prompt')
const flightPrompt=el('flight-prompt')
const canvas=el<HTMLCanvasElement>('scene')
const titleSpace={top:.08,bottom:.45}
const fps=el('fps')
const displayFPS=frameRateDisplay(el('fps-value'))
const fpsKey='astra.showFPS'
const backgroundKey='astra.backgroundPlayback'
let backgroundEnabled=false
try{backgroundEnabled=localStorage.getItem(backgroundKey)==='true'}catch{}
const backgroundSwitch=el('background-playback')
backgroundSwitch.setAttribute('aria-checked',String(backgroundEnabled))
function showFPS(enabled:boolean){
  fps.hidden=!enabled
  el('show-fps').setAttribute('aria-pressed',String(enabled))
  displayFPS()
}
try{showFPS(localStorage.getItem(fpsKey)==='true')}catch{showFPS(false)}
function toggleFPS(){
  showFPS(fps.hidden)
  // Private windows and local files may only allow an in-memory choice.
  try{localStorage.setItem(fpsKey,String(!fps.hidden))}catch{}
  wake()
}
const displayNavigation=navigationDisplay(el<HTMLCanvasElement>('navigation'),el<HTMLCanvasElement>('star-chart'))
const observation=el('observation')
const soundtrack=new Soundtrack(audioError)
const displayObservation=observationDisplay(observation,()=>soundtrack.announce())
let showNavigation=true,navDrawn=false
function drawNavigation(advancedFrom=time){
  navDrawn=displayNavigation(time,showNavigation&&active==='flight',language)
  displayObservation(time,showNavigation&&active==='flight'&&!navDrawn,playing&&!scrubbing&&showNavigation,language,advancedFrom)
}
function toggleNavigation(){
  showNavigation=!showNavigation
  if(!showNavigation)soundtrack.stopSignal()
  el('show-navigation').setAttribute('aria-pressed',String(showNavigation))
  if(active==='flight')progress()
  drawNavigation();wake()
}
const busy=el('busy')
const busyText=busy.querySelector<HTMLElement>('[data-copy]')!
let bufferingSince=0,retryScore=false
const modalOpen=()=>drawer.open||info.open||crossingPrompt.open
const query=new URLSearchParams(location.search)
const still=query.has('still')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let stage:Stage
let active:'title'|'flight'|'end'='title'
let time=0,rate=1,playing=false,cc=true,waiting=false
let current=-1,lastTime='',lastPreload=-15,lastActivity=0,prevFrame=0,titleTime=0
let pointerX=0,pointerY=0,px=0,py=0
let drawing=false,scrubbing=false,resumeAfterDrag=false,ready=false
let serial=0,token=0,buttonGesture=0
let keyboardNav=false,dragPointer=-1,previewTimer=0
let locked=false
let skipEnter=false
let skipLong=initialSkipping(),offeredSkipping=false,resumeCrossing=false
let dismissedFlight:ReturnType<typeof skipInvitation>,visibleFlight:typeof dismissedFlight
let countdown=0
const playbackTime=(t:number)=>skipLong&&!scrubbing?skipCrossing(t):t
let popup:{trigger:HTMLElement,panel:HTMLElement}|null=null
let menuResume=false,visibleResume=false
let animationFrame=0,inBackground=false,backgroundAt=0,backgroundTimer=0
const canPlayHidden=()=>backgroundEnabled&&document.hidden&&!still
const labels=ui.querySelector<HTMLElement>('.titles')!
const lines=labels.querySelector<HTMLElement>('.caption-lines')!
let activeLine:HTMLElement|undefined
const curtain=ui.querySelector<HTMLElement>('.curtain')!
const button=(name:string,symbol:string,text:string)=>{
  const control=el(name)
  control.innerHTML=icon(symbol)
  control.title=text
  control.setAttribute('aria-label',text)
}
function fail(error:unknown){
  console.error(error)
  retryScore=false
  playing=false
  clearInterval(backgroundTimer)
  soundtrack.pause()
  busy.hidden=true
  el('boot').hidden=true
  el('error').hidden=false
  el('error').querySelector('strong')!.textContent=copy.error
  const loadError=import.meta.env.MODE==='cloudflare'?copy.interrupted:copy.incomplete
  el('error').querySelector('p')!.textContent=stage?loadError:copy.webgl
}
function audioError(error:unknown){
  play(false)
  // A browser requiring a fresh gesture can resume via the play control.
  if(error instanceof DOMException&&error.name==='NotAllowedError')return
  console.warn(error)
  retryScore=true
  busy.hidden=true
  const panel=el('error')
  panel.querySelector('strong')!.textContent=copy.scoreError
  panel.querySelector('p')!.textContent=copy.scoreRetry
  panel.hidden=false
  el('reload').focus()
}
function wake(){
  lastActivity=performance.now()
  ui.classList.remove('idle')
  document.body.classList.remove('clean')
}
function dismiss(){
  if(popup){
    const {trigger,panel}=popup
    if(keyboardNav&&panel.contains(document.activeElement))trigger.focus({preventScroll:true})
    panel.hidden=true
    trigger.setAttribute('aria-expanded','false')
    popup=null
  }
  wake()
}
function lockControls(value:boolean){
  if(scrubbing||active!=='flight')return
  dismiss()
  locked=value
  ui.classList.toggle('locked',locked)
  controls.inert=locked
  button('lock',locked?'unlock':'lock',locked?copy.unlock:copy.lock)
  el('lock').setAttribute('aria-pressed',String(locked))
}
function setupPopup(id:string){
  const trigger=el(id),panel=el(id+'-panel')
  trigger.setAttribute('aria-controls',panel.id)
  trigger.setAttribute('aria-expanded','false')
  link(id,()=>{
    const open=panel.hidden
    dismiss()
    if(open){
      popup={trigger,panel}
      panel.hidden=false
      trigger.setAttribute('aria-expanded','true')
    }
  })
}
function subtitles(show:boolean){
  cc=show
  for(const k of ['show-captions','subtitles'])el(k).setAttribute('aria-pressed',String(cc))
  button('subtitles',cc?'captions':'captionsOff',cc?copy.captionsOff:copy.captionsOn)
  labels.classList.toggle('off',!cc)
  wake()
}
function mode(value:typeof active){
  if(locked&&value!=='flight')lockControls(false)
  dismiss()
  active=value
  dismissedFlight=visibleFlight=undefined
  flightPrompt.hidden=true
  ui.dataset.mode=active
  if(value!=='flight')drawNavigation()
  el<HTMLButtonElement>('home').disabled=active==='title'
  current=-1
  lastTime=''
  wake()
}
function progress(){
  updateFlightPrompt()
  const fraction=time/duration*100+'%'
  el('fill').style.width=el('cursor').style.left=fraction
  if(!scrubbing)slider.value=String(time)
  const stampNow=stamp(time)
  const index=chapterAt(time)
  const chapter=shotHeading(chapters[index],time)
  const name=chapterTitle(chapter,language)
  const segmentName=two(index+1)+'　/　'+(language==='zh'?chapter.english:two(chapters.length))
  if(stampNow!==lastTime||index!==current){
    lastTime=stampNow
    el('time').textContent=stampNow
    slider.setAttribute('aria-valuetext',name+' '+stampNow)
  }
  if(index!==current||labels.dataset.chapter!==chapter.id){
    el('name').textContent=name
    el('segment').textContent=segmentName
    labels.dataset.chapter=chapter.id
    labels.parentElement!.classList.toggle('galactic',isCentre(chapter.id)||chapter.id==='onward')
    // Reserve the same space for every line in this chapter, including
    // wrapped lines on phones. No layout reads on the animation loop.
    lines.replaceChildren(...titleTracks[index].cues.map(cue=>{
      const span=document.createElement('span')
      span.textContent=cueText(cue,language)
      return span
    }))
    current=index
  }
  labels.classList.toggle('with-observation',showNavigation&&!!observationAt(chapter.start))
  labels.classList.toggle('with-range',showNavigation&&chapter.id==='belt')
  const {cue,title,line}=titleAt(index,time,showNavigation,reduced||still||scrubbing||!playing)
  const nextLine=lines.children[cue] as HTMLElement
  if(activeLine!==nextLine){
    activeLine?.removeAttribute('id')
    activeLine=nextLine
    activeLine.id='caption'
  }
  labels.style.opacity=String(title)
  lines.style.opacity=String(line)
  if(time<orbitStart){
    let detail=''
    if(time<10){
      const clock=time<liftoff?Math.ceil(liftoff-time):Math.floor(time-liftoff)
      detail='　·　T'+(time<liftoff?'−':'+')+'00:'+two(clock)
    }else if(showNavigation){
      const km=altitudeKm(time)
      detail='　·　ALT '+(km<1?Math.floor(km*1000)+' M':km.toFixed(1)+' KM')
    }
    const segment=segmentName+detail
    if(el('segment').textContent!==segment)el('segment').textContent=segment
  }
}
function setPlayback(on:boolean){
  displayFPS()
  // A fade into the flight can finish after the tab has already been hidden.
  if(on&&document.hidden&&!backgroundEnabled&&!still){
    visibleResume=true
    on=false
  }
  playing=on
  if(!on)clearInterval(backgroundTimer)
  wake()
  button('play',playing?'pause':'play',playing?copy.pause:copy.resume)
}
function play(on:boolean){
  setPlayback(on)
  if(!on&&active==='flight'&&!document.hidden)drawNavigation()
  if(on&&canPlayHidden())startBackground(true)
  else if(on&&!waiting&&!scrubbing&&!document.hidden)soundtrack.play(time,rate)
  else soundtrack.pause()
  prevFrame=performance.now()
}
function draw(advancedFrom=time){
  if(!ready||waiting||(!still&&document.hidden))return
  drawing=false
  if(active==='title')stage.title(titleTime,px,py,titleSpace)
  else stage.fly(time)
  drawNavigation(advancedFrom)
}
function hintLoad(){
  if(Math.abs(time-lastPreload)<3)return
  lastPreload=time
  stage.journey.prune(time)
  stage.journey.prepare(time,21).catch(fail)
}
function sceneReady(t:number){
  return stage.journey.ready(t)&&(t>=orbitStart||stage.launchReady)
}
async function loadAt(t:number,followClock=false){
  if(inBackground||canPlayHidden()){
    startBackground(true)
    return
  }
  const req=++serial
  if(!sceneReady(t)){
    waiting=true
    if(!followClock)soundtrack.pause()
    busyText.dataset.copy='loading'
    busyText.textContent=copy.loading
    const waitId=window.setTimeout(()=>{if(waiting&&req===serial)busy.hidden=false},180)
    try{
      // On return the flight may already be in a different scene. Keep the
      // music going while its assets load, then draw from the live clock.
      do{
        if(t<orbitStart)await stage.loadLaunch()
        else await stage.journey.prepare(t)
        if(req!==serial||!followClock||!playing||scrubbing)break
        syncBackgroundTime()
        if(req!==serial)return
        if(active==='flight')progress()
        t=time
      }while(!sceneReady(t))
    }catch(e){if(req===serial)fail(e);return}
    finally{clearTimeout(waitId)}
  }
  if(req!==serial)return
  waiting=false
  busy.hidden=true
  // Show the exact seek position before advancing the camera and range.
  prevFrame=0
  drawing=true
  if(!scrubbing)hintLoad()
  if(playing&&!scrubbing&&!document.hidden&&(!followClock||!soundtrack.requested))soundtrack.play(time,rate)
  if(still)draw()
}
function setSkipping(enabled:boolean){
  skipLong=enabled
  rememberSkipping(enabled)
  showSkipping(ui,enabled)
}
function offerSkipping(t:number){
  return !skipLong&&!offeredSkipping&&!scrubbing&&!still&&t>=centauriDeparture.start&&t<=centauriDeparture.chartStart
}
function answerCrossing(enabled:boolean){
  crossingPrompt.close()
  setSkipping(enabled)
  seek(time,resumeCrossing)
}
function updateFlightPrompt(){
  // A drag previews other legs without changing the answer on this one.
  if(!scrubbing&&dismissedFlight&&(time<dismissedFlight.start||time>=dismissedFlight.end))dismissedFlight=undefined
  const offer=still||scrubbing||crossingPrompt.open?undefined:skipInvitation(time,skipLong)
  if(!offer||offer===dismissedFlight){
    visibleFlight=undefined
    if(!flightPrompt.hidden)flightPrompt.hidden=true
    return
  }
  if(offer!==visibleFlight){
    visibleFlight=offer
    const question=offer.leg?flightQuestion(offer.leg,language):[copy.skipLaunch]
    el('flight-question').replaceChildren(...question)
    el('flight-event').textContent=offer.leg?copy.untilArrival:copy.untilRelease
    countdown=0
    flightPrompt.hidden=false
  }
  const seconds=Math.ceil(offer.end-time)
  if(countdown!==seconds){
    countdown=seconds
    const minutes=Math.floor(seconds/60),rest=seconds%60
    const min=language==='en'?' min':' 分',sec=language==='en'?' s':' 秒'
    el('flight-countdown').textContent=(minutes?minutes+min:'')+(minutes&&rest?' ':'')+(rest?rest+sec:'')
  }
}
function answerFlight(skip:boolean){
  const offer=skipInvitation(time,skipLong)
  if(!offer||offer!==visibleFlight||flightPrompt.hidden||modalOpen()||scrubbing)return
  dismissedFlight=offer
  visibleFlight=undefined
  flightPrompt.hidden=true
  if(skip)seek(offer.landing)
}
function seek(t:number,start=playing){
  displayFPS()
  soundtrack.stopSignal()
  if(active!=='flight')mode('flight')
  time=playbackTime(clamp(t,0,duration))
  if(offerSkipping(time)){
    offeredSkipping=true
    resumeCrossing=start
    start=false
    dismiss()
    crossingPrompt.showModal()
  }
  if(start!==playing){
    setPlayback(start)
    if(!start)soundtrack.pause()
  }
  progress()
  wake()
  window.clearTimeout(previewTimer)
  // Fast scrubs can cross twenty planets in a second. Only start decoding a
  // new set of maps if the pointer lingers, or after it has been released.
  if(scrubbing&&!stage.journey.ready(time)){
    ++serial
    waiting=true
    busy.hidden=true
    previewTimer=window.setTimeout(()=>void loadAt(time),84)
    return
  }
  void loadAt(time)
}
function toggle(){
  if(!ready||modalOpen()||scrubbing)return
  if(active==='flight'&&time<duration)play(!playing)
  else begin(0)
}
function transition(swap:()=>void){
  const n=++token
  curtain.classList.add('down')
  const cut=()=>{
    if(token!==n)return
    swap()
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(token===n)curtain.classList.remove('down')}))
  }
  if(reduced||still)cut()
  else window.setTimeout(cut,280)
}
function begin(t:number){
  if(!ready||crossingPrompt.open)return
  if(active!=='flight'||t===0)offeredSkipping=false
  if(modalOpen()){
    menuResume=false
    drawer.close()
    info.close()
  }
  dismiss()
  soundtrack.unlock(playbackTime(t))
  if(active==='flight'){
    seek(t,true)
    return
  }
  transition(()=>{mode('flight');seek(t,true)})
}
function home(){
  play(false)
  transition(()=>{
    ++serial
    waiting=false;busy.hidden=true
    mode('title')
    time=titleTime=0
    stage.journey.prune(0)
    drawing=true
  })
}
function jump(n:number){
  if(active!=='flight')return
  const i=chapterAt(time)
  if(n<0&&i===0){seek(0);return}
  if(i+n===chapters.length){seek(duration);return}
  seek(chapters[i+n].start)
}
function showRouteList(byLeg:boolean){
  const point=active==='title'?0:time
  if(!byLeg)updateEncounterEntry(point,language)
  el('leg-list').hidden=!byLeg
  el('chapter-list').hidden=byLeg
  el('by-leg').setAttribute('aria-pressed',String(byLeg))
  el('by-chapter').setAttribute('aria-pressed',String(!byLeg))
  const entries=all(byLeg?'.crossing':'.entry')
  const index=byLeg?flightPlan.findIndex(l=>point>=l.start&&point<=l.end):chapterAt(point)
  entries.forEach((entry,k)=>entry.setAttribute('aria-current',String(k===index)))
  const nearest=index>=0?index:flightPlan.findIndex(l=>point<l.start)
  entries[nearest<0?entries.length-1:nearest].scrollIntoView({block:'center'})
}
function showDialog(d:HTMLDialogElement){
  dismiss()
  if(d===info)el<HTMLDetailsElement>('encounter-notes').open=false
  menuResume=playing
  if(menuResume)play(false)
  d.showModal()
  if(d===drawer)showRouteList(!el('leg-list').hidden)
}
function showAudioState(){
  const audio=soundtrack.audio
  const muted=soundtrack.silent
  volume.value=muted?'0':String(Math.round(audio.volume*100))
  el('level').textContent=volume.value+'%'
  button('sound',muted?'mute':'sound',muted?copy.unmute:copy.mute)
  el('sound').setAttribute('aria-pressed',String(!muted))
}
function adjustAudio(){
  showAudioState()
  const audio=soundtrack.audio
  if(import.meta.env.MODE==='cloudflare'&&(audio.muted||!audio.volume))soundtrack.pause()
  if(active==='flight'&&playing&&!audio.muted&&audio.volume&&audio.paused&&!waiting&&!scrubbing&&!document.hidden)soundtrack.play(time,rate)
}
function mute(){
  const audio=soundtrack.audio
  if(audio.volume===0){audio.volume=.72;audio.muted=false}
  else audio.muted=!audio.muted
  adjustAudio()
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{
    el('fullscreen').hidden=true
  }
}
function showFullscreenState(){
  const f=!!document.fullscreenElement
  button('fullscreen',f?'shrink':'full',f?copy.exitFullscreen:copy.fullscreen)
}
function showOrientation(){
  const on=viewport.mode!=='auto',control=el('landscape')
  const label=on?copy.unlockLandscape:copy.lockLandscape
  control.title=label
  control.setAttribute('aria-label',label)
  control.setAttribute('aria-pressed',String(on))
  for(const b of all('[data-orientation]')){
    b.setAttribute('aria-pressed',String(b.dataset.orientation===viewport.mode))
  }
}
function resizePlayer(){
  if(!stage)return
  displayFPS()
  stage.cinema.resize()
  drawing=true
  if(still)draw()
}
function resize(){
  resizeViewport()
  resizePlayer()
}
function chooseOrientation(mode:Orientation){
  if(scrubbing)return
  resizeViewport(mode)
  showOrientation()
  dismiss()
  resizePlayer()
}
function chooseLanguage(value:Language){
  rememberLanguage(value)
  if(language===value)return
  language=value
  copy=messages[language]
  translateInterface(ui,language,active==='title'?0:time)
  // Repaint the current cue even when paused. Do not seek, recreate the
  // audio graph or replay a notification when its label changes.
  showAudioState()
  showFullscreenState()
  showOrientation()
  subtitles(cc)
  button('play',playing?'pause':'play',playing?copy.pause:copy.resume)
  el('hover-time').textContent=''
  visibleFlight=undefined
  current=-1
  if(active==='flight'){
    progress()
    drawNavigation()
  }
}
function link(id:string,fn:()=>void){
  el(id).addEventListener('click',fn)
}
function setup(){
  resizeViewport()
  const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches
  el('landscape').hidden=el('orientation-options').hidden=!touch
  showOrientation()
  link('landscape',()=>chooseOrientation(viewport.mode==='auto'?'landscape':'auto'))
  for(const b of all('[data-orientation]')){
    b.onclick=()=>chooseOrientation(b.dataset.orientation as Orientation)
  }
  // Size from the actual player, including the device safe area. Reading
  // offsets here avoids any layout measurement on the animation loop.
  const mast=ui.querySelector<HTMLElement>('.mast')!
  const introCopy=ui.querySelector<HTMLElement>('.copy')!
  const insets=new ResizeObserver(()=>{
    const edge=controls.offsetHeight-timeline.offsetTop-.5*timeline.offsetHeight
    const mastBottom=mast.offsetTop+mast.offsetHeight
    ui.style.setProperty('--controls-edge',Math.ceil(edge)+'px')
    ui.style.setProperty('--mast-edge',mastBottom+'px')
    titleSpace.top=mastBottom/viewport.height
    titleSpace.bottom=introCopy.offsetTop/viewport.height
    if(active==='title')drawing=true
  })
  for(const panel of [ui,mast,controls,introCopy])insets.observe(panel)

  mode('title')
  subtitles(true)
  adjustAudio()
  link('reload',()=>{
    if(!retryScore){location.reload();return}
    retryScore=false
    el('error').hidden=true
    play(true)
  })
  link('begin',()=>begin(0))
  link('again',()=>begin(0))
  link('return',home)
  link('home',home)
  link('play',toggle)
  link('prev',()=>jump(-1));link('next',()=>jump(1))
  link('sound',mute)
  showSkipping(ui,skipLong)
  link('flight-yes',()=>answerFlight(true))
  link('flight-no',()=>answerFlight(false))
  link('crossing-yes',()=>answerCrossing(true))
  link('crossing-no',()=>answerCrossing(false))
  crossingPrompt.addEventListener('cancel',event=>{
    event.preventDefault()
    answerCrossing(false)
  })
  link('skip-light-years',()=>{
    setSkipping(!skipLong)
    if(active==='flight'&&playbackTime(time)!==time)seek(time)
  })
  el('lock').setAttribute('aria-pressed','false')
  el('lock').addEventListener('click',event=>{
    lockControls(!locked)
    // Pointer focus could make Space activate the button again. Keyboard
    // and assistive activation (detail 0) should retain the focus target.
    if(event.detail>0)el('lock').blur()
  })
  for(const id of ['language','settings','speed','quality'])setupPopup(id)
  link('routes',()=>showDialog(drawer))
  link('playlist',()=>showDialog(drawer))
  setupRouteScroll(drawer)
  link('by-chapter',()=>showRouteList(false))
  link('by-leg',()=>showRouteList(true))
  link('dismiss',()=>drawer.close())
  link('about',()=>showDialog(info))
  link('dismiss-info',()=>info.close())
  link('acknowledgements',()=>{
    const a=document.createElement('a')
    a.href=asset(language==='en'?'credits/Astra-en.txt':'credits/Astra.txt')
    a.download=copy.filename
    a.click()
  })
  link('subtitles',()=>subtitles(!cc))
  link('show-captions',()=>subtitles(!cc))
  link('show-navigation',toggleNavigation)
  link('show-fps',toggleFPS)
  link('background-playback',()=>{
    backgroundEnabled=!backgroundEnabled
    backgroundSwitch.setAttribute('aria-checked',String(backgroundEnabled))
    try{localStorage.setItem(backgroundKey,String(backgroundEnabled))}catch{}
    wake()
  })
  if(!document.fullscreenEnabled)el('fullscreen').hidden=true
  link('fullscreen',()=>void full())
  document.addEventListener('fullscreenchange',()=>{
    showFullscreenState()
    wake()
  })
  volume.addEventListener('input',()=>{
    const a=soundtrack.audio
    a.volume=Number(volume.value)/100;a.muted=!a.volume;adjustAudio()
  })
  all('[data-language]').forEach(b=>b.onclick=()=>{
    chooseLanguage(b.dataset.language as Language)
    dismiss()
  })
  all('[data-quality]').forEach(b=>b.onclick=()=>{
    stage.cinema.quality=Number(b.dataset.quality)
    const key=qualityOptions[stage.cinema.quality]
    el('quality-value').dataset.copy=key
    el('quality-value').textContent=copy[key]
    all('[data-quality]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
    dismiss()
    resizePlayer()
  })
  all('[data-rate]').forEach(b=>b.onclick=()=>{
    rate=Number(b.dataset.rate)
    el('speed').textContent=rate+'×'
    all('[data-rate]').forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
    soundtrack.audio.playbackRate=rate
    dismiss()
  })
  all('[data-to]').forEach(b=>b.onclick=()=>begin(chapters[Number(b.dataset.to)].start))
  all('[data-classic]').forEach(b=>b.onclick=()=>begin(Number(b.dataset.start)))
  all('[data-leg]').forEach(b=>b.onclick=()=>begin(flightPlan[Number(b.dataset.leg)].start))
  for(const d of [drawer,info]){
    d.addEventListener('close',()=>{
      wake()
      if(menuResume){menuResume=false;play(true)}
    })
    d.addEventListener('click',e=>{
      const b=d.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()
    })
  }
  document.addEventListener('pointerdown',e=>{
    keyboardNav=false
    if(popup&&e.target instanceof Node&&!popup.panel.contains(e.target)&&!popup.trigger.contains(e.target)){
      dismiss();buttonGesture=performance.now()
    }
    wake()
  })
  document.addEventListener('pointermove',e=>{
    wake()
    if(!reduced&&active==='title'&&e.pointerType!=='touch'){
      const point=playerPoint(e)
      pointerX=point.x/viewport.width-.5
      pointerY=.5-point.y/viewport.height
    }
  })
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&ui.classList.contains('idle'))buttonGesture=performance.now()
  })
  canvas.addEventListener('click',()=>{
    if(!locked&&active==='flight'&&performance.now()-buttonGesture>360)toggle()
  })
  const position=(e:PointerEvent)=>{
    const b=slider.getBoundingClientRect(),{turn}=viewport
    const x=turn===1?e.clientY-b.top:turn===2?b.right-e.clientX:turn===3?b.bottom-e.clientY:e.clientX-b.left
    const width=turn%2?b.height:b.width
    return {x,width,t:clamp(x/width,0,1)*duration}
  }
  const dragTo=(t:number)=>{
    slider.value=String(t)
    seek(+slider.value)
  }
  // Pointer positions are measured against the full painted track. WebKit's
  // native touch slider measures from the centre of an invisible thumb.
  // Keep the input for keyboard and assistive technology, and drag its track.
  timeline.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||scrubbing)return
    e.preventDefault()
    dragPointer=e.pointerId
    scrubbing=true;resumeAfterDrag=playing
    slider.focus({preventScroll:true})
    timeline.setPointerCapture(e.pointerId)
    soundtrack.pause()
    timeline.classList.add('drag')
    const pos=position(e)
    hoverPreview(pos)
    dragTo(pos.t)
  })
  slider.addEventListener('input',()=>{if(!scrubbing)seek(+slider.value)})
  const finishDrag=(e:PointerEvent)=>{
    if(!scrubbing||dragPointer!==e.pointerId)return
    if(e.type==='pointerup')slider.value=String(position(e).t)
    scrubbing=false
    dragPointer=-1
    timeline.classList.remove('drag')
    seek(+slider.value,resumeAfterDrag)
  }
  timeline.addEventListener('pointerup',finishDrag)
  timeline.addEventListener('pointercancel',finishDrag)
  timeline.addEventListener('lostpointercapture',finishDrag)
  function hoverPreview({x,width,t}:ReturnType<typeof position>){
    const preview=el('hover-time')
    const name=chapterTitle(chapterLabel(chapters[chapterAt(t)],time),language)
    preview.textContent=name+'   '+stamp(t)
    const half=preview.offsetWidth/2
    preview.style.left=clamp(x,half,width-half)+'px'
  }
  timeline.addEventListener('pointermove',e=>{
    const pos=position(e)
    if(scrubbing&&e.pointerId===dragPointer)dragTo(pos.t)
    hoverPreview(pos)
  })
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||!ready||retryScore)return
    const key=e.key.toLowerCase()
    if(key==='tab'){keyboardNav=true;wake()}
    if(key==='enter'&&!e.shiftKey&&!e.isComposing){
      // Claim the full keystroke, including repeats after the prompt
      // closes. Never also activate a focused play or unlock button.
      if(!e.repeat)skipEnter=crossingPrompt.open||!!visibleFlight&&!popup&&!modalOpen()
      if(skipEnter){
        e.preventDefault()
        if(e.repeat)return
        if(crossingPrompt.open)answerCrossing(true)
        else answerFlight(true)
        return
      }
    }
    if(crossingPrompt.open)return
    if(locked){
      // Keep normal button activation, but block playback shortcuts.
      if(key==='escape')lockControls(false)
      return
    }
    if(modalOpen()){
      if(key==='l'&&drawer.open)drawer.close()
      return
    }
    const hit=e.target as HTMLElement
    if(key==='escape'){dismiss();return}
    if(hit===volume&&(key.startsWith('arrow')||key==='home'||key==='end'))return
    if((key==='enter'||(key===' '&&keyboardNav))&&hit instanceof HTMLButtonElement)return
    // Mobile Chromium can synthesise a second click on Space keyup after a
    // tap. Release pointer focus while keeping keyboard navigation intact.
    if(key===' '&&hit instanceof HTMLButtonElement)hit.blur()
    switch(key){
      case ' ':case 'k':toggle();break
      case 'm':mute();break
      case 'f':void full();break
      case 'c':subtitles(!cc);break
      case 'd':toggleNavigation();break
      case 'p':if(!e.repeat)toggleFPS();break
      case 'l':showDialog(drawer);break
      case '[':jump(-1);break
      case ']':jump(1);break
      case 'arrowleft':if(active==='flight')seek(time-5);break
      case 'arrowright':if(active==='flight')seek(time+5);break
      case 'home':if(active==='flight')seek(0);break
      case 'end':if(active==='flight')seek(duration);break
      default:return
    }
    e.preventDefault()
    wake()
  })
  window.addEventListener('resize',resize)
  screen.orientation?.addEventListener?.('change',resize)
  if('orientation' in window)window.addEventListener('orientationchange',resize)
  document.addEventListener('visibilitychange',visibilityChanged)
  const audio=soundtrack.audio
  audio.addEventListener('timeupdate',advanceBackground)
  audio.addEventListener('ended',advanceBackground)
  audio.addEventListener('pause',()=>{
    // A pause from the system's media controls also pauses the flight.
    if(inBackground&&playing&&!scrubbing&&audio.paused&&!audio.ended&&!audio.error&&!soundtrack.silent&&!soundtrack.buffering){
      advanceBackground()
      play(false)
    }
  })
  audio.addEventListener('play',()=>{
    // A system Play action after a media pause must resume both clocks.
    if(!canPlayHidden()||playing||audio.paused)return
    if(active==='flight'&&!scrubbing&&!modalOpen()&&!retryScore)play(true)
    else soundtrack.pause()
  })
}

// The media element keeps its decoder and position. In particular, hiding a
// tab must not seek back to the last rendered frame or interrupt a greeting.
function startBackground(reposition:boolean){
  inBackground=true
  ++serial // an unfinished scene load must not restart the soundtrack
  waiting=false
  busy.hidden=true
  soundtrack.stopSignal()
  clearInterval(backgroundTimer)
  if(!playing||scrubbing)return
  backgroundAt=performance.now()
  if(soundtrack.silent){
    soundtrack.pause()
    // With no media events, a throttled timer is enough. Never count ticks.
    backgroundTimer=window.setInterval(advanceBackground,1000)
  }else if(reposition)soundtrack.play(time,rate)
}
function advanceBackground(){
  if(inBackground&&playing&&!scrubbing)syncBackgroundTime()
}
function syncBackgroundTime(){
  const now=performance.now()
  const target=soundtrack.silent?time+(now-backgroundAt)*.001*rate:soundtrack.backgroundTime(time)
  backgroundAt=now
  if(target<=time)return
  // A delayed event can span the whole prompt window. Never answer for
  // the viewer or pass the mandatory stop while the screen is hidden.
  if(time<centauriDeparture.start&&target>=centauriDeparture.start&&offerSkipping(centauriDeparture.start)){
    seek(centauriDeparture.start)
    return
  }
  // Seek a playing score to the exact approach, just as in the foreground.
  // Only the silent clock has to reconstruct a possibly long gap in timers.
  const next=skipLong&&soundtrack.silent?advanceWithSkips(time,target):playbackTime(target)
  time=Math.min(next,duration)
  if(time>=duration){
    play(false)
    mode('end')
  }else if(next!==target&&!soundtrack.silent)soundtrack.play(time,rate)
}
function visibilityChanged(){
  displayFPS()
  cancelAnimationFrame(animationFrame)
  if(document.hidden){
    if(playing&&canPlayHidden())startBackground(waiting&&!soundtrack.requested)
    else if(playing){
      visibleResume=true
      play(false)
    }
    return
  }
  prevFrame=0
  if(inBackground){
    // Flush the gap since the last media event before showing any HUD or
    // loading textures. Only the scene at the current time is needed.
    advanceBackground()
    clearInterval(backgroundTimer)
    inBackground=false
    if(active==='flight')progress()
    drawing=true
    if(!sceneReady(time))void loadAt(time,true)
    else hintLoad()
  }else if(visibleResume&&!modalOpen())play(true)
  visibleResume=false
  if(ready&&!still)animationFrame=requestAnimationFrame(tick)
}
function tick(now:number){
  const elapsed=prevFrame?clamp((now-prevFrame)*.001,0,.25):0
  const frameStart=time
  prevFrame=now
  const animatedTitle=active==='title'&&!reduced&&!modalOpen()
  if(animatedTitle){
    px=mix(px,pointerX,.052);py=mix(py,pointerY,.052)
    titleTime+=elapsed
    drawing=true
  }
  // Hold the shot during a cold audio seek or a network stall. Keep the
  // controls live, and never advance past a cue while the score is buffering.
  const buffering=playing&&!scrubbing&&!waiting&&soundtrack.buffering
  if(buffering){
    if(!bufferingSince)bufferingSince=now
    if(now-bufferingSince>300&&busy.hidden){
      busyText.dataset.copy='score'
      busyText.textContent=copy.score
      busy.hidden=false
    }
  }else if(bufferingSince){
    bufferingSince=0
    if(!waiting)busy.hidden=true
  }
  if(playing&&!scrubbing&&!waiting&&!buffering&&elapsed>0){
    // If a delayed frame crosses an asset boundary, resume from the new
    // media position after loading, not the last frame drawn before it.
    time=Math.min(duration,time+soundtrack.step(time,elapsed,rate))
    const destination=playbackTime(time)
    if(offerSkipping(time)){
      // Hold the exact departure frame, including at high playback rates.
      seek(centauriDeparture.start)
    }else if(destination!==time){
      // Route through the same seek as releasing the progress bar,
      // even when the destination scene is already resident.
      seek(destination)
    }else if(time>=orbitStart&&!stage.journey.ready(time)){
      void loadAt(time)
    }else{
      if(time>=duration){
        play(false)
        mode('end')
      }else{
        progress()
        hintLoad()
        if(!popup&&now-lastActivity>3450){
          ui.classList.add('idle')
          document.body.classList.add('clean')
        }
      }
      drawing=true
    }
  }
  const render=drawing&&!waiting
  if(render){
    stage.cinema.tune(elapsed)
    draw(frameStart)
  }
  if(!fps.hidden){
    const moving=animatedTitle||playing&&!scrubbing&&!buffering
    displayFPS(render&&moving&&!document.hidden?now:undefined)
  }
  animationFrame=requestAnimationFrame(tick)
}
async function init(){
  setup()
  stage=new Stage(canvas)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL context lost'))})
  await stage.ready
  ready=true
  draw()
  el('boot').classList.add('out')
  if(!still&&!document.hidden)animationFrame=requestAnimationFrame(tick)
  await Promise.all([stage.earth.sharpen(stage.cinema.renderer),stage.loadLaunch()])
  drawing=true
  if(still)draw()
  if(import.meta.env.DEV||query.has('qa')){
    Object.assign(window,{stage,loaded:true,astra:{
      get state(){return {active,time,playing,waiting:waiting||soundtrack.buffering,rate,cc,ready,showNavigation,navDrawn,language,locked,skipLong,audio:!soundtrack.audio.paused,audioTime:soundtrack.currentTime}},
      seek,begin,toggle,home,play,paintNavigation,
      async frame(t:number){
        play(false);mode('flight');time=t;await loadAt(t);progress();draw()
      }
    }})
  }
}
void init().catch(fail)
