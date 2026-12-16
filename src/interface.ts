import {asset} from './files'
import {icon,logo} from './icons'
import {messages,type Message} from './messages'
import type {Language} from './language'
import {missionNotes} from './missionNotes'
import {chapters,chapterLabel,chapterTitle,route,duration,stamp,two,type Chapter} from './mission'
import {boundaryAU,flightPlan,siteNames} from './voyage'
import {targetNames} from './centauri'
import {galacticClassicStart,archesClassicStart,casClassicStart,crabClassicStart,redClassicStart,cygnusClassicStart,eagleClassicStart,wrClassicStart} from './approach'
import {referenceDate} from './epoch'
import {lengthText,lightText} from './navigation'

function planet(id:string):string{
  if(['launch','separation','deployment'].includes(id))id='earth'
  if(id==='kuiper')id='arrokoth'
  if(id==='lookback')id='sun'
  if(id==='hde')return '<span class="hde-icon" aria-hidden="true">'+planet('sun')+'</span>'
  if(id==='toArches'||id.startsWith('arches'))return `<svg class="arches-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g fill="#648eff"><circle cx="28" cy="27" r="22" opacity=".11"/><circle cx="28" cy="27" r="15" opacity=".22"/><circle cx="27" cy="25" r="9" opacity=".42"/></g>
    <path fill="none" stroke="#a4ceff" stroke-width="2.3" stroke-linecap="round" d="M9 20h0m8-11h0m13 3h0m14 10h0M6 34h0m13 9h0m7-9h0m11-16h0m10 15h0M29 47h0m6-16h0m-16-3h0m11-9h0m-9 3h0m11 3h0"/>
    <path fill="#ffbc71" d="m13 27 1.2 4.8L19 33l-4.8 1.2L13 39l-1.2-4.8L7 33l4.8-1.2Z"/>
    <path fill="#eaf6ff" d="m26 14 1.7 10.3L38 26l-10.3 1.7L26 38l-1.7-10.3L14 26l10.3-1.7ZM39 30l1.3 6.7L47 38l-6.7 1.3L39 46l-1.3-6.7L31 38l6.7-1.3ZM18 12l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
  </svg>`
  if(id==='toWR104'||id.startsWith('wr'))return `<svg class="pinwheel-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-20 28 28)" fill="none" stroke-linecap="round">
      <path d="M26 30C17 23 33 15 39 25S35 48 21 44C2 39 5 10 24 7S54 17 52 32" stroke="#c45941" stroke-width="6" opacity=".39"/>
      <path d="M26 30C17 23 33 15 39 25S35 48 21 44C2 39 5 10 24 7S54 17 52 32" stroke="#ffa357" stroke-width="2.7"/>
      <path d="M26 30C17 23 33 15 39 25S35 48 21 44" stroke="#ffe4a9" stroke-width="2.2"/>
      <path d="M3 26Q0 46 22 52Q46 57 52 32" stroke="#db6b50" stroke-width="2" opacity=".77"/>
      <circle cx="25.5" cy="28" r="3.5" fill="#fff4ca"/><circle cx="32" cy="29" r="2.1" fill="#a7e6ff"/>
    </g></svg>`
  if(id==='toEagle'||id.startsWith('eagle'))return `<svg class="eagle-icon" aria-hidden="true" viewBox="0 0 56 56">
    <circle cx="28" cy="28" r="25" fill="#194d65" opacity=".72"/>
    <path fill="#73d8ef" opacity=".38" d="M8 35 11 14 25 6 22 22 36 13 35 29 47 24 42 46 28 51 16 46Z"/>
    <g stroke-linecap="round" stroke-linejoin="round">
      <path fill="#693820" stroke="#ffd694" stroke-width="1.7" d="M8 39 13 21 12 16 20 12 22 8 25 16 21 19 18 32 25 34 29 22 33 18 36 21 34 32 40 31 43 26 46 29 41 45"/>
      <path fill="#361e26" stroke="#e28951" stroke-width="1.8" d="M11 43 13 31 16 28 22 30 21 33 26 37 30 34 32 26 34 41 39 35 41 45 32 50 23 51Z"/>
      <path fill="none" stroke="#ffdd96" d="M13 34 18 30 22 34 M32 29 29 35 31 41"/>
    </g>
    <path d="M40 4 41.4 10 48 11 41.4 12 40 18 38.8 12 32 11 38.8 10Z" fill="#e9fcff"/>
    <circle cx="29" cy="16" r="1.5" fill="#ffb762"/></svg>`
  if(id==='toCrab'||id.startsWith('crab'))return `<svg class="crab-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-27 28 28)" fill="none">
      <ellipse cx="28" cy="28" rx="25" ry="10.4" stroke="#8093f9" stroke-width="2.2" stroke-dasharray="43 5 15 4" opacity=".85"/>
      <ellipse cx="28" cy="28" rx="19.1" ry="7" stroke="#83e4fa" stroke-width="1.8"/>
      <path d="M28 28 Q31 16 28 4 M28 28 Q25 39 28 52" stroke="#a6cbff" stroke-width="2.7" stroke-linecap="round"/>
      <path d="M27 28 10 8 16 7 29 28 46 48 40 49Z" fill="#99e7ff"/>
    </g>
    <circle cx="28" cy="28" r="9" fill="#5eb1ff" opacity=".46"/>
    <circle cx="28" cy="28" r="5.3" fill="#e4faff"/></svg>`
  if(id==='toCassiopeia'||id.startsWith('cas')||id.startsWith('neutron'))return `<svg class="casa-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="M6 32Q1 23 10 16L9 12 19 10Q21 4 32 5L43 10 48 23Q55 35 43 42L38 49 30 48Q15 54 11 42Z" stroke="#6399cf" stroke-width="2.1" opacity=".75" fill="#2d486e" fill-opacity=".58"/>
      <path d="M8 16L14 18 20 14 25 8 31 12 36 10 42 17 46 23 41 32 45 37 36 38 35 44 26 45 25 49 19 42 14 42 8 30 14 25Z" stroke="#e6664e" stroke-width="4.4" opacity=".68"/>
      <path d="M7 19L14 18 21 12 24 17 32 14 37 18 39 14 45 26 42 34 38 33 31 45 25 44 20 37 14 40 10 31 M12 15L13 27 18 25 M24 14L31 22" stroke="#ffc487" stroke-width="1.9"/>
      <path d="M19 20L23 24 19 32 27 34 29 39 37 29 46 31 M21 42L18 37 15 32 14 36" stroke="#8aedeb" stroke-width="1.4"/>
    </g>
    <circle cx="27" cy="28" r="6.9" opacity=".31" fill="#59beff"/>
    <path fill="#d5f8ff" d="M27 19 28.6 26.7 37 28 28.5 29.4 27 36 25.5 29.5 17 28 25.6 26.7Z"/>
    <circle cx="27" cy="28" r="2.5" fill="#fff"/></svg>`
  if(id==='toCygnus'||id==='x1'||id.startsWith('cygnus'))return `<svg class="cygnus-icon" aria-hidden="true" viewBox="0 0 52 52">
    <g transform="rotate(-19 26 26)">
      <path d="M26 26 24 2 27 12 28 26 28 49 25 41Z" fill="#68c4ff" opacity=".86"/>
      <ellipse cx="26" cy="26" rx="25" ry="4.6" stroke="#ef874b" stroke-width="2.6" fill="#ffb958" fill-opacity=".36"/>
      <circle cx="26" cy="26" r="11.4" fill="#06070b" stroke="#de793c" stroke-width="3.7"/>
      <circle cx="26" cy="26" r="10.7" fill="none" stroke="#ffdc99" stroke-width="1.4"/>
      <path d="M2 26Q14 33 28 29T50 26Q29 36 2 26" fill="#fff1c2"/>
      <path d="M9 28Q12 12 27 14Q38 15 41 25" fill="none" stroke="#fff9d4" stroke-width="1.5"/>
    </g></svg>`
  if(id==='toBetelgeuse'||id.startsWith('betelgeuse'))return '<span class="orion-icon" aria-hidden="true"><i></i></span>'
  if(id==='toArcturus'||id==='arcturus')return '<span class="giant-icon" aria-hidden="true">'+planet('sun')+'</span>'
  if(id==='toSirius'||id.startsWith('sirius'))return '<span class="dog-star '+id+'" aria-hidden="true"><i></i><i></i></span>'
  if(id==='toBarnard'||id==='barnard'||id==='quartet')return '<span class="star-icon barnard">'+planet('sun')+'</span>'
  if(id.startsWith('barnard'))return '<img src="'+asset('planets/barnard-'+id.slice(-1).toLowerCase()+'.png')+'" alt="" draggable="false" />'
  if(id==='crossing'||id==='triad')return '<span class="triple" aria-hidden="true"><i></i><i></i><i></i></span>'
  if(['rigil','toliman','proxima'].includes(id))return '<span class="star-icon '+id+'">'+planet('sun')+'</span>'
  if(id==='proximaD'||id==='proximaB')return '<img src="'+asset('planets/proxima-'+id.slice(-1).toLowerCase()+'.png')+'" alt="" draggable="false" />'
  // Keep the central object out of the opening screen and chapter picker.
  if(id==='toGalactic')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-34 28 28)" stroke-linecap="round">
      <ellipse cx="28" cy="28" rx="29" ry="13" fill="#eda171" opacity=".22"/>
      <path d="M2 29C5 13 46 8 46 23S13 41 13 29 37 20 36 26 25 35 25 29" fill="none" stroke="#ffc587" stroke-width="3.5"/>
      <path d="M55 26C51 43 13 48 10 34S42 14 43 27 20 37 20 30 31 21 31 27" fill="none" stroke="#bae3ff" stroke-width="2.4"/>
      <ellipse cx="28" cy="28" rx="9" ry="5" fill="#ffedd0"/>
    </g><path d="m28 15 2 11 10 2-10 2-2 11-2-11-10-2 10-2Z" fill="#fff"/>
  </svg>`
  if(id==='galactic')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <circle cx="28" cy="28" r="24" fill="#362f4d"/>
    <path d="M5 28Q13 13 25 16L31 12 38 14 40 9Q49 14 51 22L42 34 20 42 7 38Z" fill="#8cb6de" opacity=".7"/>
    <path d="M5 32 15 28 18 22 22 29 28 25 34 14 39 22 44 26 50 24Q52 47 28 51 10 49 5 32Z" fill="#632e2b"/>
    <path d="M5 33 15 28 18 22 22 29 28 25 34 14 39 22 44 26 50 24M12 41 25 37 29 31 35 36 48 32" stroke="#ffbe7c" stroke-width="2.1" fill="none"/>
    <path d="m25 6 1.5 7.5L34 15l-7.5 1.5L25 24l-1.5-7.5L16 15l7.5-1.5Z" fill="#fff4dc"/>
  </svg>`
  if(id==='nuclear')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-16 28 28)" fill="#ffaf60">
      <ellipse cx="28" cy="28" rx="26" ry="18" opacity=".16"/><ellipse cx="28" cy="28" rx="18" ry="12" opacity=".34"/>
      <path d="M6 30h0m5-9h0m8-6h0m20-1h0m8 6h0m3 8h0m-8 12h0m-13 4h0m-7-2h0m-9-7h0m13-16h0m9 1h0m-15 3h0m17 11h0m-7 2h0m-8-2h0" stroke="#ffcb90" stroke-linecap="round" stroke-width="3"/>
    </g>
    <path fill="#fff5dd" d="m28 12 2.4 13.5L43 28l-12.6 2.5L28 44l-2.4-13.5L13 28l12.6-2.5Z"/>
    <path fill="#b3e4ff" d="m43 8 1.5 6.5L51 16l-6.5 1.5L43 24l-1.5-6.5L35 16l6.5-1.5ZM12 31l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z"/>
  </svg>`
  if(id==='minispiral')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56" fill="none" stroke-linecap="round">
    <path d="M20 5C15 20 32 15 29 30Q27 36 21 35" stroke="#77d6ff" stroke-width="4"/>
    <path d="M4 23C14 31 22 24 29 30L33 37M31 6C48 12 55 39 38 46Q25 52 17 46" stroke="#f89d71" stroke-width="4"/>
    <path d="M24 4C17 16 37 18 31 32M6 24Q11 28 25 29L32 32M35 7C57 23 48 48 28 46" stroke="#ffe9c5" stroke-width="1.45"/>
  </svg>`
  if(id==='sStars')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g fill="none" stroke-width="2">
      <ellipse cx="22" cy="32" rx="20" ry="8" transform="rotate(-36 22 32)" stroke="#9fd9ff"/>
      <ellipse cx="34" cy="21" rx="8" ry="18" transform="rotate(38 34 21)" stroke="#ffbd74"/>
      <ellipse cx="34" cy="35" rx="18" ry="7" transform="rotate(54 34 35)" stroke="#698ad6"/>
    </g>
    <path fill="#e5f7ff" d="m12 26 1.8 9.2L23 37l-9.2 1.8L12 48l-1.8-9.2L1 37l9.2-1.8Z"/>
    <circle cx="42" cy="9" r="3" fill="#fff2cc"/><circle cx="39" cy="48" r="2.6" fill="#99ceff"/>
  </svg>`
  if(id==='slingshot')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <circle cx="20" cy="32" r="15" fill="#ffac6a" opacity=".2"/>
    <circle cx="20" cy="32" r="8" fill="#ffc282" opacity=".6"/>
    <circle cx="20" cy="32" r="4" fill="#fff6e1"/>
    <path d="M5 49C29 54 38 43 38 28Q38 14 49 7" stroke="#badfff" fill="none" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M37 7 53 3 48 19 46 10Z" fill="#f1fbff"/>
  </svg>`
  if(id==='escape')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-17 28 32)">
      <ellipse cx="28" cy="32" rx="28" ry="8" fill="#7597f5" opacity=".44"/>
      <ellipse cx="28" cy="32" rx="13" ry="10" fill="#ffb277" opacity=".56"/>
      <ellipse cx="28" cy="32" rx="9" ry="6" fill="#fff0c2"/>
      <path d="M1 32Q27 39 55 32" stroke="#e9d8ca" stroke-width="2.4" fill="none"/>
    </g>
    <path d="M30 28 22 11 25 29Z" fill="#a1dfff"/><path d="m21 2 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#f3fbff"/>
  </svg>`
  if(id==='milkyWay')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <g transform="rotate(-25 28 28)" stroke-linecap="round">
      <ellipse cx="28" cy="28" rx="28" ry="19" fill="#8fa5ff" opacity=".29"/>
      <path d="M34 28C44 27 41 19 28 18S4 23 3 32C2 43 26 51 43 43M22 28C12 29 15 37 28 38S52 33 53 24C54 13 30 5 13 13" stroke="#a0d4ff" stroke-width="3.5" fill="none"/>
      <ellipse cx="28" cy="28" rx="11" ry="6" fill="#ffb880" opacity=".66"/>
      <path d="M21 28H35" stroke="#fff2cb" stroke-width="4"/>
    </g>
  </svg>`
  if(id==='onward')return `<svg class="centre-icon" aria-hidden="true" viewBox="0 0 56 56">
    <path d="M5 48 39 14 12 50Z" fill="#8bc7ff" opacity=".52"/>
    <path d="M10 46 39 14" stroke="#c8ecff" stroke-width="2"/>
    <circle cx="39" cy="14" r="10" fill="#81baff" opacity=".29"/>
    <path d="m39 0 2.2 11.8L53 14l-11.8 2.2L39 28l-2.2-11.8L25 14l11.8-2.2Z" fill="#fff4d4"/>
    <circle cx="11" cy="20" r="2.3" fill="#a6d3ff"/><circle cx="43" cy="40" r="1.7" fill="#f3d3ad"/>
  </svg>`
  if(id==='heliosphere')return '<span class="bubble"></span>'
  if(id==='beyond')return `<svg class="voyager-mark" viewBox="0 0 48 48" aria-hidden="true">
    <g fill="#bacfe8"><circle cx="9" cy="27" r="1.3"/><circle cx="32" cy="10" r="1.2"/>
      <circle cx="39" cy="21" r=".9"/><circle cx="17" cy="14" r=".85"/><circle cx="31" cy="37" r="1.4"/>
      <circle cx="14" cy="39" r=".65"/><circle cx="20" cy="33" r=".75"/></g>
    <circle cx="25" cy="23" r="6" fill="#ffce8133"/><circle cx="25" cy="23" r="2.5" fill="#ffdfa3"/>
    <circle cx="25" cy="23" r="1.35" fill="#fff"/></svg>`
  if(id==='voyager')return `<svg class="voyager-mark" viewBox="0 0 48 48" aria-hidden="true">
    <g transform="rotate(-28 24 24)" stroke-linejoin="round" stroke-linecap="round">
      <path d="M21 26 4 15m16 13L4 30m23-3 16-4M20 29 12 44m15-15 9 15" fill="none" stroke="#a6b4c6" stroke-width="1.1"/>
      <path d="m20 30 4 8 4-8m-9-12 5-11 5 11" fill="none" stroke="#d1d8e1" stroke-width="1"/>
      <path d="M17 22h14v8H17zM39 21h5v6h-5zM3 28h8v4H3z" fill="#505c6f" stroke="#b7c5cc"/>
      <path d="M10 15q14-4 28 0-14 19-28 0" fill="#e2e1d9"/>
      <ellipse cx="24" cy="15" rx="14" ry="2.4" fill="#8994a4" stroke="#fff6dc"/>
      <path d="M21 7h6m-3-3v4" stroke="#eed198" stroke-width="2"/>
      <circle cx="24" cy="27" r="2.55" fill="#ffce75"/>
    </g></svg>`
  if(id==='belt')return '<span class="rocks">'+['vesta','ceres','vesta','vesta','ceres','vesta'].map(n=>planet(n)).join('')+'</span>'
  return '<img src="'+asset('planets/'+id+'.webp')+'" alt="" draggable="false" />'
}

