import {stellarKeyTime,stellarScreenTime} from './stellarClock.ts'
import {Quaternion,Euler} from 'three'
import {AU,binaryBearing,centauriKeys,discAtRange,orbitPoints,proximaLY,separationAB,starIds,stellarLegs,stellarTransit,stops,type StarId,type StellarTransit,type StellarTarget,type Target} from './centauri.ts'
import {halfH,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {trinity} from './trinity.ts'

// Horizontal and vertical offsets in fractions of the camera gate, then
// depth, tilt, unwrapped bearing and bank. The cartwheel at the red dwarf
// reveals the dish, then the arrays catch the light at their trailing edge.
export const centauriCamera:Track=[
  [798,.02,.01,113,11,-169,21],[805,.007,.047,161,6,-174,13],
  // Slip past the deployed panels, stay behind as the probe recedes
  // across the Galactic plane, then slowly catch up to it.
  [809,-.117,.094,63,-6,-206,3],[812.8,-.215,.109,26,-13,-235,-13],
  [815.4,-.192,.052,48,-9,-219,-24],[818.6,-.106,-.031,164,-9,-210,-29],
  [823,-.033,-.058,476,-10,-205,-8],[827,.016,-.054,552,-6,-202,11],
  [831,.044,-.018,405,-4,-197,19],[835,-.012,.014,151,1,-179,7],
  [839,-.078,.024,64,9,-150,15],
  [847,-.193,.019,48,11,-168,25],[854,-.245,.104,72,-16,-217,3],
  [861,-.149,.175,92,-17,-273,-18],[866,.084,.096,119,1,-318,-28],
  [871,.2,.119,64,12,-339,-15],[876,.245,.045,26,-13,-414,13],
  [881,.163,.092,37,-3,-492,22],[887,.05,.155,57,14,-542,34],
  [893,-.157,.103,50,3,-554,17],[898,-.228,.026,44,7,-530,-6],
  [904,-.121,.223,92,-16,-573,-31],[910,.088,.188,63,-12,-623,-13],
  [915,.209,.039,29,-8,-675,18],[919,.256,.018,38,6,-740,14],
  [924,.093,-.003,55,13,-821,-12],[930,-.148,.093,50,1,-885,-21],
  [935,-.223,.127,52,8,-896,-13],[941,-.164,.217,87,-13,-935,22],
  [948,.067,.117,115,12,-985,36],[953,.212,.106,66,6,-1068,9],
  [958,.211,.007,33,-17,-1114,-14],[964,.118,.051,44,-5,-1203,-26],
  [971,-.159,.132,83,7,-1250,-12],[979,-.217,.015,45,-8,-1282,13],
  [988,-.119,-.044,31,-4,-1242,27],[996,-.241,.053,63,9,-1264,4],
  [1003,-.243,.083,92,5,-1311,-14],[1009,-.135,.19,112,-18,-1347,-32],
  [1015,.137,.146,77,-8,-1405,2],[1021,.243,.033,31,6,-1493,26],
  [1026,.218,.104,36,15,-1552,19],[1033,.013,.15,54,12,-1607,-4],
  [1040,-.169,.112,50,7,-1647,-24],[1046,-.252,.011,67,16,-1618,-16],
  [1052,-.159,.181,116,8,-1661,26],[1058,.112,.16,92,-10,-1702,12],
  [1062,.244,.08,52,-18,-1743,-14],[1067,.22,.143,34,-7,-1797,-23],
  [1071,.099,.241,38,-13,-1846,-13],[1076,-.003,.291,64,-9,-1923,16],
  [1083,-.149,.303,93,7,-1971,26],[1089,.02,.301,103,3,-2012,14],
  [1094,.211,.348,88,-13,-2051,-17],[1098,.279,.342,78,-6,-2084,-24],
  [1101,.203,.152,45,-15,-2093,-15],[1105,-.136,.072,25,-12,-2069,-14]
]
export function stellarFraming(sec:number,ar:number){
  const t=stellarKeyTime(sec)
  const [u,v,depth,tilt,bearing,bank]=track(t,centauriCamera)
  const narrow=smooth(1.34,.5,ar)
  // In the wide shot keep both solar wings in the open sky above the
  // pair. A portrait lens otherwise puts the probe directly over A.
  const wide=pulse(1071,1082,1099,1104,t)
  const coast=pulse(813,822,831,839,t)
  // On a phone the two distant glints lie just above the approaching
  // wing. Pass below them to keep both sightlines clear.
  const dip=.089*narrow*pulse(806,812,814,819,t)
  return {
    x:u*(1-.31*narrow),y:mix(v*(1-.277*narrow)-.069*narrow,v-.024*narrow,wide)-dip,
    z:depth*(1+narrow*(.61-.48*coast)),rx:tilt*rad,ry:bearing*rad,rz:bank*rad
  }
}
export const stellarSky:Track=[
  [798,4.56,.113,.358,1.23],[810,4.615,.082,.328,1.44],
  [816,4.754,.128,.467,1.23],[821,4.783,.149,.515,1.55],
  [830,4.793,.154,.532,1.48],[834,4.856,.179,.413,1.21],
  [841,5.155,.217,-.168,.99],
  [852,5.27,.17,-.24,.65],[864,6.15,-.048,-.377,.261],[879,6.987,-.19,.12,.42],
  [892,7.344,-.076,.45,.65],[905,7.856,.136,.282,.722],[918,8.882,.189,-.116,.672],
  [933,9.502,-.104,-.25,.79],[945,10.018,.215,-.051,.613],[959,10.64,.103,.312,.92],
  [974,11.076,.057,.061,1.14],[991,11.189,-.12,-.303,.68],[1009,11.946,-.32,-.158,.206],
  [1024,12.84,.134,.247,.53],[1037,13.285,.027,.151,.61],[1050,13.8,-.11,-.183,.38],
  [1061,14.23,.119,-.15,.43],[1076,14.53,.017,.179,.713],[1093,14.278,-.104,.335,.78],
  [1105,13.96,.025,.562,.77]
]

// The background stars have finite model distances. Move along one fixed
// world-space sightline for the crossing, even when the lens turns. Keep
// the new vantage point on arrival, including after a direct chapter seek.
const reference=824.5,referenceTime=stellarScreenTime(reference)
const [heading,pitch,roll]=track(reference,stellarSky)
const attitude=new Euler(pitch,heading,roll,'YXZ')
export function crossingAxis(ar:number){
  const p=targetViews(referenceTime,ar).list.find(v=>v.id==='proxima')!
  return screen(p.x,p.y,1,ar).normalize().applyEuler(attitude)
}
// Retain the third side of the parallax triangle after the second hop.
// Use the same on-sky position angle as the distant AB glint below.
export function centauriAxis(ar:number){
  const line=crossingAxis(ar)
  const across=V(.916,.4,0).applyEuler(attitude).projectOnPlane(line).normalize()
  return line.multiplyScalar(Math.cos(binaryBearing(0))).addScaledVector(across,Math.sin(binaryBearing(0)))
}
export function binaryProgress(t:number,f:StellarTransit|null){
  if(t>=stops.rigil)return 1
  if(f?.leg.to!=='rigil')return 0
  return (f.f-f.leg.first)/(f.leg.last-f.leg.first)
}
export function crossingDistance(t:number,f:StellarTransit|null){
  if(t>=stops.proxima)return proximaLY
  if(f?.leg.from!=='sol')return 0
  return proximaLY*(f.f-f.leg.first)/(f.leg.last-f.leg.first)
}

// Resolve the small distant discs on both sides of every handover. The
// next planet drifts in from beyond the gate before the transfer starts.
const [,toD,toB,,toCompanion]=stellarLegs
const dIn=discAtRange('proximaD',toD.length*(1-toD.first))
const dOut=discAtRange('proximaD',toB.length*toB.last)
const bIn=discAtRange('proximaB',toB.length*(1-toB.first))
const fromProxima=(f:number)=>orbitPoints.proximaD.clone().lerp(orbitPoints.proximaB,f).length()
const hostD=discAtRange('proxima',toD.length*toD.last)
const hostB=discAtRange('proxima',fromProxima(toB.last))
const remoteA=discAtRange('rigil',toCompanion.length*toCompanion.last)
const remoteB=discAtRange('toliman',toCompanion.length*(1-toCompanion.first))
// Diameter is in screen heights. Zero on a transfer means a measured
// range takes over, down to an unresolved point-spread function.
const views:Record<Target,Track>={
  proxima:[
    [800,.081,.024,0],[826,.159,.066,0],[841,.151,.049,0],[850,.134,.041,.275],
    [854,.143,.06,.669],[858,.186,-.005,1.032],[862,.268,-.224,1.539],
    [866,.008,-.517,1.921],[870,-.309,-.104,1.544],[874,-.235,.048,.97],
    [879,-.176,.047,.63],[886,-.298,.108,0],[895,-.32,.154,hostD],
    [899,-.306,.114,.063],[904,-.207,.032,.063],[911,.17,.171,.063],
    [917,.334,.187,discAtRange('proxima',fromProxima(toB.first))],[926,.361,.133,.05],[933,.337,.045,hostB],
    [939,.249,.157,.0375],[945,-.076,.264,.0375],[952,-.192,.082,.0375],
    [959,-.372,.098,hostB],[964,-.323,.142,0],[977,-.735,.183,.000001],
    [1015,-.761,.126,0],[1043,-.714,.228,0],[1067,-.655,-.101,0]
  ],
  proximaD:[
    [871,.923,.17,dIn],[876,.454,.156,dIn],[879,.302,.131,dIn],[888,.245,.039,0],[895,.138,.04,.25],
    [899,.132,.049,.609],[903,.176,-.043,1.117],[907,.028,-.421,1.54],
    [911,-.264,-.168,1.31],[914,-.23,.013,.825],[917,-.173,.042,.46],
    [923,-.218,.14,0],[933,-.63,.101,dOut],[940,-.91,.054,dOut]
  ],
  proximaB:[
    [910,.934,.088,bIn],[914,.569,.17,bIn],[917,.368,.161,bIn],[927,.242,.033,0],[933,.154,.05,.255],
    [938,.133,.016,.682],[942,.165,-.045,1.079],[946,.272,-.39,1.545],
    [949,.002,-.529,1.683],[953,-.223,-.163,1.268],[959,-.13,.021,.48],
    [967,-.269,.121,0],[979,-.871,.056,0],[999,-.92,.003,0]
  ],
  rigil:[
    [800,1.1,.15,0],[850,1.1,.15,0],
    [884,.958,.11,0],[906,.595,.025,0],[938,.507,.032,0],
    [955,.362,.207,0],[969,.193,.089,0],[984,.117,.043,0],[994,.126,.039,0],
    [999,.119,.048,.292],[1003,.114,.05,.745],[1008,.231,-.076,1.167],
    [1011,.194,-.352,1.592],[1014,-.014,-.511,1.857],[1018,-.264,-.105,1.199],
    [1023,-.165,.052,.56],[1030,-.324,.134,0],[1037,-.4,.182,0],[1043,-.31,.112,remoteA],
    [1053,-.283,.213,remoteA],[1060,-.491,.202,remoteA],[1067,-.318,.13,remoteA]
  ],
  toliman:[
    [959,.59,.247,0],[987,.344,.124,0],[999,.366,.103,remoteB],[1004,.408,.152,remoteB],
    [1011,.61,.204,remoteB],[1019,.434,.168,remoteB],[1023,.328,.08,remoteB],
    [1035,.192,.045,0],[1043,.156,.02,.31],[1047,.151,-.019,.668],
    [1052,.26,-.205,1.42],[1055,.037,-.38,1.625],[1059,-.311,-.04,1.31],
    [1063,-.212,.012,.935],[1067,-.102,.026,.651]
  ]
}
export type View<T extends StellarTarget=Target>={id:T,x:number,y:number,d:number,depth:number,flux:number}
export function targetViews(sec:number,ar:number,f:StellarTransit|null=stellarTransit(sec)){
  const t=stellarKeyTime(sec)
  const narrow=smooth(1.24,.48,ar)
  const w=Math.min(1,ar/1.12)
  const system=t>=centauriKeys.triad?trinity(t,ar):null
  const list:View[]=[]
  for(const id of [...starIds,'proximaD','proximaB'] as const){
    const planet=id==='proximaD'||id==='proximaB'
    const frames=views[id]
    if(t<frames[0][0]||(!system&&t>frames.at(-1)![0])||(system&&planet))continue
    let [x,y,d]=track(t,frames)
    const companion=id==='toliman'
    let flux=smooth(800,810,t)*(companion?.55:1)
    if(id==='proxima')flux*=1-smooth(968,977,t)
    if(f){
      if(id===f.leg.to)d=discAtRange(id,f.toKm)
      if(id===f.leg.from)d=discAtRange(id,f.fromKm)
      if(id==='proxima'&&f.leg.to==='proximaB')d=discAtRange(id,fromProxima(f.f))
      if(id==='proxima'&&f.leg.from==='proximaB')d=discAtRange(id,fromProxima(toB.last)+Math.max(0,f.fromKm-f.leg.first*f.leg.length))
      if(companion&&f.leg.to==='rigil'){
        // Resolve B out of the common glint. The maximum apparent split
        // is limited by the 18 AU baseline until the camera turns at A.
        const [ax,ay]=track(t,views.rigil)
        const km=separationAB*AU
        const angularExtent=2*halfH*Math.hypot((x-ax)*ar,y-ay)
        const split=km/Math.hypot(km,angularExtent*f.toKm)
        x=mix(ax,x,split);y=mix(ay,y,split)
        d=discAtRange(id,Math.hypot(km,f.toKm))
        flux*=smooth(.00145,.009,angularExtent*split)
      }
    }
    if(planet)flux=pulse(frames[0][0],frames[0][0]+2.4,frames.at(-1)![0]-6,frames.at(-1)![0],t)
    if(!d&&flux===0&&!system)continue
    // Keep a full disc in portrait on approach, then allow the limb to
    // fill the frame as the probe passes. The magnification is continuous.
    const close=smooth(.62,1.36,d)
    x*=1-narrow*(.32-.27*close)
    y+=narrow*(.072-.1*close)
    if(id==='proxima')y-=.155*smooth(1.48,.83,ar)*pulse(856.1,860.5,863,868.5,t)
    const framing=mix(w,1,.66*close)
    d*=framing
    if(id==='rigil'&&f?.leg.from==='sol'){
      // At this scale AB is one point, about 2.2° from C at departure.
      // Rotate the sightline through the angle of the parallax triangle
      // before projecting it, so its retreat also works on a narrow lens.
      const [cx,cy]=track(t,views.proxima)
      const line=screen(cx*(1-narrow*.32),cy+narrow*.072,1,ar).normalize()
      const across=V(.916,.4,0).projectOnPlane(line).normalize()
      const angle=binaryBearing(f.fromKm)
      line.multiplyScalar(Math.cos(angle)).addScaledVector(across,Math.sin(angle))
      if(line.z>=0)continue
      x=-line.x/(line.z*2*halfH*ar);y=-line.y/(line.z*2*halfH)
    }
    let depth=planet?2550:8600
    if(system&&!planet){
      const wide=system[id],k=id==='proxima'?system.third:system.entrance
      x=mix(x,wide.x,k);y=mix(y,wide.y,k)
      d=mix(d,wide.d,k)
      depth=mix(depth,wide.depth,k)
      flux=mix(flux,1,k)*system.fade
    }
    if(Math.abs(x)-d/ar<.78&&(d>1e-7||flux>0))list.push({id,x,y,d,depth,flux})
  }
  return {list,system}
}

const phases:Record<'proximaD'|'proximaB',Track>={
  proximaD:[[879,-1,.3,.59],[895,-1,.35,.63],[902,-.98,.22,.39],[908,-.32,.69,-.35],
    [912,.85,.22,.18],[917,1,.27,.63],[933,.86,.31,.706]],
  proximaB:[[917,1,.4,.67],[933,.81,.21,.48],[940,.75,.37,.16],[946,-.1,.73,-.54],
    [950,-.78,.35,-.15],[955,-.764,.325,.489],[964,-.6,.23,.82],[999,-.68,.26,.65]]
}
export function phaseLight(id:'proximaB'|'proximaD',sec:number){
  const [x,y,z]=track(sec,phases[id])
  return V(x,y,z).normalize()
}
export function heatPulse(sec:number){
  return pulse(860.85,861.34,861.61,865.85,sec)+.24*pulse(866,866.8,867.3,869,sec)
}

// Angular diameter grows exponentially on a long approach. Start the
// lens response in stops while the photosphere is still a pinprick.
// The same function runs in reverse when a star falls astern.
export function stellarGlare(d:number){
  const stops=Math.log2(Math.max(d,.0008)/.0008)
  return (.09*smooth(0,5,stops)+.21*smooth(2.8,7.4,stops)+.23*smooth(.035,.21,d))
    *smooth(1.257,.32,d)
}

export const activePole=V(-.909,.395,.153).normalize()
export const starMotion={
  barnard:{spin:-.014,apex:1214.6,tilt:-9,bearing:40},
  proxima:{spin:.033,apex:861.4,tilt:6,bearing:24},
  rigil:{spin:-.026,apex:1010,tilt:-8,bearing:34},
  toliman:{spin:.035,apex:1052,tilt:14,bearing:17}
}
// At closest approach the feet of the largest magnetic loop must be on
// the visible hemisphere. On tall screens use the upper limb instead of
// letting the flare disappear beyond the left edge. This is a single
// orientation per lens, so no region slides relative to the star.
export function orientStar(id:StarId,ar:number){
  const view=targetViews(stellarScreenTime(starMotion[id].apex),ar).list.find(v=>v.id===id)!
  return orientArc(id,ar,view)
}
export function orientArc(id:keyof typeof starMotion,ar:number,{x,y,d}:View<StellarTarget>){
  const {tilt,bearing}=starMotion[id]
  const pole=activePole.clone().applyAxisAngle(V(0,0,1),tilt*rad)
  const eye=screen(x,y,1,ar).normalize().negate()
  const phi=mix(bearing,77,id==='barnard'?smooth(1.83,.595,ar):smooth(1.58,.405,ar))*rad
  const tangent=V(-Math.cos(phi),Math.sin(phi),0).projectOnPlane(eye).normalize()
  const cosine=d*halfH/Math.hypot(1,d*halfH)+(id==='proxima'?.112:id==='barnard'?.121:.063)
  const normal=eye.multiplyScalar(cosine).addScaledVector(tangent,Math.sqrt(1-cosine*cosine))
  return new Quaternion().setFromUnitVectors(pole,normal)
}
export function stellarSpin(id:keyof typeof starMotion,time:number){
  const {apex,spin,tilt}=starMotion[id],age=time-apex
  if(id==='barnard')return new Euler(.055*Math.sin(.095*age),spin*age,tilt*rad+.064*Math.sin(.117*age),'ZXY')
  return new Euler(.087*Math.sin(.113*age),spin*age+.147*Math.sin(.17*age),
    tilt*rad+.124*Math.sin(.12*age),'ZXY')
}
