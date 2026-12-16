import { viewport } from './viewport'
import {charts,type XY} from './charts'
import {AU,C,legs,flightPlan,earthMoon,siteNames,locationOf,transitAt,beltTime,boundaryAU,type Site,type Transit} from './voyage'
import type {Language} from './language'
import {stellarCharts} from './stellarChart'
import {hdeRadius} from './cygnus'
import {lightYear,stellarLegs,stellarTransit,targetNames,type StellarTransit} from './centauri'
import {pulse} from './math'
type Passage=Transit|StellarTransit
type Ink=CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D
const gold='#ffce91',white='#f8fafc',fog='#b9c7d4'
const family='"PingFang SC","Microsoft YaHei",Noto,sans-serif'
const digits=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
const clean=(v:number)=>Number(v.toPrecision(3)).toString()
export function lengthText(km:number,language:Language='zh'){
  if(km>100*lightYear)return digits.format(km/lightYear)+(language==='en'?' ly':' 光年')
  if(km>lightYear*.5)return (km/lightYear).toFixed(2)+(language==='en'?' ly':' 光年')
  if(km>AU*1000)return digits.format(Math.round(km/AU/100)*100)+' AU'
  if(language==='en'){
    if(km>=1e9)return clean(km/1e9)+' billion km'
    if(km>=1e6)return clean(km/1e6)+' million km'
    return digits.format(km)+' km'
  }
  if(km>1e8)return clean(km/1e8)+' 亿公里'
  if(km>1e7)return Math.round(km/1e4)+' 万公里'
  return clean(km/1e4)+' 万公里'
}
export function lightText(km:number,language:Language='zh'){
  const t=km/C
  const en=language==='en',s=en?' s':' 秒',min=en?' min':' 分',h=en?' h':' 小时'
  if(km>100*lightYear)return digits.format(km/lightYear)+(en?' yr':' 年')
  if(km>lightYear*.5)return (km/lightYear).toFixed(2)+(en?' yr':' 年')
  if(t>=86400)return clean(t/86400)+(en?' days':' 天')
  if(t<10)return t.toFixed(2)+s
  const sec=Math.round(t)
  if(sec<60)return sec+s
  if(sec<3600)return Math.floor(sec/60)+min+' '+sec%60+s
  const m=Math.round(t/60)
  return Math.floor(m/60)+h+' '+m%60+min
}
function line(g:Ink,p:XY,q:XY,color:string,width=1){
  g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineWidth=width;g.strokeStyle=color;g.stroke()
}
function dot(g:Ink,p:XY,r:number,fill:string,stroke='',width=1){
  g.beginPath();g.arc(p[0],p[1],r,0,Math.PI*2)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function type(g:Ink,s:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='left',face='sans'){
  g.font=face==='mono'?('400 '+size+'px Plex,monospace'):((face==='bold'?'550 ':'400 ')+size+'px '+family)
  g.fillStyle=color;g.textAlign=align;g.textBaseline='middle'
  g.fillText(s,x,y)
}
function chartShade(g:Ink){
  g.save();g.translate(5,8);g.scale(219,172)
  const veil=g.createRadialGradient(0,0,0,0,0,1)
  veil.addColorStop(0,'rgba(1,5,12,.85)');veil.addColorStop(.53,'rgba(1,5,12,.6)');veil.addColorStop(1,'rgba(1,5,12,0)')
  g.fillStyle=veil;g.fillRect(-1,-1,2,2);g.restore()
}
function drawChart(g:Ink,f:Transit,language:Language){
  const en=language==='en',names=siteNames[language]
  const {leg:l}=f
  const {start:a,end:b,paths,center,scale,span,route,project,outer}=charts[l.i]
  chartShade(g)
  g.lineCap='round'
  for(let i=0;i<48;i++){
    const x=Math.cos(i*Math.PI/24),y=Math.sin(i*Math.PI/24)
    const r=i%12?107:111
    line(g,[105*x,105*y],[x*r,y*r],i%12?'#e1ecff40':'#e1ecff8c',1)
  }
  g.save()
  g.beginPath();g.arc(0,0,102,0,Math.PI*2);g.clip()
  for(const {points,body,selected} of paths){
    g.beginPath();g.moveTo(...points[0])
    for(let i=1;i<points.length;i++)g.lineTo(...points[i])
    g.closePath()
    g.strokeStyle=selected?'#b3ceea88':'#a5c0d847'
    g.lineWidth=selected?1:.7;g.stroke()
    if(!selected)dot(g,body,1.9,'#c7d8e7ab')
  }
  if(outer)dot(g,[0,0],boundaryAU*AU*scale,'','#f0b69280')
  g.restore()
  const p=project(f.position)
  g.setLineDash([3,4]);g.beginPath();g.moveTo(...a)
  for(const v of route)g.lineTo(...v)
  g.strokeStyle='#edf5ffe0';g.lineWidth=1.1;g.stroke();g.setLineDash([])
  g.beginPath();g.moveTo(...a)
  for(let i=1;i<route.length&&i<(route.length-1)*f.f;i++)g.lineTo(...route[i])
  g.lineTo(...p);g.strokeStyle=gold;g.lineWidth=1.55;g.stroke()
  g.shadowBlur=9;g.shadowColor=gold
  dot(g,[0,0],3.5,center==='sun'?gold:'#e6ebf3')
  g.shadowBlur=0
  dot(g,a,3.5,white);dot(g,b,4,'#101723',gold,1.5)
  dot(g,p,7,'#ffbc6540');dot(g,p,3,gold,'#fff8db',1.2)
  g.shadowColor='#030610';g.shadowBlur=4
  const place=(p:XY,other:XY,id:Site)=>{
    const dir=p[0]<other[0]?-1:1
    type(g,names[id],p[0]+dir*10,p[1]-4,en?14:15.5,white,dir<0?'right':'left')
  }
  place(a,b,l.from);place(b,a,l.to)
  if(center!==l.from&&center!==l.to){
    type(g,names[center],0,(a[1]+b[1])>0?-17:18,13.5,fog,'center')
  }
  const spanKm=span*.44
  const unit=l.host?1e4:AU
  const factor=10**Math.floor(Math.log10(spanKm/unit))
  const amount=[5,2,1].find(n=>n*factor<=spanKm/unit)??1
  const km=amount*factor*unit,len=km*scale
  const format=l.host?(en?digits.format(km)+' km':String(km/1e4)+' 万公里'):Number((km/AU).toPrecision(2))+' AU'
  const label=en?(l.host?names[center]+' system':outer?'Flight plane':'Ecliptic plane'):
    (l.host?names[center]+'系':outer?'航线平面':'黄道投影')
  type(g,label,-10,129,12.5,fog,'right')
  line(g,[1,129],[1+len,129],fog)
  for(const q of [1,1+len])line(g,[q,126],[q,132],fog)
  type(g,format,9+len,129,12.5,fog)
}
function readout(g:Ink,f:Transit,sec:number,language:Language){
  const l=f.leg
  const en=language==='en',names=siteNames[language]
  // Leave the data canvas transparent right up to the lettering and ticks.
  const scale=g.getTransform().a
  g.shadowColor='#000';g.shadowBlur=2.4*scale;g.shadowOffsetY=.7*scale
  if(l.to==='voyager'){
    // Only the boundary is known to the viewer. Its radius is fixed even
    // as Astra continues outwards and the distant glint comes into view.
    line(g,[0,-60],[24,-60],gold,1.4)
    type(g,names.heliosphere,35,-60,18.5,white,'left','bold')
    type(g,en?'≈':'距太阳约',0,-15,en?19:14.3,fog)
    const value=String(boundaryAU)
    const offset=en?23:72
    type(g,value,offset,-16,32,white,'left','mono')
    const unitX=offset+10+g.measureText(value).width
    type(g,'AU',unitX,-12,16,gold,'left','mono')
    if(en)type(g,'from the Sun',unitX+31,-13,14.3,fog)
    return
  }
  const solar=l.to==='heliosphere'
  const title=names[l.from]+'  →  '+names[l.to]
  const prefix=en?(solar?'≈ ':''):(solar?'示意航段约 ':'相距 ')
  const note=prefix+lengthText(l.length,language)+(en?'   ·   Light time ':'   ·   光行时 ')+lightText(l.length,language)
  const w=313
  line(g,[0,-122],[24,-122],gold,1.4)
  type(g,String(l.i+1).padStart(2,'0')+' / '+flightPlan.length,35,-122,13.5,gold,'left','mono')
  type(g,title,108,-122,en?17.5:18.5,white,'left','bold')
  const value=solar?(f.position.length()/AU).toFixed(2):digits.format(f.toKm)
  const label=en?(solar?'To Sun':'Range'):(solar?'距太阳':'距目标')
  type(g,label,0,-76,14.3,fog)
  type(g,value,62,-77,32,white,'left','mono')
  type(g,solar?'AU':'km',72+g.measureText(value).width,-73,16,gold,'left','mono')
  const passed=(f.f-l.first)/(l.last-l.first)
  line(g,[0,-43],[w,-43],'#dce9ff52',1.2)
  line(g,[0,-43],[w*passed,-43],gold,1.6)
  dot(g,[w*passed,-43],3.1,white)
  type(g,note,0,-16,en?14.8:15.6,'#e2ebf4')
  if(l.from==='moon'){
    const ratio=Math.round(l.length/earthMoon)
    type(g,en?'About '+ratio+' times the Earth–Moon distance':'约为地月间距的 '+ratio+' 倍',0,12,14,gold)
  }else if(l.to==='vesta'&&sec>beltTime-14){
    const phase=en?(sec<beltTime?'Asteroid belt ahead':'Entering the asteroid belt'):(sec<beltTime?'前方是小行星带':'进入小行星带')
    const range=(f.position.length()/AU).toFixed(2)+' AU'
    type(g,en?phase+'  ·  '+range+' from the Sun':phase+'　·　距太阳 '+range,0,12,14,gold)
  }else if(l.host){
    const km=f.position.distanceTo(locationOf(l.host))
    const range=digits.format(km)+' km'
    type(g,en?range+' from '+names[l.host]:'距'+names[l.host]+' '+range,0,12,14,gold)
  }else if(!solar){
    const range=(f.position.length()/AU).toFixed(3)+' AU'
    type(g,en?range+' from the Sun':'距太阳 '+range,0,12,14,gold)
  }else{
    type(g,en?'Heliopause at about '+boundaryAU+' AU':'日球层顶约在 '+boundaryAU+' AU 处',0,12,14,gold)
  }
}
function drawStellarChart(g:Ink,f:StellarTransit,language:Language){
  const {a,b,scale,bar,kind,paths,labels,center,project,transfer}=stellarCharts[stellarLegs.indexOf(f.leg)]
  const en=language==='en'
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)
  const p:XY=project?project(f.u,f.toKm):[a[0]+f.f*dx,a[1]+f.f*dy]
  const names=targetNames[language]
  g.lineCap='round'
  g.shadowColor='#030610';g.shadowBlur=3
  for(let i=0;i<48;i++){
    const x=Math.cos(i*Math.PI/24),y=Math.sin(i*Math.PI/24)
    const r=i%12?107:111
    line(g,[105*x,105*y],[x*r,y*r],i%12?'#e1ecff52':'#e1ecffaf',1)
  }
  for(const path of paths){
    g.beginPath();g.moveTo(...path[0])
    for(let i=1;i<path.length;i++)g.lineTo(...path[i])
    g.closePath();g.lineWidth=1;g.strokeStyle='#bdd3f195';g.stroke()
  }
  if(kind==='long'){
    for(let i=bar*scale;i<length-2;i+=bar*scale){
      const x=a[0]+dx*i/length,y=a[1]+dy*i/length
      const sx=dy*5/length,sy=-dx*5/length
      line(g,[x-sx,y-sy],[x+sx,y+sy],fog,.95)
    }
  }
  if(center){
    line(g,[-4,0],[4,0],fog);line(g,[0,-4],[0,4],fog)
  }
  if(transfer){
    if(kind==='web'){
      for(const r of [9,18,27])dot(g,b,r,'','#7bdfe85c',.84)
    }else dot(g,a,hdeRadius*scale,'#558ef329','#9cd3ff9b',1.1)
    const path=(end:number)=>{
      g.beginPath();g.moveTo(...transfer[0])
      for(let i=1;i<transfer.length&&i/(transfer.length-1)<=end;i++)g.lineTo(...transfer[i])
    }
    g.setLineDash([3,4]);path(1);g.strokeStyle=white;g.lineWidth=1.3;g.stroke();g.setLineDash([])
    path(f.u);g.lineTo(...p);g.strokeStyle=gold;g.lineWidth=1.8;g.stroke()
  }else{
    g.setLineDash([3,4]);line(g,a,b,'#f1f6ffe8',1.2);g.setLineDash([])
    line(g,a,p,gold,1.6)
  }
  for(const label of labels){
    const {id,p,dy}=label
    const planet=kind==='local'&&id!=='proxima'&&id!=='barnard'
    const name=id==='sol'&&f.leg.from!=='sol'&&!en?'太阳':planet?id.slice(-1).toLowerCase():names[id]
    const color=id==='proxima'||id==='barnard'?'#ff8672':id==='arcturus'?'#ff9447':id==='betelgeuse'?'#ff623f':
      id==='toliman'||id==='sol'?'#ffcf8d':id==='siriusA'||id==='sirius'||id==='hde'||id==='cygnus'?'#9fceff':id==='x1'?'#020308':white
    dot(g,p,planet?2.8:3.6,color)
    type(g,name,p[0],p[1]+dy,en?14.4:15,white,'center')
  }
  dot(g,b,5,'','#ffd5a2',1.2)
  g.shadowBlur=9;g.shadowColor=gold
  dot(g,p,7,'#ffbc6555');dot(g,p,3,gold,'#fff8db',1.2)
  g.shadowBlur=4;g.shadowColor='#02060d'
  const label=kind==='web'?(en?'Inner web':'内腔航线'):kind==='wind'?(en?'Flight plane':'航线平面'):en?(kind==='local'?'Orbit model':kind==='binary'?'Binary orbit':'Flight path'):
    (kind==='local'?'轨道示意':kind==='binary'?'双星轨道':'星际航线')
  const barText=bar>=lightYear?digits.format(bar/lightYear)+(en?' ly':' 光年'):bar<AU?lengthText(bar,language):digits.format(bar/AU)+' AU'
  const len=bar*scale
  type(g,label,-10,129,12.5,fog,'right')
  line(g,[1,129],[1+len,129],fog)
  for(const q of [1,1+len])line(g,[q,126],[q,132],fog)
  type(g,barText,9+len,129,12.5,fog)
}
function stellarReadout(g:Ink,f:StellarTransit,language:Language){
  const {leg:l,toKm}=f
  const en=language==='en',names=targetNames[language],w=313
  const scale=g.getTransform().a
  g.shadowColor='#000';g.shadowBlur=2.4*scale;g.shadowOffsetY=.7*scale
  const n=legs.length+stellarLegs.indexOf(l)+1
  line(g,[0,-122],[24,-122],gold,1.4)
  type(g,n+' / '+flightPlan.length,35,-122,13.5,gold,'left','mono')
  type(g,(l.to==='galactic'?(en?'Arches vista':'拱门回望点'):names[l.from])+'  →  '+names[l.to],108,-122,en?16.3:18,white,'left','bold')
  const [value,unit]=toKm>=lightYear*.1?[toKm>=100*lightYear?digits.format(toKm/lightYear):(toKm/lightYear).toFixed(3),en?'ly':'光年']:
    toKm>=AU?[toKm/AU>=100?digits.format(toKm/AU):(toKm/AU).toFixed(2),'AU']:[digits.format(toKm),'km']
  type(g,en?'Range':'距目标',0,-76,14.3,fog)
  type(g,value,62,-77,32,white,'left','mono')
  type(g,unit,72+g.measureText(value).width,-73,16,gold,'left','mono')
  const passed=(f.f-l.first)/(l.last-l.first)
  line(g,[0,-43],[w,-43],'#dce9ff52',1.2)
  line(g,[0,-43],[w*passed,-43],gold,1.6)
  dot(g,[w*passed,-43],3.1,white)
  const approx=l.simulation?(en?'Model ':'示意间距 '):(en?'≈ ':'相距约 ')
  const note=approx+lengthText(l.length,language)+(en?'   ·   Light time ':'   ·   光行时 ')+lightText(l.length,language)
  type(g,note,0,-16,en?14.8:15.6,'#e2ebf4')
  const text=l.from==='sol'?(en?'Nearest star to the Sun':'离太阳最近的恒星'):
    l.from==='centauri'?(en?'From the center of mass of Alpha Cen AB':'从南门二双星质心算起'):
    l.to==='siriusA'?(en?'Sirius is 8.61 ly from the Sun':'天狼星距太阳约 8.61 光年'):
    l.to==='arcturus'?(en?'Arcturus is 36.72 ly from the Sun':'大角星距太阳约 36.72 光年'):
    l.to==='betelgeuse'?(en?'Adopted range from the Sun · 700 ly':'距太阳约 700 光年 · 航线采用值'):
    l.to==='cygnus'?(en?'Adopted range from the Sun · 6,432 ly':'距太阳约 6,432 光年 · 航线采用值'):
    l.to==='cassiopeia'?(en?'About 11,000 ly from Earth':'距地球约 11,000 光年'):
    l.to==='crab'?(en?'Crab Nebula · 6,500 ly from the Sun':'蟹状星云 · 距太阳系约 6,500 光年'):
    l.to==='galactic'?(en?'Cloud gap · 66 ly from the center':'量至云隙观测点 · 距银心 66 光年'):
    l.to==='arches'?(en?'Survey mark · core 10 ly farther on':'距星团观测点 · 核心还在前方约 10 光年'):
    l.to==='wr104'?(en?'From the Pillars to the binary center of mass':'从创生之柱量至双星质心'):
    l.to==='eagle'?(en?'Range to M16’s near edge · Pillars 35 ly beyond':'距星云近侧边缘 · 创生之柱还在深处约 35 光年'):
    l.to==='neutron'?(en?'Range to the neutron star’s center':'剩余距离量至中子星中心'):
    l.to==='x1'?(en?'Range to the black hole’s center':'剩余距离量至黑洞中心'):
    l.to==='barnardD'?(en?'Circular orbit model':'按圆轨道估算'):
    l.simulation?(en?'Planet positions are illustrative':'行星方位为示意'):
    l.to==='proximaD'?(en?'Circular orbit model':'按圆轨道估算'):
    l.to==='rigil'?(en?'From Proxima to the central pair':'从比邻星飞向双星'):
    (en?'A and B orbit a common center of mass':'A、B 两星绕共同的质心运行')
  type(g,text,0,12,14,gold)
}
// The two small live canvases can move independently of the playback tools.
// The 4K master uses exactly the same drawing code on the full frame.
type Panel={x:number,y:number,s:number,upper:boolean}
function layout(w:number,h:number,leg:Passage['leg'],interactive:boolean){
  const portrait=w/h<.94
  const pad=w*(portrait?.066:.048)
  let s=portrait?Math.min(w/410,h/696,Math.max(.9,w/693,h/918)):Math.min(w/935,h/534,Math.max(w/1610,h/956,.946))
  // Reserve the right margin next to the readout on very short phones.
  if(interactive&&portrait&&h<550)s=Math.min(s,(w-pad-110)/331)
  // Keep the scale and range visible throughout both transfers. A rises
  // on the right, and Astra crosses to that side after rounding the limb.
  const binary=portrait&&(leg.to==='siriusA'||leg.to==='siriusB'||leg.to==='arcturus'||leg.to==='betelgeuse'||leg.to==='cygnus'||leg.to==='x1'||leg.to==='cassiopeia'||leg.to==='neutron'||leg.to==='crab'||leg.to==='eagle'||leg.to==='wr104'||leg.to==='arches'||leg.to==='galactic')
  let q=s*(binary?.707:portrait?.772:.95)
  // Keep the centre of the shot clear on short phones. On wide screens
  // the two high dials sit opposite the prompt, above the distance scale.
  if(interactive)q=Math.min(q,portrait?Math.max(.46,(h-145)/885):Math.max(.48,(h*.68-114)/253))
  // On the short portrait crossing to Sirius B the primary travels
  // down the upper middle of the shot. Keep both Sirius charts at left.
  const siriusPair=interactive&&portrait&&(leg.to==='siriusA'||leg.to==='siriusB')
  if(siriusPair)q=Math.min(q,w/725)
  const roomAboveReadings=h>=225+253*q+156*s
  const upper=portrait||((!interactive||roomAboveReadings)&&(leg.from==='jupiter'||leg.from==='mercury'))
  const bottom=h-Math.max(36,h*(portrait?.094:.085))
  const top=interactive&&portrait?Math.max(.17*h,74+110*q):
    binary?Math.max(.182*h,70+110*q):portrait?Math.max(.235*h,74+110*q):h*.064+111*q
  const data:Panel={x:pad,y:bottom,s,upper:false}
  const inset=siriusPair?w*.04+111*q:pad+(binary?136:139)*q
  const left=siriusPair||(binary&&leg.to==='siriusA')||(interactive&&upper&&!portrait)
  const chart:Panel={x:left?inset:w-inset,y:upper?top:bottom-130*q,s:q,upper}
  return {data,chart}
}
function panels(w:number,h:number,sec:number,interactive=false){
  const f=stellarTransit(sec)??transitAt(sec)
  if(!f)return
  const alpha=pulse(...f.leg.navigation,sec)
  if(alpha<.001)return
  const {data,chart}=layout(w,h,f.leg,interactive)
  return {data,chart:f.leg.to==='voyager'?null:chart,f,alpha}
}
function paint(g:Ink,frame:Panel,alpha:number,f:Passage,sec:number,chart:boolean,language:Language){
  g.save()
  g.translate(frame.x,frame.y);g.scale(frame.s,frame.s)
  g.globalAlpha=alpha
  if('surge' in f){
    if(chart)drawStellarChart(g,f,language)
    else stellarReadout(g,f,language)
  }else if(chart)drawChart(g,f,language)
  else readout(g,f,sec,language)
  g.restore()
}
export function paintNavigation(g:Ink,w:number,h:number,sec:number,language:Language='zh'){
  const p=panels(w,h,sec)
  if(!p)return false
  paint(g,p.data,p.alpha,p.f,sec,false,language)
  if(p.chart)paint(g,p.chart,p.alpha,p.f,sec,true,language)
  return true
}