// Keep controls and canvases mounted. Changing language only replaces copy
// and the contents of the destination list, never the buttons themselves.
const text=(key:Message)=>`<span data-copy="${key}"></span>`
const label=(key:Message)=>`data-label="${key}"`
const tip=(key:Message)=>`data-tip="${key}"`
export const qualityOptions=['auto','balanced','ultra'] as const
// Classic flights enter mid-chapter and play to the end of the journey.
const classics=[
  {id:'betelgeuse',start:redClassicStart,name:'redFlight',play:'playRed'},
  {id:'cygnus',start:cygnusClassicStart,name:'cygnusFlight',play:'playCygnus'},
  {id:'cassiopeia',start:casClassicStart,name:'casFlight',play:'playCas'},
  {id:'crab',start:crabClassicStart,name:'crabFlight',play:'playCrab'},
  {id:'eagle',start:eagleClassicStart,name:'eagleFlight',play:'playEagle'},
  {id:'wr104',start:wrClassicStart,name:'wrFlight',play:'playWR'},
  {id:'arches',start:archesClassicStart,name:'archesFlight',play:'playArches'},
  {id:'galactic',start:galacticClassicStart,name:'galacticFlight',play:'playGalactic'}
] as const
// Use the player's clock for the first frame, keeping the full-precision
// seek position even when the route reaches its entry between seconds.
const classicButtons=classics.map(({id,start,name,play})=>{
  return `<button type="button" class="classic-flight" data-classic="${id}" data-start="${start}" ${label(play)} aria-describedby="start-${id}">
    <span class="classic-mark" aria-hidden="true">${planet(id==='galactic'?'toGalactic':id)}</span>
    ${text(name)}
    <span class="classic-start" id="start-${id}">${text('startAt')} <span class="classic-time">${stamp(start)}</span></span>
    <span class="classic-play" aria-hidden="true">${icon('play')}</span>
  </button>`
}).join('')
export function showSkipping(root:HTMLElement,skip:boolean){
  root.querySelector('#skip-light-years')!.setAttribute('aria-checked',String(skip))
}
function control(id:string,name:string,key:Message,cls=''){
  return `<button type="button" id="${id}" class="control ${cls}" ${tip(key)}>${icon(name)}</button>`
}

