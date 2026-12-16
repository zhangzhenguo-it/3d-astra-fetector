// Camera, navigation and the accretion renderer all work in one moving
// binary frame. Keep the last few thousand km in double precision here,
// before passing the *relative* position of the observer to the GPU.
import {Matrix4,Quaternion,type Vector3} from 'three'
import {redAxes,redViews,redFraming} from './betelgeuseView.ts'
import {redRadius} from './betelgeuse.ts'
import {casLegLY,casPosition,cygnusPosition,lightYear} from './astrometry.ts'
import {casDeparture,casKeys} from './cassiopeia.ts'
import {stellarKeyTime} from './stellarClock.ts'
import {stellarTransit,logRangeRate} from './centauri.ts'
import {arrivalGap,arrivalImpact,arrivalR,approachRates,cygnus,cygnusKeys,cygnusStops,
  hdeRadius,massFraction,orbitView,pairDiameter,pairGap,pairRadii,phaseAt,transferStart} from './cygnus.ts'
import {halfH,horizonY,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'

const forward=V(0,0,-1),axis=V(0,0,1)
const arrival=cygnusKeys.cygnus
const date=(sec:number)=>stellarKeyTime(sec)-arrival
function orbitBasis(t:number){
  const {eye,right,up}=orbitView(t)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,up,eye))
}
export function cygnusAxes(ar:number){
  const previous=redAxes(ar)
  const last=redViews(cygnusStops.cygnusFlight,ar,previous)
  const target=cygnusPosition.clone().applyQuaternion(previous.previous.toSky)
  const heading=target.clone().sub(last.sky).normalize()
  const intercept=new Quaternion().setFromUnitVectors(forward.clone().applyQuaternion(last.q),heading)
    .multiply(last.q)
  const toSky=intercept.multiply(orbitBasis(0).invert())
  const outbound=casPosition.clone().applyQuaternion(previous.previous.toSky).sub(target).normalize()
  const dustStart=previous.dustOffset(cygnusKeys.cygnusFlight,last.sky)
  const dustOffset=(cue:number,p:Vector3)=>dustStart+(cue-cygnusKeys.cygnusFlight)*.37+p.distanceTo(last.sky)*.013
  return {previous,last,target,heading,toSky,outbound,dustOffset}
}
type Axes=ReturnType<typeof cygnusAxes>

