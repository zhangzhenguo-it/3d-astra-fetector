import {isCentre,centreReading} from './galacticReadings.ts'
import {orbitYear,s2,s301,starAt} from './galacticOrbits.ts'
import {auPerLy,centreShots,centreDurations} from './galactic.ts'
import {centreRangeAU} from './galacticView.ts'
import {isArches,archesReading} from './archesReadings.ts'
import {f2A,f2B,f2At,f2Light,f2Period,orbitStart as f2Start,orbitDuration} from './arches.ts'
import {isPinwheel,wrReading} from './wr104Readings.ts'
import {carbon,ob,period as wrPeriod,pitch as wrPitch} from './wr104.ts'
import {turnsAt} from './wr104Flow.ts'
import {eagleReading,isEagle} from './eagleReadings.ts'
// Physical measurements are independent of the lens, art-direction scales
// and the fictional spacecraft. Provenance and rounding: docs/observations.md.
import type { Body } from './epoch.ts'
import type { Language } from './language.ts'
import { englishReadings } from './observations.en.ts'
import { chapters } from './mission.ts'
import { greetingAt,greetingEnd } from './greetings.ts'
import { legs, siteNames, parentBody, screenTime, voyagerStart, lookbackStart, voyagerSpeed, voyagerAU } from './voyage.ts'
import {binary,binaryLY,planets,proximaLY,radii,separationAB,separationC,stars,stellarWindows,stops,targetNames} from './centauri.ts'
import {AU,C,barnardLY,barnardProperMotion,siriusLY,arcturusLY,betelgeuseLY,cygnusLY,casLegLY,casLY,crabLegLY,crabLY} from './astrometry.ts'
import {radio,radioPeak,gamma} from './crabData.ts'
import {pulsar,crabNebula,spinAt} from './crab.ts'
import {cco,remnant} from './cassiopeia.ts'
import {capAtInfinity} from './neutronGravity.ts'
import {cygnus,gravityRadius,hde,hdeRadius,jetSpeed,pairGap,shadowImpact} from './cygnus.ts'
import {isRedDetail,redReading} from './betelgeuseReadings.ts'
import {periodDays} from './arcturus.ts'
import {dwarfDensity,dwarfRedshift,siriusOrbit,siriusGap,siriusStars} from './sirius.ts'
import {rad,smooth} from './math.ts'

export type Reading={
  kind:string
  diameter:number|null // km, twice the mean radius (nominal for the Sun)
  mass:number|null // kg
  estimatedMass?:number // kg from a model when no direct measurement exists
  rotationHours:number // sidereal, positive duration regardless of spin direction
  orbitDays:number // Earth days around the parent body
  gas:[string,string]
  material:[string,string]
  feature:string
}
// All seven moons shown here rotate synchronously. Round only after conversion.
const synchronous=(orbitDays:number)=>({orbitDays,rotationHours:orbitDays*24})
const earthMassKg=5.972e24,solarMassKg=1.988e30
const solarLuminosityW=3.828e26 // IAU 2015 Resolution B3
export const readings:Record<Body,Reading>={
  earth:{kind:'岩石行星',diameter:12742,mass:earthMassKg,rotationHours:23.93,orbitDays:365.26,
    gas:['大气','氮约 78%、氧约 21%'],material:['地壳','玄武岩、花岗岩等'],feature:'海洋覆盖约 71% 的地表'},
  moon:{kind:'地球的卫星',diameter:3474.8,mass:7.346e22,...synchronous(27.32166),
    gas:['外逸层','氦、氖、氩，极稀薄'],material:['岩石','月海多玄武岩，高地多斜长岩'],feature:'同一面始终朝向地球'},
  sun:{kind:'恒星',diameter:1391400,mass:solarMassKg,rotationHours:600,orbitDays:84_000_000_000,
    gas:['主要元素','氢、氦'],material:['物质状态','高温等离子体'],feature:'核心的氢聚变释放能量'},
  mercury:{kind:'岩石行星',diameter:4878.8,mass:3.301e23,rotationHours:1407.51,orbitDays:87.97,
    gas:['外逸层','氧、钠、氢、氦、钾'],material:['地壳','富镁硅酸盐等'],feature:'两极的深坑里可能藏有水冰'},
  venus:{kind:'岩石行星',diameter:12103.6,mass:4.867e24,rotationHours:5832.43,orbitDays:224.7,
    gas:['大气','以二氧化碳为主，含氮'],material:['岩石','着陆点多为玄武质岩石'],feature:'自转一周比公转一周更久'},
  mars:{kind:'岩石行星',diameter:6779,mass:6.417e23,rotationHours:24.62,orbitDays:686.98,
    gas:['大气','二氧化碳、氮、氩'],material:['地表','玄武岩、含氧化铁的尘土'],feature:'古河道与三角洲留下流水痕迹'},
  vesta:{kind:'主带小行星',diameter:525,mass:2.59e20,rotationHours:5.34,orbitDays:1325,
    gas:['大气','无显著大气'],material:['岩石','富含辉石的玄武质岩石'],feature:'南极撞击盆地宽约 500 公里'},
  ceres:{kind:'矮行星',diameter:939.4,mass:9.384e20,rotationHours:9.07,orbitDays:1682,
    gas:['大气','极稀薄，曾探测到水蒸气'],material:['地表','含水矿物、碳酸盐等'],feature:'小行星带中体积最大的天体'},
  jupiter:{kind:'气态巨行星',diameter:139822,mass:1.898e27,rotationHours:9.925,orbitDays:4333,
    gas:['大气','以氢、氦为主'],material:['云层','氨冰晶和水云'],feature:'大红斑是一场比地球还宽的风暴'},
  io:{kind:'木星的卫星',diameter:3643,mass:8.930e22,...synchronous(1.769138),
    gas:['大气','稀薄，以二氧化硫为主'],material:['地表','硫、二氧化硫霜及熔岩'],feature:'潮汐加热维持着活跃的火山'},
  europa:{kind:'木星的卫星',diameter:3121.6,mass:4.799e22,...synchronous(3.551181),
    gas:['大气','极稀薄，以氧为主'],material:['表层','水冰，裂隙附近可能含盐'],feature:'冰壳下很可能藏着全球性海洋'},
  saturn:{kind:'气态巨行星',diameter:116464,mass:5.683e26,rotationHours:10.66,orbitDays:10756,
    gas:['大气','以氢、氦为主'],material:['内部','液态氢，更深处有金属氢'],feature:'北极上空有六边形气流'},
  titan:{kind:'土星的卫星',diameter:5149.5,mass:1.345e23,...synchronous(15.945421),
    gas:['大气','以氮为主，含少量甲烷'],material:['表层','水冰和有机物'],feature:'液态甲烷会像雨水一样落下'},
  enceladus:{kind:'土星的卫星',diameter:504.2,mass:1.080e20,...synchronous(1.370218),
    gas:['喷流气体','水蒸气、二氧化碳、甲烷'],material:['表层','水冰，喷出的冰粒含盐'],feature:'南极裂缝连接着冰下海洋'},
  neptune:{kind:'冰巨行星',diameter:49244,mass:1.024e26,rotationHours:16.11,orbitDays:60190,
    gas:['大气','氢、氦和少量甲烷'],material:['内部模型','水、氨、甲烷等高温流体'],feature:'风速可超过每小时 2,000 公里'},
  triton:{kind:'海王星的卫星',diameter:2705.2,mass:2.140e22,...synchronous(5.876854),
    gas:['大气','稀薄的氮和少量甲烷'],material:['表层','氮冰覆盖冰质地壳'],feature:'公转方向与海王星自转相反'},
  uranus:{kind:'冰巨行星',diameter:50724,mass:8.681e25,rotationHours:17.24,orbitDays:30687,
    gas:['大气','氢、氦和少量甲烷'],material:['内部模型','水、氨、甲烷等高温流体'],feature:'自转轴倾角约为 97.77°'},
  pluto:{kind:'矮行星',diameter:2376.6,mass:1.302e22,rotationHours:153.29,orbitDays:90553,
    gas:['大气','氮、甲烷和一氧化碳'],material:['表层','氮冰、甲烷冰和水冰'],feature:'水冰构成了这里的山脉'},
  charon:{kind:'冥王星的卫星',diameter:1212,mass:1.59e21,...synchronous(6.3872),
    gas:['大气','尚未探测到'],material:['表层','以水冰为主'],feature:'直径略大于冥王星的一半'},
  arrokoth:{kind:'柯伊伯带天体',diameter:null,mass:null,estimatedMass:7.5e14,rotationHours:15.92,orbitDays:107000,
    gas:['大气','尚未探测到'],material:['表层','探测到甲醇冰和有机物'],feature:'两个扁平的叶瓣相接'}
}