const bar=route.map(([id,,,key])=>{
  const index=chapters.findIndex(c=>c.id===id)
  return `<button class="stop ${id==='crossing'?'centauri':id}" data-to="${index}">
      <span class="node"><span class="planet">${planet(key??id)}</span></span>
      <span class="stop-name"></span>
    </button>`
}).join('')

function entry(ch:Chapter,i:number,now:number,language:Language){
  const item=chapterLabel(ch,now)
  return `<span class="seq">${two(i+1)}</span>
    <span class="entry-pic">${planet(item.id)}</span>
    <span class="dest"><b>${chapterTitle(item,language)}</b>${language==='zh'?`<small lang="en">${item.english}</small>`:''}</span>
    <span class="chapter-time">${stamp(ch.start)}</span>${icon('play')}`
}

// Refresh just this one destination on re-entry and backwards seeks.
export function updateEncounterEntry(now:number,language:Language){
  const i=chapters.findIndex(c=>c.id==='voyager')
  const button=document.querySelector<HTMLElement>('.entry[data-to="'+i+'"]')!
  button.innerHTML=entry(chapters[i],i,now,language)
}

// The chart uses short labels. A standalone question needs the host of
// each compact object, and only the region before the surprise encounter.
type FlightLeg=typeof flightPlan[number]
const promptNames:Record<Language,Partial<Record<FlightLeg['to'],string>>>={
  zh:{galactic:'银河系中心',voyager:'日球层外',wr104:'WR 104 风车星云',x1:'天鹅座 X-1 黑洞',neutron:'仙后座 A 中子星'},
  en:{
    moon:'the Moon',sun:'the Sun',heliosphere:'the heliopause',voyager:'interstellar space',
    proxima:'Proxima Centauri',rigil:'Alpha Centauri A',toliman:'Alpha Centauri B',
    x1:'the Cygnus X-1 black hole',neutron:'the Cassiopeia A neutron star',
    crab:'the Crab Pulsar',eagle:'the Eagle Nebula',wr104:'WR 104',arches:'the Arches Cluster',galactic:'the Galactic center'
  }
}
export function flightQuestion(leg:FlightLeg,language:Language){
  const target=promptNames[language][leg.to]??('stellar' in leg?targetNames[language][leg.to]:siteNames[language][leg.to])
  const [start,end]=messages[language].skipLeg.split('{target}')
  const name=document.createElement('span')
  name.textContent=target
  const gap=language==='zh'&&/[a-z0-9]$/i.test(target)?' ':''
  const prefix=language==='zh'&&/^[a-z0-9]/i.test(target)?start+' ':start
  return [prefix,name,gap+end]
}