// Kiloparsec pullback, survey of the binary, and the dip into the wind.
// The ship slides to the edge at maximum magnification, leaving the full
// circumference of the shadow and all the secondary images unobscured.
const chase:Track=[
  [-169,.029,.098,274,9,-1203,14],[-163,.066,.074,334,8,-1178,16],
  [-154,-.029,.032,142,-4,-1137,-4],[-146,-.158,.004,36,-15,-1092,-24],
  [-141,-.189,.033,25,-9,-1050,-12],[-132,-.135,.067,87,6,-1006,6],
  [-124,-.067,.044,462,14,-979,19],[-119,-.025,.019,1280,9,-953,12],
  [-103,-.008,.006,1570,2,-937,4],[-81,.024,-.008,1650,-3,-913,-5],
  [-64,.047,.016,1420,-5,-891,-8],[-57,.034,.037,1260,-2,-877,-2],
  [-49,-.013,.043,847,7,-848,10],[-40,-.113,.005,265,15,-801,22],
  [-33,-.209,-.036,53,4,-759,6],[-27,-.218,.006,22,-13,-713,-19],
  [-20,-.149,.088,39,-16,-673,-23],[-13,-.171,.114,68,-1,-626,2],
  [-6,-.207,.077,52,14,-574,24],[0,-.224,.084,57,11,-538,19],
  [8,-.267,.147,108,-8,-483,-9],[17,-.249,.231,173,-14,-429,-24],
  [27,-.213,.165,96,6,-372,13],[36,-.204,.078,48,17,-319,29],
  [44,-.136,.157,86,2,-272,6],[51,-.029,.232,155,-12,-217,-20],
  [59,.097,.196,117,-9,-158,-14],[66,.185,.116,59,9,-113,16],
  [73,.239,.08,37,16,-72,27],[81,.226,.171,88,2,-28,7],
  [89,.143,.245,154,-15,17,-24],[97,.057,.198,96,-8,68,-8],
  [105,-.111,.088,61,13,124,21],[112,-.207,.029,41,16,168,29],
  [119,-.226,.093,31,1,215,3],[127,-.144,.173,65,-16,269,-25],
  [135,-.091,.142,103,-10,317,-17],[144,-.189,.064,52,11,369,18],
  [151,-.245,.099,56,16,413,27],[159,-.264,.197,91,5,457,9],
  [168,-.288,.244,144,-14,515,-22],[178,-.298,.136,197,-6,577,-9],
  [186,-.26,.034,134,12,635,19],[194,-.251,.11,94,15,684,27],
  [204,-.276,.203,155,-4,745,2],[214,-.307,.215,214,-15,813,-24],
  [225,-.299,.167,174,3,874,7],[235,-.263,.074,97,14,939,24],
  [244,-.235,.069,67,6,986,12],[252,-.193,.147,48,-11,1030,-19],
  [260,-.146,.207,81,-15,1077,-26],[268,-.061,.214,151,4,1126,8],
  [276,.065,.18,113,16,1171,27],[284,.188,.089,64,9,1220,14],
  [293,.223,.015,41,-9,1275,-16],[300,.166,.042,31,-15,1316,-23],
  [306,.076,.111,27,-4,1358,-6],[312,-.018,.12,84,11,1392,16],
  [318,-.061,.089,286,14,1425,19],[324,-.045,.052,938,5,1447,9]
]
export function cygnusWide(sec:number){
  const t=date(sec)
  return pulse(-134,-119,-59,-41,t)+smooth(309,323,t)
}
const narrowGate=(ar:number)=>smooth(1.18,.68,ar)
const lowGate=(height:number)=>smooth(878,396,height)
// Keep the critical curve above stacked captions in portrait, or left
// of the instrument column in a very short landscape. Reserve the same
// space when data fades out, so toggling the HUD never moves the sky.
function shadowGate(ar:number,height:number){
  const w=ar*height
  const stack=smooth(1.11,.98,ar)*smooth(741,690,w)
  const side=(1-stack)*smooth(1150,840,w)
  const small=side*smooth(907,555,w)*smooth(631,320,height)
  const rows=height<790?188+Math.min(180,Math.max(157,w*.44)):202+Math.min(232,Math.max(201,w*.56))
  const room=1-rows/height
  const scale=Math.min(1,ar/.93)*.782
  const magnification=mix(1,Math.min(1,Math.max(.29,1.34*(room-.111))/scale),stack)-small*.247
  const clearance=.264*magnification*scale+.5-room+.032
  const up=stack*Math.max(0,clearance-.092-.066*lowGate(height))+
    .074*side*smooth(1.65,1,ar)*smooth(993,738,height)+.038*small
  return {magnification,up,side,small,stack}
}
export function cygnusFraming(sec:number,ar:number,height=860){
  const t=date(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const narrow=narrowGate(ar),low=lowGate(height),thin=smooth(1.38,.43,ar)
  const coast=pulse(-169,-158,-8,0,t)+pulse(104,112,143,151,t)
  const clear=pulse(-9,0,100,110,t)+pulse(142,151,290,300,t)
  const close=pulse(140,160,234,254,t)
  const up=clear*mix(.218*low,.086+.094*low,narrow)
  const rig={
    x:x*(1-.1*thin)-.026*coast*thin,
    y:y+up*(1-2.58*y)+coast*mix(.147*low,-.063+.092*low,narrow)+
      close*(.027+.104*narrow)*(1-low*.34),
    z:z*(1+thin*(.83-.65*cygnusWide(sec)+.72*coast+.52*close)),
    rx:pitch*rad,ry:yaw*rad,rz:bank*rad
  }
  if(t< -163){
    rig.ry+=10*Math.PI // unwrap the five extra turns during the red supergiant pass
    const old=redFraming(sec,ar,height),f=smooth(-169,-163,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}

// [time, range to tracking point in separations, X of tracking point].
// The point of interest migrates from the barycentre to the donor, along
// the stellar wind and finally onto the compact object. Interpolate the
// *log* of range, preserving the velocity at both navigation boundaries.
const survey:Track=[
  [0,arrivalGap,massFraction],[8,3.87,massFraction],[18,3.03,massFraction],
  [28,2.85,massFraction],[36,2.55,.25],[42,1.56,.08],[49,.84,0],
  [56,.579,0],[61,.538,0],[66,.584,.009],[73,.81,.071],[79,1.37,.239],
  [86,2.34,.485],[92,2.09,.56],[99,1.48,.724],[106,.83,.96],[112,transferStart,1]
].map(([t,r,x])=>[t,Math.log(r),x])
const closePass:Track=[
  [151,arrivalR],[159,55],[169,31],[176,24.5],[185,30.4],[194,40.6],
  [202,32.1],[211,25.1],[219,22.8],[228,26.2],[236,31],[244,42.2],
  [250,78],[255,249],[261,3490],[267,93200],[273,1.79*pairRadii],
  [277,3.22*pairRadii],[282,16*pairRadii],[287,367*pairRadii],
  [293,4160*pairRadii],[300,12500*pairRadii],[306,26800*pairRadii],
  [312,177000*pairRadii],[319,1300000*pairRadii],[324,5000000*pairRadii]
].map(([t,r])=>[t,Math.log(r)])
const pairSlopes={start:[logRangeRate(pairDiameter,approachRates.cygnus.enter),0],end:[-.063,0]}
const nearSlope={start:[logRangeRate(arrivalImpact,approachRates.x1.enter)]}
function ranges(sec:number,t:number){
  if(t<0)return [stellarTransit(sec)!.toKm/pairGap,massFraction]
  if(t<112){
    const [log,x]=track(t,survey,pairSlopes)
    return [Math.exp(log),x]
  }
  if(t<151)return [stellarTransit(sec)!.toKm/pairGap,1]
  const range=Math.exp(track(t,closePass,nearSlope)[0])/pairRadii
  return [range,1-smooth(268,277,t)*(1-massFraction)]
}

// Gate offsets, roll and exposure of the distant Milky Way.
const gate:Track=[
  [-169,.182,.044,-8,1.4],[-151,.161,.054,-3,1.65],[-139,.172,.071,6,1.46],
  [-121,.125,.043,2.07,1.42],[-109,.121,.042,2,1.43],[-80,.113,.038,1.74,1.52],
  [-59,.111,.036,1.52,1.59],[-43,.139,.055,-2,1.32],[-31,.192,.096,-14,1.06],
  [-19,.189,.058,-9,.914],[-9,.168,.067,3,.771],[0,.122,.072,9,.576],
  [10,.063,.091,12,.402],[19,.046,.061,7,.311],[29,.082,.052,-4,.325],
  [36,.125,.066,-9,.268],[43,.164,.026,-3,.168],[49,.126,-.047,13,.116],
  [56,.046,-.075,22,.063],[61,.013,-.084,14,.069],[66,-.018,-.06,1,.076],
  [73,-.084,.012,-18,.128],[80,-.119,.074,-16,.213],[86,-.073,.078,-7,.287],
  [94,-.043,.073,8,.333],[101,.059,.071,15,.398],[112,.173,.047,6,.528],
  [120,.181,.011,-7,.655],[130,.154,.003,-13,.619],[140,.138,.054,1,.546],
  [151,.135,.086,12,.463],[160,.104,.079,7,.387],[169,.054,.066,-6,.321],
  [178,.041,.044,-12,.325],[186,.079,.058,-1,.374],[194,.117,.088,11,.456],
  [203,.077,.054,6,.545],[212,.032,.034,-4,.496],[221,.018,.028,-8,.354],
  [232,.059,.036,-1,.311],[244,.108,.084,13,.378],[254,.126,.105,17,.419],
  [265,.096,.02,5,.55],[275,-.058,.058,-8,.318],[284,-.126,.089,-18,.63],
  [293,-.165,.072,-24,.979],[300,-.16,.055,-18,1.04],[310,-.19,.079,-7,1.24],
  [324,-.222,.118,1,1.62]
]
function project(p:Vector3,ar:number,zoom:number){
  const f=-zoom/(p.z*2*halfH)
  return {x:p.x*f/ar,y:p.y*f}
}
const orbitRotation=(phase:number)=>new Quaternion().setFromAxisAngle(axis,phase)
export function cygnusViews(sec:number,ar:number,axes=cygnusAxes(ar),height=860){
  const t=date(sec),phase=phaseAt(t)
  const {toSky,previous,target}=axes
  const [range,focus]=ranges(sec,t)
  const [u,v,roll,light]=track(t,gate)
  const narrow=narrowGate(ar),low=lowGate(height)
  const disc=pulse(42,55,68,81,t),close=pulse(135,159,254,270,t)
  const full=pulse(-9,0,102,112,t)+pulse(142,151,288,300,t)
  const navigation=pulse(-169,-156,-8,0,t)+pulse(104,112,142,150,t)
  const crop=mix(1.14,1.64,pulse(-8,0,38,49,t)+pulse(72,82,100,111,t)+pulse(262,274,278,293,t))
  const gateFit=shadowGate(ar,height)
  const orbitHold=pulse(11,21,31,39,t)
  const shallow=orbitHold*smooth(710,319,height)*smooth(1.12,1.58,ar)
  const zoom=mix(Math.min(1,ar/mix(crop,.93,close))*(1-.218*close),1,disc)*
    mix(1,gateFit.magnification,close)*(1-.136*shallow)
  const lift=full*mix((.156-.056*pulse(-7,0,37,46,t))*low,.066+.066*low,narrow)
  const {side,small,stack}=gateFit
  const underDial=.094*narrow*smooth(794,563,height)*pulse(-10,-4,-1.1,4,t)+
    .186*stack*smooth(871,561,height)*pulse(141,148,149.7,156,t)
  const centre=pulse(141,151,239,259,t)
  const orbitLift=.058*shallow+orbitHold*stack*(.052*smooth(712,562,height)+.083*smooth(.64,.88,ar))
  const yScreen=v+lift+navigation*mix(.149*low,-.055+.031*low,narrow)-underDial+
    gateFit.up*centre+orbitLift
  const d=1/(halfH*Math.sqrt(Math.max(.0001,(range*pairGap/hdeRadius)**2-1)))
  const x=u*(1-.23*narrow)*(1-.54*side*centre)-centre*(.062*side+.07*small)
  const y=mix(yScreen,horizonY(d,.058+.107*low+.051*narrow),disc)
  const local=orbitBasis(t)
  if(t<0)local.premultiply(orbitRotation(-phase*smooth(0,-8,t)))
  const observer=axis.clone().applyQuaternion(local).multiplyScalar(range)
  observer.x+=focus
  const frame=toSky.clone().multiply(orbitRotation(phase))
  // Curve the final pullback into the next course once the binary is
  // unresolved. Preserve its angular position and the true distance to
  // both ends at the chart handover, including on narrow screens.
  if(t>292){
    const dt=t-(casKeys.casFlight-arrival)
    const r=range*pairGap/lightYear
    const f=casDeparture.advance*Math.exp(casDeparture.rate*dt)
    const along=(r*r+f*(2*casLegLY-f))/(2*casLegLY)
    const eye=axis.clone().applyQuaternion(local).applyQuaternion(frame)
    const turn=eye.clone().projectOnPlane(axes.outbound).setLength(Math.sqrt(Math.max(0,r*r-along*along)))
      .addScaledVector(axes.outbound,along).normalize()
    frame.premultiply(new Quaternion().slerp(new Quaternion().setFromUnitVectors(eye,turn),smooth(292,315,t)**2))
  }
  const aim=screen(x/zoom,y/zoom,1,ar).normalize()
  const camera=local.multiply(orbitRotation(-roll*rad)).multiply(new Quaternion().setFromUnitVectors(aim,forward))
  const q=frame.clone().multiply(camera)
  const delta=observer.clone().sub(V(massFraction)).applyQuaternion(frame).multiplyScalar(pairGap/lightYear)
  const elapsed=sec-cygnusStops.cygnusFlight,hand=smooth(0,11,elapsed)
  let skyLight=light
  if(hand<1){
    const old=redViews(cygnusStops.cygnusFlight+elapsed/(1+elapsed),ar,previous,height)
    q.copy(old.q.slerp(q,hand))
    camera.copy(frame).invert().multiply(q)
    skyLight=mix(old.skyLight,light,hand)
    // Retain the departure velocity while leaving the tangent of the
    // Betelgeuse pass. Once on course, distance comes from navigation.
    if(t< -163){
      const outgoing=old.sky.sub(target)
      delta.lerp(outgoing,smooth(-163,-169,t)).setLength(range*pairGap/lightYear)
    }
  }
  const sky=target.clone().add(delta)
  const inverse=camera.clone().invert()
  const donor=observer.clone().negate().applyQuaternion(inverse)
  const hole=V(1).sub(observer).applyQuaternion(inverse)
  const starKm=donor.length()*pairGap
  const donorD=zoom/(halfH*Math.sqrt(Math.max(.001,(starKm/hdeRadius)**2-1)))
  const star={...project(donor,ar,zoom),d:donorD,km:starKm}
  const black={...project(hole,ar,zoom),R:hole.length()*pairRadii}
  const toward=previous.target.clone().sub(sky).applyQuaternion(q.clone().invert())
  const behind=project(toward,ar,zoom)
  const orangeD=zoom/(halfH*Math.sqrt(Math.max(.01,(toward.length()*lightYear/redRadius)**2-1)))
  const tilt=cygnus.jetTilt*rad,az=472*rad-phase
  const pole=V(Math.sin(tilt)*Math.cos(az),Math.sin(tilt)*Math.sin(az),Math.cos(tilt))
  return {t,range,phase,star,black,pole,observer,frame,camera,q,sky,skyLight,zoom,hand,
    donor,hole,toward,orange:{...behind,d:orangeD}}
}
export type BinaryView=ReturnType<typeof cygnusViews>