function panelRenderer(canvas:HTMLCanvasElement,chart:boolean){
  const g=canvas.getContext('2d')!
  // Only the corner surfaces are allocated. Anchor in local coordinates.
  const [left,top,width,height]=chart?[225,168,450,350]:[110,258,655,414]
  let last=''
  return (panel:Panel,f:Passage,alpha:number,sec:number,language:Language)=>{
    const density=Math.min(2,devicePixelRatio)
    const {x,y,s,upper}=panel
    const key=[x,Math.round(y),s,upper,density,viewport.width,viewport.height].join('/')
    if(key!==last){
      const w=Math.ceil(width*s*density),h=Math.ceil(height*s*density)
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      canvas.style.width=w/density+'px'
      canvas.style.height=h/density+'px'
      canvas.style.left=Math.round(x-left*s)+'px'
      canvas.style.top=Math.round(y-top*s)+'px'
      // Only the ink inside the transparent canvas needs to clear a
      // camera cutout. In reverse landscape the cutout changes sides.
      const onLeft=x<viewport.width/2
      const gap=(onLeft?x:viewport.width-x)-(chart?111*s:0)
      const safe=onLeft?'--safe-left':'--safe-right'
      const shift='max(0px, calc(var('+safe+') + 6px - '+Math.floor(gap)+'px))'
      canvas.style.setProperty('--avoid',onLeft?shift:'calc(-1 * '+shift+')')
      const foot=chart?139:22
      canvas.style.setProperty('--below',Math.round(viewport.height-y-foot*s-17)+'px')
      canvas.style.setProperty('--above',Math.round(y-114*s-9)+'px')
      if(chart){
        // Exclude the transparent margin of the chart canvas.
        canvas.style.setProperty('--chart-room',Math.floor(viewport.width-x-140*s)+'px')
      }else{
        // The asteroid belt is crossed mid-leg. Leave space for its title
        // above the live range, even when playback controls are visible.
        const player=canvas.parentElement!
        player.style.setProperty('--range-left','max('+Math.round(x)+'px, calc(var(--safe-left) + 6px))')
        player.style.setProperty('--range-top',
          'max('+Math.ceil(viewport.height-y+134*s)+'px, calc(var(--controls-edge,100px) + '+Math.ceil((134+foot)*s+17)+'px))')
      }
      canvas.classList.toggle('upper',upper)
      last=key
    }
    g.clearRect(0,0,canvas.width,canvas.height)
    const z=s*density
    paint(g,{x:left*z,y:top*z,s:z,upper},alpha,f,sec,chart,language)
  }
}
export function navigationDisplay(data:HTMLCanvasElement,chart:HTMLCanvasElement){
  const values=panelRenderer(data,false),map=panelRenderer(chart,true)
  return (sec:number,enabled:boolean,language:Language)=>{
    const p=enabled&&panels(viewport.width,viewport.height,sec,true)
    if(!p){
      if(!data.hidden)chart.hidden=data.hidden=true
      return false
    }
    if(data.hidden)data.hidden=false
    values(p.data,p.f,p.alpha,sec,language)
    if(p.chart){
      if(chart.hidden)chart.hidden=false
      map(p.chart,p.f,p.alpha,sec,language)
    }else if(!chart.hidden)chart.hidden=true
    return true
  }
}