const markers=chapters.slice(1).map(c=>'<i style="left:'+c.start*100/duration+'%"></i>').join('')
const listing=chapters.map((_,i)=>`<button class="entry" type="button" data-to="${i}"></button>`).join('')
const crossings=flightPlan.map((l,i)=>`${l.from==='sol'?'<p class="stellar-epoch epoch"></p>':l.from==='centauri'?'<p class="barnard-epoch epoch"></p>':l.to==='siriusA'?'<p class="sirius-epoch epoch"></p>':l.to==='arcturus'?'<p class="arcturus-epoch epoch"></p>':l.to==='betelgeuse'?'<p class="orion-epoch epoch"></p>':l.to==='cygnus'?'<p class="cygnus-epoch epoch"></p>':l.to==='cassiopeia'?'<p class="cas-epoch epoch"></p>':l.to==='crab'?'<p class="crab-epoch epoch"></p>':l.to==='eagle'?'<p class="eagle-epoch epoch"></p>':l.to==='wr104'?'<p class="wr-epoch epoch"></p>':l.to==='arches'?'<p class="arches-epoch epoch"></p>':l.to==='galactic'?'<p class="centre-epoch epoch"></p>':''}<button class="crossing" type="button" data-leg="${i}">
    <span class="seq">${two(i+1)}</span>
    <span class="dest"></span>
    <span class="chapter-time">${stamp(l.start)}</span>${icon('play')}
  </button>`).join('')