// Hand over the right corner only after the approach chart has withdrawn.
// A second pass in the Pluto shot resolves Charon while both are in view.
export const observationWindows=chapters.flatMap(ch=>{
  const id=ch.id==='kuiper'?'arrokoth':ch.id
  if(!Object.hasOwn(readings,id))return []
  const end=legs.find(leg=>leg.from===id)!.start
  const start=ch.start
  if(id==='pluto'){
    const split=screenTime(421.1)
    return [{id:'pluto' as Body,start,end:split},{id:'charon' as Body,start:split,end}]
  }
  return [{id:id as Body,start,end}]
})
// It is one encounter, with one announcement. Change instruments quietly
// on the push in to the cover and bring the flight data back on departure.
const recordIn=voyagerStart+12.2,recordOut=voyagerStart+greetingEnd+.72
export const encounterWindows=[
  {id:'voyager',focus:'craft',start:voyagerStart,end:recordIn},
  {id:'voyager',focus:'record',start:recordIn,end:recordOut},
  {id:'voyager',focus:'departure',start:recordOut,end:lookbackStart-.65}
] as const
export function observationAt(t:number){
  if(t>=stops.crossing)return stellarWindows.find(w=>t>=w.start&&t<w.end)
  return t>=voyagerStart?encounterWindows.find(w=>t>=w.start&&t<w.end):
    observationWindows.find(w=>t>=w.start&&t<w.end)
}