export function translateInterface(root:HTMLElement,language:Language,now:number){
  const t=messages[language],names=siteNames[language],en=language==='en'
  document.documentElement.lang=en?'en':'zh-CN'
  document.title='ASTRA · '+t.title
  document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content=t.description
  document.getElementById('scene')!.setAttribute('aria-label',t.scene)
  for(const el of root.querySelectorAll<HTMLElement>('[data-copy]')){
    el.textContent=t[el.dataset.copy as Message]
  }
  for(const el of root.querySelectorAll<HTMLElement>('[data-label],[data-tip]')){
    const value=t[(el.dataset.tip??el.dataset.label) as Message]
    el.setAttribute('aria-label',value)
    if(el.dataset.tip)el.title=value
  }
  root.querySelector<HTMLElement>('#skip-light-years')!.title=t.skipHint
  root.querySelector<HTMLElement>('#background-playback')!.title=t.backgroundHint
  for(const b of root.querySelectorAll<HTMLElement>('[data-language]')){
    b.setAttribute('aria-pressed',String(b.dataset.language===language))
  }
  root.querySelectorAll<HTMLElement>('.stop').forEach((button,i)=>{
    const [id,zh,english]=route[i],title=en?english:zh
    const ch=chapters[Number(button.dataset.to)]
    const fullTitle=en&&id==='voyager'?chapterLabel(ch,0).english:title
    button.title=fullTitle+' · '+stamp(ch.start)
    button.setAttribute('aria-label',en?'Start at '+fullTitle:'从'+title+'开始')
    button.querySelector('.stop-name')!.textContent=title
  })
  root.querySelectorAll<HTMLElement>('.entry').forEach((button,i)=>{
    button.innerHTML=entry(chapters[i],i,now,language)
  })
  root.querySelectorAll<HTMLElement>('.crossing .dest').forEach((dest,i)=>{
    const l=flightPlan[i]
    if(l.to==='voyager'){
      const range=en?`About ${boundaryAU} AU from the Sun`:`距太阳约 ${boundaryAU} AU`
      dest.innerHTML=`<b>${names.heliosphere}</b> <small>${range}</small>`
    }else{
      const stellar='stellar' in l
      const {from,to}=stellar?{from:targetNames[language][l.from],to:targetNames[language][l.to]}:
        {from:names[l.from],to:names[l.to]}
      const prefix=stellar&&l.simulation?(en?'Model ':'示意 '):stellar||l.to==='heliosphere'?(en?'≈ ':'约 '):''
      const light=en?'Light time ':'光行时 '
      dest.innerHTML=`<b>${from} <span class="course">→</span> ${to}</b>
        <small>${prefix}${lengthText(l.length,language)} · ${light}${lightText(l.length,language)}</small>`
    }
  })
  const date=referenceDate.slice(0,10)
  root.querySelector('.epoch')!.textContent=en?`Solar System · ${date} · Distances between centers`:`太阳系 · ${date} 星历 · 航段两端间距`
  root.querySelector('.stellar-epoch')!.textContent=en?'Alpha Centauri · Orbital models and estimates':'南门二 · 轨道模型与估算间距'
  root.querySelector('.barnard-epoch')!.textContent=en?'Barnard’s Star · Four confirmed planets':'巴纳德星 · 四颗已确认行星'
  root.querySelector('.sirius-epoch')!.textContent=en?'Sirius · Binary orbit at '+date:'天狼星 · '+date+' 双星轨道'
  root.querySelector('.arcturus-epoch')!.textContent=en?'Arcturus · Red giant in Boötes':'大角星 · 牧夫座的红巨星'
  root.querySelector('.orion-epoch')!.textContent=en?'Betelgeuse · Red supergiant in Orion':'参宿四 · 猎户座的红超巨星'
  root.querySelector('.cygnus-epoch')!.textContent=en?'Cygnus X-1 · X-ray binary':'天鹅座 X-1 · X 射线双星'
  root.querySelector('.crab-epoch')!.textContent=en?'Crab Nebula · Pulsar wind':'蟹状星云 · 脉冲星风'
  root.querySelector('.centre-epoch')!.textContent=en?'Galactic center · The central clouds':'银河系中心 · 中央分子区'
  root.querySelector('.arches-epoch')!.textContent=en?'Arches Cluster · Near the Galactic center':'拱门星团 · 银心附近的年轻星团'
  root.querySelector('.wr-epoch')!.textContent=en?'WR 104 · Pinwheel Nebula':'WR 104 · 风车星云'
  root.querySelector('.eagle-epoch')!.textContent=en?'Eagle Nebula · Pillars of Creation':'鹰状星云 · 创生之柱'
  root.querySelector('.cas-epoch')!.textContent=en?'Cassiopeia A · Supernova remnant':'仙后座 A · 超新星遗迹'
  root.querySelector('.mission-notes')!.innerHTML=missionNotes[language]
}

export function layout(){
  return `
  <div class="exposure"></div>
  <output id="fps" ${label('fps')} aria-live="off" hidden><span id="fps-value">—</span> FPS</output>
  <header class="mast">
    <button class="brand" ${tip('home')} id="home">${logo}</button>
    <div class="header-buttons">
      <button id="skip-light-years" class="control round" type="button" role="switch" aria-checked="false" ${label('skipLong')}>
        ${text('skipLong')}<span class="skip-short" aria-hidden="true" data-copy="skipShort"></span><span class="switch" aria-hidden="true"></span>
      </button>
      ${control('sound','sound','mute','round')}
      <div class="picker">
        <button type="button" id="language" class="control round" ${tip('language')} aria-describedby="language-value">
          ${icon('globe')}<span id="language-value" data-copy="languageShort"></span>
        </button>
        <div class="popup picker-list" id="language-panel" role="group" ${label('language')} hidden>
          <button type="button" data-language="zh" lang="zh-CN">中文${icon('check')}</button>
          <button type="button" data-language="en" lang="en">English${icon('check')}</button>
        </div>
      </div>
      ${control('settings','settings','settings','round')}
      ${control('landscape','landscape','lockLandscape','round')}
      ${control('fullscreen','full','fullscreen','round')}
      ${control('lock','lock','lock','round')}
    </div>
  </header>
  <section class="intro" ${label('intro')}>
    <div class="copy">
      <div class="eyebrow" lang="en">${text('eyebrow')}</div>
      <h1>${text('title')}</h1>
      <p>${text('invitation')}</p>
      <div class="launchpad">
        <div class="actions">
          <button class="pill primary" id="begin">${icon('play')}${text('begin')}</button>
          <button class="pill ghost" id="routes">${icon('chapter')}${text('routes')}</button>
        </div>
        <section class="classics" aria-labelledby="classic-heading">
          <h2 id="classic-heading">${text('classics')}</h2>
          <div class="classic-list">${classicButtons}</div>
        </section>
      </div>
    </div>
    <nav class="rail" ${label('stations')}><div class="stations">${bar}</div></nav>
  </section>
  <section class="player" ${label('player')}>
    <canvas id="navigation" class="telemetry" aria-hidden="true" hidden></canvas>
    <canvas id="star-chart" class="telemetry" aria-hidden="true" hidden></canvas>
    <aside id="observation" ${label('observation')} hidden></aside>
    <div class="titles">
      <div class="eyebrow" id="segment" lang="en"></div>
      <h2 id="name"></h2>
      <div class="caption-lines"></div>
    </div>
    <aside id="flight-prompt" role="group" aria-labelledby="flight-question" aria-describedby="flight-note flight-remaining" hidden>
      <p id="flight-note"><svg aria-hidden="true" viewBox="0 0 18 14"><path d="m2 2 5 5-5 5m8-10 5 5-5 5"/></svg>${text('accelerated')} ${text('videoTime')}</p>
      <p id="flight-remaining"><span id="flight-event"></span> <strong id="flight-countdown"></strong></p>
      <div class="flight-actions">
        <span id="flight-question" aria-live="polite"></span>
        <button type="button" id="flight-no">${text('skipNo')}</button>
        <button type="button" id="flight-yes" aria-keyshortcuts="Enter">${text('skipYes')}</button>
      </div>
    </aside>
    <div class="hud">
      <div class="seek">
        <div class="rail-line"><span id="fill"></span>${markers}<b id="cursor"></b></div>
        <input id="scrub" type="range" ${label('scrub')} min="0" max="${duration}" step=".05" value="0" />
        <output id="hover-time"></output>
      </div>
      <div class="controls">
        <div class="playback">
          ${control('prev','prev','prev')}
          ${control('play','pause','pause','main-toggle')}
          ${control('next','next','next')}
          <span class="times"><span id="time">00:00</span><span class="slash">/</span>${stamp(duration)}</span>
        </div>
        <div class="options">
          <div class="picker">
            <button type="button" id="speed" ${tip('speed')}>1×</button>
            <div class="popup picker-list" id="speed-panel" role="group" ${label('speed')} hidden>
              ${[.5,1,1.5,2,4,8].map(n=>'<button type="button" data-rate="'+n+'" aria-pressed="'+(n===1)+'">'+n+'×</button>').join('')}
            </div>
          </div>
          <div class="picker">
            <button type="button" id="quality" aria-labelledby="quality-label quality-value">
              <span id="quality-label" data-copy="quality"></span>
              <span id="quality-value" data-copy="auto"></span>${icon('arrow')}
            </button>
            <div class="popup picker-list" id="quality-panel" role="group" aria-labelledby="quality-label" hidden>
              ${qualityOptions.map((key,i)=>`<button type="button" data-quality="${i}" aria-pressed="${i===0}">${text(key)}${icon('check')}</button>`).join('')}
            </div>
          </div>
          ${control('subtitles','captions','captionsOff')}
          <span class="divider"></span>
          <button id="playlist" ${tip('playlist')}>${icon('chapter')}${text('routes')}</button>
        </div>
      </div>
    </div>
  </section>
  <section class="ending">
    <div class="eyebrow" lang="en">Interstellar Odyssey</div>
    <h2>${text('ending')}</h2>
    <p>${text('farewell')}</p>
    <div class="actions">
      <button class="pill primary" id="again">${icon('replay')}${text('again')}</button>
      <button class="pill ghost" id="return">${icon('back')}${text('home')}</button>
    </div>
  </section>
  <aside id="settings-panel" class="popup" ${label('settings')} hidden>
    <div id="orientation-options">
      <div class="setting-title" id="orientation-label">${text('orientation')}</div>
      <div class="level" role="group" aria-labelledby="orientation-label">
        <button type="button" data-orientation="auto" aria-pressed="true">${text('auto')}</button>
        <button type="button" data-orientation="landscape" aria-pressed="false">${text('landscape')}</button>
        <button type="button" data-orientation="reverse" aria-pressed="false">${text('reverse')}</button>
      </div>
    </div>
    <label for="volume" class="volume-label">${text('volume')}<span id="level">72%</span></label>
    <input id="volume" type="range" min="0" max="100" step="1" value="72" />
    <button type="button" class="popup-item" id="background-playback" role="switch" aria-checked="false">${text('background')}<span class="switch" aria-hidden="true"></span></button>
    <button class="popup-item" id="show-captions">${text('captions')}<span class="switch"></span></button>
    <button class="popup-item" id="show-navigation" aria-pressed="true" title="D">${text('navigation')}<span class="switch"></span></button>
    <button class="popup-item" id="show-fps" aria-pressed="false" aria-controls="fps" aria-keyshortcuts="P" title="P">${text('fps')}<span class="switch"></span></button>
    <button class="popup-item" id="about">${text('about')}${icon('arrow')}</button>
  </aside>
  <dialog id="crossing-prompt" aria-labelledby="crossing-title" aria-describedby="crossing-detail">
    <div class="crossing-target">${planet('crossing')}${text('crossingTarget')}</div>
    <h2 id="crossing-title">${text('crossingQuestion')}</h2>
    <p id="crossing-detail">${text('skipHint')}</p>
    <div class="crossing-actions">
      <button type="button" id="crossing-no" class="pill ghost">${text('crossingNo')}</button>
      <button type="button" id="crossing-yes" class="pill primary" aria-keyshortcuts="Enter">${text('crossingYes')}</button>
    </div>
  </dialog>
  <dialog id="chapters" aria-labelledby="drawer-title">
    <div class="drawer-head">
      <div><div class="eyebrow" lang="en">${text('plan')}</div><h2 id="drawer-title">${text('routes')}</h2></div>
      ${control('dismiss','close','closePlan','round')}
    </div>
    <div class="summary" role="group" ${label('browse')}>
      <button id="by-chapter" aria-pressed="true" aria-controls="chapter-list">${text('chapters')} <span class="count">${chapters.length}</span></button>
      <button id="by-leg" aria-pressed="false" aria-controls="leg-list">${text('legs')} <span class="count">${flightPlan.length}</span></button>
      <span>${text('total')} ${stamp(duration)}</span>
    </div>
    <div id="chapter-list" class="entries">${listing}</div>
    <div id="leg-list" class="entries" hidden>
      <p class="epoch"></p>
      ${crossings}
    </div>
  </dialog>
  <dialog id="credits" aria-labelledby="notes-title">
    <div class="drawer-head">
      <div><div class="eyebrow" lang="en">${text('notes')}</div><h2 id="notes-title">${text('aboutTitle')}</h2></div>
      ${control('dismiss-info','close','closeNotes','round')}
    </div>
    <div class="reading">
      <div class="mission-notes"></div>
      <button class="download" id="acknowledgements">${text('download')}</button>
    </div>
  </dialog>
  <div class="curtain"></div>
  <div id="busy" role="status" hidden><span class="spinner"></span>${text('loading')}</div>
  <div id="boot" role="status"><div class="brand">${logo}</div><span class="progress"></span></div>
  <div id="error" hidden role="alert"><strong>${text('error')}</strong><p></p><button class="pill primary" id="reload">${text('reload')}</button></div>`
}