export function earthMasses(id:Body){
  const r=readings[id],kg=r.mass??r.estimatedMass
  if(!kg)return null
  const ratio=kg/earthMassKg
  // Keep the smallest bodies nonzero without strings of insignificant digits.
  return Number(ratio.toPrecision(ratio<.001?2:3))
}
function comparison(n:number,reference:'earth'|'sun',language:Language){
  let value=String(n)
  if(n>=10000)value=language==='en'?n.toLocaleString('en-US'):String(n/10000)
  else if(n<.00001||reference==='sun'&&n<.0001){
    const [base,exponent]=n.toExponential().split('e-')
    value=base+'×10<sup>−'+exponent+'</sup>'
  }
  const solar=reference==='sun'
  const text=language==='en'?'≈ '+value+(solar?' Suns':' Earths'):
    '约 '+value+(n>=10000?' 万个':' 个')+(solar?'太阳':'地球')
  return '<small class="'+(solar?'solar-ratio':'earth-masses')+'">'+text+'</small>'
}
function massLabel(id:Body,language:Language){
  const n=earthMasses(id)
  return id==='earth'||n===null?'':comparison(n,'earth',language)
}
function powerOfTen(quantity:number){
  const [value,exponent]=quantity.toExponential().split('e+')
  return value+'<span class="times-ten"> × 10</span><sup>'+exponent+'</sup>'
}
function scientific(r:Reading,language:Language){
  const mass=r.mass??r.estimatedMass
  if(!mass)return language==='en'?'Not measured':'尚未直接测定'
  const estimate=r.mass===null?'<small class="mass-estimate">'+(language==='en'?'Est.':'估算')+'</small> ':''
  return estimate+powerOfTen(mass)+' <small>kg</small>'
}
const row=([key,value]:[string,string])=>'<div class="reading-line"><dt>'+key+'</dt><dd>'+value+'</dd></div>'
// A full measured cycle, starting slightly before the main radio peak.
// Use separate vertical scales since the two detectors have different units.
function profileTrace(data:number[],colour:string,span=data.length){
  const points=data.map((v,i)=>(i*160/span).toFixed(2)+','+(19-17*v).toFixed(2)).join(' ')
  return '<svg class="pulse-trace" aria-hidden="true" viewBox="0 0 160 21" preserveAspectRatio="none">'+
    '<path d="M0 19H160" stroke="#b3cad74f"/><polyline fill="none" stroke="'+colour+'" stroke-width="1.3" points="'+points+'"/>'+
    '<path class="pulse-head" stroke="#ffedc5" stroke-width="1.4" d="M0 0V21"/></svg>'
}
// Convert the published ratios before rounding. Planetary masses are
// RV lower bounds, independent of the radii used to frame the flybys.
function stellarContents(id:typeof stellarWindows[number]['id'],language:Language){
  const en=language==='en'
  const tr=(zh:string,english:string)=>en?english:zh
  const rounded=(value:number)=>Number(value.toPrecision(4))
  const pair=(title:string,value:string|number,unit='',note='')=>
    `<div><dt>${title}${note}</dt><dd>${value}${unit?' <small>'+unit+'</small>':''}</dd></div>`
  const panel=(title:string,kind:string,values:string,more:string,facts:[string,string][])=>`
    <div class="reading-head">
      <svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.3">
        <ellipse cx="11" cy="11" rx="10.4" ry="5.3" transform="rotate(-32 11 11)"/>
        <circle cx="11" cy="11" r="3" fill="currentColor"/><circle cx="18.8" cy="5.1" r="2" fill="currentColor"/>
      </svg>
      <strong>${title}</strong><span>${kind}</span>
    </div><div class="signal-line"></div>
    <dl class="reading-numbers">${values}</dl>
    <dl class="reading-numbers reading-periods">${more}</dl>
    <dl>${facts.map(row).join('')}</dl>`
  if(id==='wrCarbon'||id==='wrOB'){
    const wc=id==='wrCarbon',s=wc?carbon:ob
    return panel(wc?tr('沃尔夫–拉叶星','Wolf–Rayet star'):tr('OB 型伴星','OB companion'),tr('模型参数','Model'),
      pair(tr('质量','Mass'),powerOfTen(rounded(s.solarMass*solarMassKg)),'kg',comparison(s.solarMass,'sun',language))+
      pair(tr('半径','Radius'),rounded(s.solarRadius*695700).toLocaleString('en-US'),'km',comparison(s.solarRadius,'sun',language)),
      pair(tr('光度','Luminosity'),powerOfTen(rounded(s.solarPower*solarLuminosityW)),'W')+
      pair(tr('有效温度','Temperature'),s.temperature.toLocaleString('en-US'),'K'),[
        [tr('星风速度','Wind speed'),s.speed.toLocaleString('en-US')+' <small>km/s</small>'],
        [tr('星风成分','Wind'),wc?tr('富碳','Carbon-rich'):tr('富氢','Hydrogen-rich')],
        [tr('光谱型','Spectral type'),wc?'WC9d':'OB']
      ])
  }
  if(id==='archesBlue'||id==='archesWolf'){
    const wn=id==='archesWolf',s=wn?f2A:f2B
    return panel(wn?tr('沃尔夫–拉叶星','Wolf–Rayet star'):tr('蓝超巨星','Blue hypergiant'),wn?'F2 A':'F2 B',
      pair(tr('质量','Mass'),powerOfTen(rounded(s.solarMass*solarMassKg)),'kg',comparison(s.solarMass,'sun',language))+
      pair(tr('半径','Radius'),rounded(s.solarRadius*695700).toLocaleString('en-US'),'km',comparison(s.solarRadius,'sun',language)),
      pair(tr('光度','Luminosity'),powerOfTen(rounded(s.solarPower*solarLuminosityW)),'W')+
      pair(tr('有效温度','Temperature'),s.temperature.toLocaleString('en-US'),'K'),[
        [tr('光谱型','Spectral type'),s.spectral],
        [wn?tr('星风终速','Terminal wind'):tr('假设星风终速','Assumed terminal wind'),s.speed.toLocaleString('en-US')+' <small>km/s</small>'],
        [tr('参数来源','Parameters'),tr('双星拟合模型','Binary model')]
      ])
  }
  if(isRedDetail(id)){
    const [title,kind,a,b,c,d,...facts]=redReading(id,language)
    return panel(title,kind,pair(...a)+pair(...b),pair(...c)+pair(...d),facts)
  }
  if(isCentre(id)){
    const [title,kind,a,b,c,d,...facts]=centreReading(id,language,powerOfTen,n=>comparison(n,'sun',language))
    if(id==='s2Orbit'){
      const count=256
      const speed=Array.from({length:count+1},(_,i)=>starAt(s2,orbitYear(centreShots.s2Orbit+centreDurations.s2Orbit*i/count)).speed)
      const peak=Math.max(...speed)
      facts[2][1]=profileTrace(speed.map(s=>s/peak),'#9cd9ff',count)
    }
    return panel(title,kind,pair(...a)+pair(...b),pair(...c)+pair(...d),facts)
  }
  if(isArches(id)){
    const [title,kind,a,b,c,d,...facts]=archesReading(id,language)
    if(id==='archesOrbit'){
      const n=240
      const curve=Array.from({length:n+1},(_,i)=>f2Light(f2Start+i*orbitDuration/n))
      const min=Math.min(...curve)
      facts[2][1]=profileTrace(curve.map(flux=>(flux-min)/(1-min)),'#a5d6ff',n)
    }
    return panel(title,kind,pair(...a)+pair(...b),pair(...c)+pair(...d),facts)
  }
  if(isPinwheel(id)){
    const [title,kind,a,b,c,d,...facts]=wrReading(id,language)
    return panel(title,kind,pair(...a)+pair(...b),pair(...c)+pair(...d),facts)
  }
  if(isEagle(id)){
    const [title,kind,a,b,c,d,...facts]=eagleReading(id,language,powerOfTen)
    return panel(title,kind,pair(...a)+pair(...b),pair(...c)+pair(...d),facts)
  }
  if(id==='triad'){
    return panel(tr('轨道尺度','Orbital scales'),tr('全景示意','Illustrated view'),
      pair(tr('双星间距','A to B'),separationAB.toFixed(1),'AU')+
      pair(tr('比邻星至双星','Proxima to AB'),'≈ '+Math.round(separationC/100)*100,'AU'),
      pair(tr('双星公转周期','Binary period'),binary.years.toFixed(2),tr('年','yr'))+
      pair(tr('双星轨道半长轴','Binary semimajor axis'),binary.a.toFixed(2),'AU'),[
        [tr('南门二 A','Alpha Centauri A'),tr('黄白色 · G 型','Yellow-white · G type')],
        [tr('南门二 B','Alpha Centauri B'),tr('橙色 · K 型','Orange · K type')],
        [tr('南门二 C','Alpha Centauri C'),tr('比邻星 · 红矮星','Proxima · red dwarf')]
      ])
  }
  if(id==='quartet'){
    return panel(tr('轨道尺度','Orbital scales'),tr('全景示意','Illustrated view'),
      pair(tr('最内侧 · d','Innermost · d'),planets.barnardD.axis,'AU')+
      pair(tr('最外侧 · e','Outermost · e'),planets.barnardE.axis,'AU'),
      pair(tr('最短公转周期','Shortest year'),planets.barnardD.days,tr('天','days'))+
      pair(tr('最长公转周期','Longest year'),planets.barnardE.days,tr('天','days')),[
        [tr('由内向外','Inside to outside'),'d  ·  b  ·  c  ·  e'],
        [tr('行星方位','Planet positions'),tr('示意','Illustrative')],
        [tr('星体尺寸','Body sizes'),tr('放大显示','Enlarged')]
      ])
  }
  if(id==='siriusPair'){
    const {a,e,years}=siriusOrbit
    return panel(tr('双星轨道','Binary orbit'),tr('天狼星','Sirius'),
      pair(tr('双星间距','Separation'),(siriusGap/AU).toFixed(2),'AU')+
      pair(tr('公转周期','Orbital period'),years.toFixed(2),tr('年','yr')),
      pair(tr('最近距离','Periastron'),(a*(1-e)).toFixed(2),'AU')+
      pair(tr('最远距离','Apastron'),(a*(1+e)).toFixed(2),'AU'),[
        [tr('轨道半长轴','Semimajor axis'),a.toFixed(2)+' AU'],
        [tr('离心率','Eccentricity'),e.toFixed(4)],
        [tr('距太阳','From the Sun'),siriusLY.toFixed(2)+tr(' 光年',' ly')]
      ])
  }
  const km=(n:number)=>Number(n.toPrecision(3)).toLocaleString('en-US')
  const days=tr('天','days')
  const ly=tr('光年','ly'),years=tr('年','yr'),model=tr('模型估算','Model')
  const spinHz=pair(tr('自转频率','Spin rate'),pulsar.frequency.toFixed(2),'Hz')
  const period=pair(tr('自转周期','Period'),(1000*pulsar.period).toFixed(2),'ms')
  const size=pair(tr('估算直径','Est. diameter'),'≈ '+pulsar.radius*2,'km')
  const fromSun=pair(tr('距太阳系','From Sun'),'≈ '+km(crabLY),ly)
  const age=pair(tr('观测年龄 · 2026','Age in 2026'),'≈ '+crabNebula.age,years)
  const power=pair(tr('自转能损耗率','Spin-down power'),powerOfTen(Number(pulsar.spinPower.toPrecision(3))),'W')
  const shock=pair(tr('内环半径','Inner radius'),'≈ '+crabNebula.ring.toFixed(2),ly)
  const speed=pair(tr('部分亮纹速度','Fast wisps'),'≈ '+km(crabNebula.wispSpeed),'km/s')
  const torus=pair(tr('自转轴与视线夹角','Axis to sightline'),'≈ '+Math.round(crabNebula.inclination/rad),'°')
  const date=pair(tr('客星初现','First seen'),crabNebula.year,tr('年','CE'))
  const extent=pair(tr('星云跨度','Nebula span'),'≈ '+crabNebula.radius*2,ly)
  if(id==='crab'){
    return panel(targetNames[language].crab,tr('中子星','Neutron star'),period+spinHz,size+fromSun,[
      [tr('编号','Designation'),'PSR B0531+21'],
      [tr('星座','Constellation'),tr('金牛座','Taurus')],
      [tr('已确认行星','Confirmed planets'),tr('0 颗','0')]
    ])
  }
  if(id==='crabSpin'){
    return panel(tr('极区近掠','Polar pass'),model,
      size+pair(tr('每秒自转','Turns per second'),'≈ 30',tr('圈','rev')),
      pair(tr('每分钟自转','Turns per minute'),'≈ 1,800',tr('圈','rev'))+
      pair(tr('赤道线速度','Equatorial speed'),'≈ '+Math.round(pulsar.equator).toLocaleString('en-US'),'km/s'),[
        [tr('每小时自转','Turns per hour'),tr('约 108,000 圈','≈ 108,000 rev')],
        [tr('估算依据','Assumptions'),tr('半径 10 km · 每秒 30 圈','10 km radius · 30 Hz')],
        [tr('星面时间','Surface time'),tr('慢动作','Slow motion')]
      ])
  }
  if(id==='crabBeam'){
    return panel(tr('辐射束','Radiation beams'),tr('慢动作','Slow motion'),period+spinHz,
      torus+pair(tr('单圈放映时间','One turn on film'),(120*pulsar.period).toFixed(2),'s'),[
        [tr('自转轴','Spin axis'),tr('沿喷流方向','Along the jets')],
        [tr('磁轴','Magnetic axis'),tr('随星体转动','Turns with the star')],
        [tr('束形','Beam shape'),tr('示意','Illustrative')]
      ])
  }
  if(id==='crabSignal'){
    return panel(tr('脉冲轮廓','Pulse profiles'),tr('实测','Observed'),period+spinHz,
      pair(tr('射电观测频率','Radio frequency'),km(crabNebula.radioMHz),'MHz')+pair(tr('伽马光子能量','Gamma energy'),'&gt; 100','MeV'),[
        [tr('射电','Radio'),profileTrace(radio,'#83e2fc')],
        [tr('伽马射线','Gamma rays'),profileTrace(gamma,'#ffd59e')],
        [tr('横轴','Horizontal axis'),tr('一次自转','One rotation')]
      ])
  }
  if(id==='crabWind'){
    return panel(tr('脉冲星风','Pulsar wind'),tr('磁层','Magnetosphere'),
      pair(tr('光柱半径','Light cylinder'),Math.round(pulsar.lightCylinder).toLocaleString('en-US'),'km')+period,
      power+pair(tr('真空光速','Speed of light'),Math.round(C).toLocaleString('en-US'),'km/s'),[
        [tr('粒子','Particles'),tr('电子与正电子','Electrons and positrons')],
        [tr('能量来源','Energy source'),tr('自转减慢','Loss of spin energy')],
        [tr('电流片','Current sheet'),tr('波状结构示意','Illustrative folds')]
      ])
  }
  if(id==='crabRing'){
    return panel(tr('赤道激波','Equatorial shock'),tr('内环','Inner ring'),
      shock+pair(tr('角半径','Angular radius'),'≈ 13.25','″'),torus+fromSun,[
        [tr('所在平面','Plane'),tr('近自转赤道面','Near the spin equator')],
        [tr('观测波段','Waveband'),tr('X 射线','X-rays')],
        [tr('观测设备','Observatory'),tr('钱德拉','Chandra')]
      ])
  }
  if(id==='crabWisps'){
    return panel(tr('移动亮纹','Moving wisps'),tr('延时','Time-lapse'),speed+
      pair(tr('占光速比例','Fraction of c'),'≈ 50','%'),shock+pair(tr('光走过内环半径','Light across radius'),'≈ '+Math.round(crabNebula.ring*365.25),tr('天','days')),[
        [tr('传播方向','Motion'),tr('向外','Outward')],
        [tr('观测波段','Bands'),tr('可见光与 X 射线','Visible and X-ray')],
        [tr('观测设备','Telescopes'),tr('哈勃 · 钱德拉','Hubble · Chandra')]
      ])
  }
  if(id==='crabJets'){
    return panel(tr('两极喷流','Polar jets'),tr('延时','Time-lapse'),torus+
      pair(tr('轴线位置角','Position angle'),'≈ '+Math.round(crabNebula.pa/rad),'°'),power+fromSun,[
        [tr('方向','Direction'),tr('沿自转轴','Along the spin axis')],
        [tr('喷流形态','Structure'),tr('弯曲的亮结与细丝','Curving knots and strands')],
        [tr('形态依据','Geometry'),tr('钱德拉三维模型','Chandra 3D model')]
      ])
  }
  if(id==='crabSynchrotron'){
    return panel(tr('同步辐射','Synchrotron'),tr('粒子风星云','Wind nebula'),power+spinHz,extent+age,[
        [tr('能量来源','Power source'),tr('中央脉冲星','Central pulsar')],
        [tr('辐射粒子','Emitters'),tr('高速电子与正电子','Fast electrons and positrons')],
        [tr('运动环境','Environment'),tr('星云磁场','Nebular magnetic field')]
      ])
  }
  if(id==='crabFilaments'){
    return panel(tr('发光丝网','Filaments'),tr('抛射物','Ejecta'),extent+age,fromSun+date,[
        [tr('可见光','Visible light'),tr('哈勃空间望远镜','Hubble')],
        [tr('红外','Infrared'),tr('韦布空间望远镜','Webb')],
        [tr('亮丝成分','Elements'),tr('氢、氧、硫等','Hydrogen, oxygen, sulfur')]
      ])
  }
  if(id==='crabGuest'){
    return panel(tr('蟹状星云','Crab Nebula'),'M1',date+age,
      fromSun+pair(tr('距仙后座 A','From Cas A'),'≈ '+km(crabLegLY),ly),[
        [tr('宋代纪年','Chinese era'),tr('北宋 · 至和元年','Northern Song dynasty')],
        [tr('白昼可见','Visible in daylight'),tr('约 23 天','About 23 days')],
        [tr('中心天体','Central object'),'PSR B0531+21']
      ])
  }
  if(id==='cassiopeia'){
    return panel(targetNames[language].cassiopeia,tr('超新星遗迹','Supernova remnant'),
      pair(tr('距地球','From Earth'),km(casLY),ly)+pair(tr('观测年龄','Apparent age'),'≈ '+remnant.age,years),
      pair(tr('明亮壳层直径','Bright shell span'),'≈ '+2*remnant.shell,ly)+
      pair(tr('距天鹅座 X-1','From Cygnus X-1'),'≈ '+(Math.round(casLegLY/100)*100).toLocaleString('en-US'),ly),[
        [tr('星座','Constellation'),tr('仙后座','Cassiopeia')],
        [tr('起源','Origin'),tr('大质量恒星核心坍缩','Core collapse')],
        [tr('色彩','Colors'),tr('多波段伪彩色','Multi-band composite')]
      ])
  }
  if(id==='casEcho'){
    return panel(tr('光回声','Light echo'),'Baby Cas A',
      pair(tr('遗迹后方','Behind Cas A'),'≈ '+remnant.echo,ly)+pair(tr('光速','Speed of light'),km(C),'km/s'),
      pair(tr('观测年龄','Apparent age'),'≈ '+remnant.age,years)+pair(tr('地球至遗迹','Cas A distance'),km(casLY),ly),[
        [tr('光源','Source'),tr('超新星闪光','Supernova flash')],
        [tr('受热物质','Heated matter'),tr('星际尘埃','Interstellar dust')],
        [tr('观测仪器','Instrument'),'Webb · NIRCam']
      ])
  }
  if(id==='casShock'){
    return panel(tr('冲击波','Blast wave'),tr('激波前沿','Forward shock'),
      pair(tr('膨胀速度','Expansion speed'),'≈ '+km(remnant.shockSpeed),'km/s')+
      pair(tr('相对光速','Fraction of c'),(remnant.shockSpeed/C*100).toFixed(2),'%'),
      pair(tr('模型半径','Model radius'),remnant.shock,ly)+pair(tr('模型直径','Model span'),2*remnant.shock,ly),[
        [tr('冲击介质','Surroundings'),tr('星周物质','Circumstellar gas')],
        [tr('尘埃辐射','Dust emission'),tr('中红外','Mid-infrared')],
        [tr('外缘细弧','Outer arcs'),tr('X 射线同步辐射','Synchrotron X-rays')]
      ])
  }
  if(id==='casEjecta'){
    return panel(tr('高速抛射物','Fast ejecta'),tr('碎裂的壳层','Broken shell'),
      pair(tr('明亮壳层直径','Bright shell span'),'≈ '+2*remnant.shell,ly)+
      pair(tr('细丝尺度','Fine filaments'),'≤ 100','AU'),
      pair(tr('最大观测减速','Peak speed loss'),'≈ 1,000','km/s')+
      pair(tr('拖尾角长度','Wake length'),'0.2–0.5','″'),[
        [tr('重元素','Elements'),'O · S · Si · Ar · Fe'],
        [tr('横向速度','Sky-plane speed'),'3,500–6,000 <small>km/s</small>'],
        [tr('尘埃薄层','Dust sheet'),tr('绿色怪物','Green Monster')]
      ])
  }
  if(id==='casWeb'){
    return panel(targetNames[language].casWeb,tr('未受激波加热','Unshocked ejecta'),
      pair(tr('丝网尺度','Web structure'),'≈ 0.01','pc')+pair(tr('薄层孔洞张角','Sheet hole span'),'≈ 1','″'),
      pair(tr('薄层孔洞直径','Hole diameter'),'≈ 0.053',ly)+pair(tr('观测年龄','Apparent age'),'≈ '+remnant.age,years),[
        [tr('内腔成分','Interior'),tr('富氧抛射物','Oxygen-rich ejecta')],
        [tr('薄层来源','Sheet origin'),tr('星周物质','Circumstellar gas')],
        [tr('观测仪器','Instrument'),'Webb · MIRI']
      ])
  }
  if(id==='neutron'){
    return panel(targetNames[language].neutron,tr('中央致密天体 · CCO','CCO · Cassiopeia A'),
      pair(tr('估算直径','Est. diameter'),'20–30','km')+
      pair(tr('估算表面温度','Est. temperature'),'≈ '+powerOfTen(cco.temperature),'K'),
      pair(tr('观测年龄','Apparent age'),'≈ '+remnant.age,years)+pair(tr('距地球','From Earth'),km(casLY),ly),[
        [tr('编号','ID'),cco.id],
        [tr('自转周期','Spin period'),tr('尚未确定','Unknown')],
        [tr('已确认行星','Confirmed planets'),'0']
      ])
  }
  if(id==='neutronCarbon'){
    return panel(tr('碳大气','Carbon atmosphere'),model,
      pair(tr('质量','Mass'),powerOfTen(rounded(cco.mass*solarMassKg)),'kg',comparison(cco.mass,'sun',language))+
      pair(tr('半径','Radius'),cco.radius,'km',comparison(Number((cco.radius/695700).toPrecision(2)),'sun',language)),
      pair(tr('光度','Luminosity'),powerOfTen(rounded(cco.luminosity)),'W')+pair(tr('大气厚度','Layer thickness'),'≈ 10','cm'),[
        [tr('星体','Object'),targetNames[language].neutron],
        [tr('大气成分','Atmosphere'),tr('碳','Carbon')],
        [tr('表面纹理','Surface detail'),tr('艺术模拟','Illustration')]
      ])
  }
  if(id==='neutronLens'){
    return panel(tr('强引力','Strong gravity'),model,
      pair(tr('表面重力','Surface gravity'),powerOfTen(rounded(cco.gravity)),'m/s²')+
      pair(tr('逃逸速度','Escape speed'),km(cco.escape),'km/s'),
      pair(tr('引力红移','Redshift'),cco.redshift.toFixed(3))+
      pair(tr('远观可见星面','Surface seen from afar'),Math.round(50*(1-Math.cos(capAtInfinity))),'%'),[
        [tr('时空模型','Spacetime'),tr('史瓦西','Schwarzschild')],
        [tr('自转效应','Spin effects'),tr('未计入','Omitted')],
        [tr('远观表观半径','Apparent radius'),cco.impact.toFixed(1)+' <small>km</small>']
      ])
  }
  if(id==='cygnus'){
    return panel(targetNames[language].cygnus,tr('X 射线双星','X-ray binary'),
      pair(tr('中心间距','Separation'),km(pairGap),'km')+
      pair(tr('公转周期','Orbital period'),cygnus.period.toFixed(1),days),
      pair(tr('黑洞质量','Black hole mass'),powerOfTen(rounded(cygnus.mass*solarMassKg)),'kg',comparison(cygnus.mass,'sun',language))+
      pair(tr('伴星质量','Donor mass'),powerOfTen(rounded(hde.mass*solarMassKg)),'kg',comparison(hde.mass,'sun',language)),[
        [tr('伴星','Companion'),'HDE 226868'],
        [tr('所属星系','Galaxy'),tr('银河系','Milky Way')],
        [tr('日心距离（航线）','Sun distance (route)'),cygnusLY.toLocaleString('en-US')+tr(' 光年',' ly')]
      ])
  }
  if(id==='cygnusWind'){
    return panel(tr('聚焦星风','Focused wind'),tr('双星模型','Binary model'),
      pair(tr('伴星直径','Star diameter'),km(2*hdeRadius),'km')+
      pair(tr('中心间距','Separation'),km(pairGap),'km'),
      pair(tr('中心间光行时','Light travel time'),(pairGap/C).toFixed(1),tr('秒','s'))+
      pair(tr('公转周期','Orbital period'),cygnus.period.toFixed(1),days),[
        [tr('物质来源','Donor'),'HDE 226868'],
        [tr('流向','Destination'),tr('黑洞吸积盘','Accretion disk')],
        [tr('气体分布','Gas distribution'),tr('模拟','Simulation')]
      ])
  }
  if(id==='x1'){
    return panel(tr('天鹅座 X-1','Cygnus X-1'),tr('恒星级黑洞','Stellar black hole'),
      pair(tr('质量','Mass'),powerOfTen(rounded(cygnus.mass*solarMassKg)),'kg',comparison(cygnus.mass,'sun',language))+
      pair(tr('引力半径','Gravitational radius'),gravityRadius.toFixed(1),'km'),
      pair(tr('史瓦西半径','Schwarzschild radius'),(2*gravityRadius).toFixed(1),'km')+
      pair(tr('引力时间尺度','Gravitational time'),(gravityRadius/C*1e6).toFixed(1),'μs'),[
        [tr('物质来源','Gas source'),tr('伴星的星风','Stellar wind')],
        [tr('高能辐射','Radiation'),tr('X 射线','X-rays')],
        [tr('颜色','Colors'),tr('科学伪彩色','False color')]
      ])
  }
  if(id==='cygnusLens'){
    return panel(tr('引力透镜','Gravitational lens'),tr('无自旋模型','Static model'),
      pair(tr('视界半径','Horizon radius'),(2*gravityRadius).toFixed(1),'km')+
      pair(tr('光子球半径','Photon sphere'),(3*gravityRadius).toFixed(1),'km'),
      pair(tr('临界碰撞参数','Critical impact parameter'),shadowImpact.toFixed(1),'km')+
      pair(tr('最内稳定圆轨道','Innermost stable orbit'),(6*gravityRadius).toFixed(1),'km'),[
        [tr('时空模型','Spacetime'),tr('史瓦西','Schwarzschild')],
        [tr('背景光源','Light sources'),tr('伴星与群星','Companion and stars')],
        [tr('直接成像','Direct image'),tr('尚无','None to date')]
      ])
  }
  if(id==='cygnusJets'){
    return panel(tr('双极喷流','Bipolar jets'),tr('射电模型','Radio model'),
      pair(tr('喷流速度','Jet speed'),km(jetSpeed),'km/s')+
      pair(tr('相对光速','Fraction of light speed'),Math.round(cygnus.jetBeta*100),'%'),
      pair(tr('轴线偏角','Axis misalignment'),cygnus.jetTilt,'°')+
      pair(tr('观测跨度','Observing span'),18,tr('年','yr')),[
        [tr('速度估计','Speed estimate'),tr('偏轴模型','Tilted jet model')],
        [tr('弯曲原因','Bending'),tr('伴星的星风','Stellar wind')],
        [tr('螺旋形态','Helical shape'),tr('模型预测','Model prediction')]
      ])
  }
  const name=targetNames[language][id]
  if(id==='proximaD'||id==='proximaB'||id==='barnardD'||id==='barnardB'||id==='barnardC'||id==='barnardE'){
    const world=planets[id]
    return panel(name,tr('已确认系外行星','Confirmed exoplanet'),
      pair(tr('最小质量','Minimum mass'),powerOfTen(rounded(world.minimum*earthMassKg)),'kg',comparison(world.minimum,'earth',language))+
      pair(tr('公转周期','Orbital period'),world.days,tr('天','days')),
      pair(tr('轨道半长轴','Semimajor axis'),world.axis,'AU')+
      pair(tr('视向速度半振幅','RV semi-amplitude'),world.rvCms,'cm/s'),[
        [tr('主恒星','Host star'),id.startsWith('barnard')?targetNames[language].barnard:tr('比邻星（南门二 C）','Proxima Centauri')],
        [tr('半径与大气','Radius and atmosphere'),tr('尚未确定','Unknown')],
        [tr('地表景观','Surface features'),tr('艺术想象','Artist’s concept')]
      ])
  }
  const star=stars[id],red=id==='proxima'
  const kind=id==='betelgeuse'?tr('红超巨星 · 猎户座 α','Red supergiant · α Ori'):id==='hde'?tr('O 型蓝超巨星','Blue supergiant'):id==='arcturus'?tr('红巨星 · 牧夫座 α','Red giant · α Boo'):
    id==='siriusA'?tr('蓝白色主序星','Blue-white star'):
    id==='siriusB'?tr('白矮星','White dwarf'):
    id==='barnard'?tr('红矮星 · GJ 699','Red dwarf · GJ 699'):red?tr('红矮星 · 南门二 C','Red dwarf · α Cen C'):tr('主序星','Main-sequence star')
  return panel(name,kind,
    pair(tr('质量','Mass'),powerOfTen(rounded(star.mass*solarMassKg)),'kg',comparison(star.mass,'sun',language))+
    pair(tr('半径','Radius'),rounded(radii[id]).toLocaleString('en-US'),'km',comparison(id==='betelgeuse'?Math.round(star.radius):star.radius,'sun',language)),
    pair(tr('光度','Luminosity'),powerOfTen(rounded(star.luminosity*solarLuminosityW)),'W')+
    pair(tr('光谱型','Spectral type'),star.spectral),id==='hde'?[
      [tr('有效温度','Effective temperature'),hde.temperature.toLocaleString('en-US')+' <small>K</small>'],
      [tr('等效直径','Mean diameter'),km(2*hdeRadius)+' <small>km</small>'],
      [tr('轨道周期','Orbital period'),cygnus.period.toFixed(1)+' <small>'+days+'</small>']
    ]:id==='betelgeuse'?[
      [tr('有效温度','Effective temperature'),stars.betelgeuse.temperature.toLocaleString('en-US')+' <small>K</small>'],
      [tr('距太阳','From the Sun'),'≈ '+betelgeuseLY+' <small>'+tr('光年','ly')+'</small>'],
      [tr('参数来源','Parameters'),tr('观测与模型估算','Observations and models')]
    ]:id==='arcturus'?[
      [tr('有效温度','Effective temperature'),stars.arcturus.temperature.toLocaleString('en-US')+' <small>K</small>'],
      [tr('距太阳','From the Sun'),arcturusLY.toFixed(2)+' <small>'+tr('光年','ly')+'</small>'],
      [tr('振荡周期之一','Oscillation period'),tr('约 ','≈ ')+periodDays.toFixed(1)+' <small>'+tr('天','days')+'</small>']
    ]:id==='siriusA'||id==='siriusB'?[
      [tr('有效温度','Effective temperature'),siriusStars[id].temperature.toLocaleString('en-US')+' <small>K</small>'],
      id==='siriusA'?[tr('距太阳','From the Sun'),siriusLY.toFixed(2)+tr(' 光年',' ly')]:
        [tr('平均密度','Mean density'),powerOfTen(Number(dwarfDensity.toPrecision(3)))+' <small>kg/m³</small>'],
      id==='siriusA'?[tr('视星等','Apparent magnitude'),'−1.46']:
        [tr('引力红移（等效速度）','Gravitational redshift'),dwarfRedshift+' <small>km/s</small>']
    ]:[
      id==='barnard'?[tr('有效温度','Effective temperature'),stars.barnard.temperature+' K']:
      [tr('直径','Diameter'),tr('约 ','≈ ')+Number((radii[id]*2).toPrecision(3)).toLocaleString('en-US')+' km'],
      [tr('距太阳','From the Sun'),(id==='barnard'?barnardLY:red?proximaLY:binaryLY).toFixed(2)+tr(' 光年',' ly')],
      id==='barnard'?[tr('自行','Proper motion'),barnardProperMotion.toFixed(2)+tr(' 角秒/年',' arcsec/yr')]:
      red?[tr('自转周期','Rotation period'),tr('约 83 天','About 83 days')]:
        [tr('双星公转周期','Binary period'),binary.years.toFixed(2)+tr(' 年',' years')]
    ])
}
function encounterContents(focus:typeof encounterWindows[number]['focus'],language:Language){
  const en=language==='en'
  const record=focus==='record',leaving=focus==='departure'
  const head=record?(en?'Golden Record':'金色唱片'):siteNames[language].voyager
  const kind=en?(record?'The Sounds of Earth':leaving?'Interstellar mission':'Simulated encounter'):
    (record?'地球之声':leaving?'星际任务':'模拟交会')
  const pair=(title:string,value:string,unit:string)=>'<div><dt>'+title+'</dt><dd>'+value+' <small>'+unit+'</small></dd></div>'
  const numbers=record?
    pair(en?'Diameter':'唱片直径','30.48','cm')+pair(en?'One turn':'播放一圈','3.6',en?'s':'秒'):
    pair(en?'From the Sun':'距太阳',voyagerAU.toFixed(2),'AU')+pair(en?'Heliocentric speed':'日心速度',voyagerSpeed.toFixed(2),'km/s')
  const spoken='<span class="record-language"></span>'
  const facts=en?(record?[
    ['Greetings'+spoken,'55 languages'],['Materials','Gold-plated copper, aluminum cover'],['Contents','115 images, about 90 min of music']
  ]:leaving?[
    ['Jupiter flyby','Mar 5, 1979'],['Saturn flyby','Nov 12, 1980'],['Heliopause crossing','Aug 25, 2012']
  ]:[
    ['Launch','Sep 5, 1977'],['High-gain antenna','About 3.7 m across'],['Magnetometer boom','About 13 m long']
  ]):record?[
    ['问候语'+spoken,'55 种语言'],['材质','镀金铜盘，铝制保护盖'],['收录','115 幅图像、约 90 分钟音乐']
  ]:leaving?[
    ['飞掠木星','1979 年 3 月 5 日'],['飞掠土星','1980 年 11 月 12 日'],['穿过日球层顶','2012 年 8 月 25 日']
  ]:[
    ['发射日期','1977 年 9 月 5 日'],['高增益天线','直径约 3.7 米'],['磁强计伸展臂','实长约 13 米']
  ]
  return `<div class="reading-head">
    <svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.3">
      ${record?'<circle cx="11" cy="11" r="9"/><circle cx="11" cy="11" r="3"/><path d="M4.5 11A6.5 6.5 0 0 1 11 4.5M17.5 11A6.5 6.5 0 0 1 11 17.5"/>':
      '<path d="M3 6 16 19Q3 20 3 6ZM10 12l6-6M7 16l-3 4h10M14 2a6 6 0 0 1 6 6"/><circle cx="16" cy="6" r="1"/>'}
    </svg>
    <strong>${head}</strong><span>${kind}</span></div><div class="signal-line"></div>
    <dl class="reading-numbers reading-periods">${numbers}</dl>
    <dl>${facts.map(([key,value])=>row([key,value])).join('')}</dl>`
}
function contents(id:Body,language:Language){
  const r=readings[id]
  const en=language==='en',names=siteNames[language]
  const description=en?englishReadings[id]:r
  const size=r.diameter===null?(en?'≈ ':'约 ')+'35 × 20 × 10':r.diameter.toLocaleString('en-US')
  const label=en?(r.diameter===null?'L × W × H':id==='sun'?'Nominal diameter':'Mean diameter'):
    (r.diameter===null?'长 × 宽 × 厚':id==='sun'?'标称直径':'平均直径')
  const parent=parentBody[id],solar=id==='sun'
  const spinNote=solar?(en?'equator':'赤道'):['venus','uranus','pluto'].includes(id)?(en?'retrograde':'逆行'):''
  const orbitNote=solar?(en?'galactic center':'绕银心'):parent?(en?'around ':'绕')+names[parent]:''
  const hours=r.rotationHours.toLocaleString('en-US',{maximumFractionDigits:parent?2:3})
  const days=solar?r.orbitDays/(en?1e9:1e8):r.orbitDays.toLocaleString('en-US')
  const note=(s:string)=>s?'<span>'+s+'</span>':''
  const approx='<small>'+(en?'≈':'约')+'</small> '
  const dayUnit=en?(solar?'billion days':'days'):(solar?'亿天':'天')
  return `<div class="reading-head">
    <svg aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.3">
      <circle cx="11" cy="11" r="7"/><path d="M0 11h6m10 0h6M11 0v6m0 10v6"/>
      <circle cx="11" cy="11" r="1.5" fill="currentColor" stroke="none"/>
    </svg>
    <strong>${names[id]}</strong><span>${description.kind}</span>
  </div>
  <div class="signal-line"></div>
  <dl class="reading-numbers">
    <div><dt>${label}</dt><dd>${size} <small>km</small></dd></div>
    <div><dt>${en?'Mass':'质量'}${massLabel(id,language)}</dt><dd>${scientific(r,language)}</dd></div>
  </dl>
  <dl class="reading-numbers reading-periods">
    <div><dt>${en?'Rotation':'自转周期'}${note(spinNote)}</dt><dd>${solar?approx:''}${hours} <small>${en?'hours':'小时'}</small></dd></div>
    <div><dt>${en?'Orbit':'公转周期'}${note(orbitNote)}</dt><dd>${solar||id==='arrokoth'?approx:''}${days} <small>${dayUnit}</small></dd></div>
  </dl>
  <dl>
    ${row(description.gas)}${row(description.material)}${row([en?'Feature':'特征',description.feature])}
  </dl>`
}
export function observationDisplay(panel:HTMLElement,onReveal:()=>void){
  const instant=matchMedia('(prefers-reduced-motion: reduce)')
  let previous:ReturnType<typeof observationAt>,announced:NonNullable<typeof previous>['id']|undefined,rows:HTMLElement[]=[]
  let heads:SVGPathElement[]=[]
  let elapsed:HTMLElement|null=null,drift:HTMLElement|null=null,range:HTMLElement|null=null,shift:HTMLElement|null=null
  let previousLanguage:Language|undefined,spoken:HTMLElement|null=null
  return (t:number,visible:boolean,playing:boolean,language:Language='zh',advancedFrom=t)=>{
    const target=observationAt(t)
    // A paused or scrubbed-to reading is already visible. Resuming it
    // should not cue a second arrival. The chart may still be fading out.
    if(!target||!playing)announced=target?.id
    if(!target||!visible){
      if(!panel.hidden)panel.hidden=true
      return
    }
    const {id,start,end}=target
    if(target!==previous||language!==previousLanguage){
      panel.dataset.body=id
      if(id in planets)panel.dataset.object='exoplanet'
      else if(id in stars||id==='wrCarbon'||id==='wrOB'||id==='archesBlue'||id==='archesWolf')panel.dataset.object='star'
      else delete panel.dataset.object
      if(target.id==='voyager'){
        panel.dataset.focus=target.focus
        panel.innerHTML=encounterContents(target.focus,language)
      }else{
        delete panel.dataset.focus
        panel.innerHTML='stellar' in target?stellarContents(target.id,language):contents(target.id,language)
      }
      rows=Array.from(panel.querySelectorAll<HTMLElement>('.reading-numbers,.reading-line'))
      elapsed=panel.querySelector('.wr-elapsed,.f2-days,.s2-range,.orbit-range')
      drift=panel.querySelector('.wr-drift,.f2-range,.s2-speed,.orbit-speed')
      range=panel.querySelector('.centre-radius')
      shift=panel.querySelector('.shift-gravity')
      spoken=panel.querySelector('.record-language')
      heads=Array.from(panel.querySelectorAll<SVGPathElement>('.pulse-head'))
      previous=target
      previousLanguage=language
    }
    if(heads.length&&id==='crabSignal'){
      const {phase,fast}=spinAt(t-stops.crab)
      for(const head of heads){
        head.style.opacity=String(1-fast)
        head.setAttribute('transform','translate('+160*((phase+radioPeak/radio.length)%1)+' 0)')
      }
    }
    if(range){
      const ly=id==='bulge'||id==='milkyWay'||id==='spiralArms'
      const distance=centreRangeAU(t-stops.galactic)/(ly?auPerLy:1)
      const value=ly||id==='escape'?Math.round(distance).toLocaleString('en-US'):distance.toFixed(3)
      if(range.textContent!==value)range.textContent=value
    }
    if((id==='s2Orbit'||id==='s301Pass')&&elapsed&&drift){
      const star=starAt(id==='s2Orbit'?s2:s301,orbitYear(t-stops.galactic))
      const z='z = '+star.redshift.toFixed(6)
      if(shift&&shift.textContent!==z)shift.textContent=z
      const km=star.speed.toFixed(),au=star.radius.toFixed(1)
      if(elapsed.textContent!==au)elapsed.textContent=au
      if(drift.textContent!==km)drift.textContent=km
      heads[0]?.setAttribute('transform','translate('+160*(t-start)/(end-start)+' 0)')
    }else if(id==='archesOrbit'&&elapsed&&drift){
      const orbit=f2At(t-stops.arches)
      heads[0]?.setAttribute('transform','translate('+160*orbit.turns+' 0)')
      const days=(orbit.turns*f2Period).toFixed(2),au=orbit.separation.toFixed(3)
      if(elapsed.textContent!==days)elapsed.textContent=days
      if(drift.textContent!==au)drift.textContent=au
    }else if(elapsed&&drift){
      const orbits=turnsAt(t-stops.wr104)-turnsAt(stops.wrTurn-stops.wr104)
      const days=(orbits*wrPeriod).toFixed(1),au=(orbits*wrPitch).toFixed(1)
      if(elapsed.textContent!==days)elapsed.textContent=days
      if(drift.textContent!==au)drift.textContent=au
    }
    if(spoken){
      const current=greetingAt(t-voyagerStart,language)
      if(spoken.textContent!==current)spoken.textContent=current
    }
    panel.hidden=false
    // All phases are functions of the player clock. Pausing, scrubbing
    // or reduced motion exposes final measured values straight away.
    const animate=playing&&!instant.matches
    const age=t-start
    panel.style.opacity=String(animate?smooth(0,.58,age)*smooth(end,end-.64,t):1)
    panel.style.setProperty('--scan',String(animate?smooth(.21,1.92,age):1))
    const reveal=animate?.25:0
    if(announced!==id&&age>=reveal){
      announced=id
      // At 8× a dropped frame can span the entire cue. Catch that edge on
      // the first frame we can draw. Direct seeks start with advancedFrom=t.
      if(age<1||advancedFrom<start+reveal)onReveal()
    }
    for(const [i,el] of rows.entries()){
      const f=animate?smooth(.27+.3*i,.72+.3*i,age):1
      el.style.opacity=String(f)
      el.style.transform='translateY('+((1-f)*4)+'px)'
    }
  }
}
