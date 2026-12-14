import {Euler,Matrix4,Quaternion} from 'three'
import {crabPosition,lightYear} from './astrometry.ts'
import {casAxes,casFraming,casViews,project,roomForStar} from './cassiopeiaView.ts'
import {logRangeRate,stellarTransit} from './centauri.ts'
import {crabArrival,crabEntry,crabKeys,crabPace,crabStops,pulsar,spinBasis,spinAt} from './crab.ts'
import {halfH,horizonY,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {apparentSine} from './neutronGravity.ts'
import {stellarKeyTime} from './stellarClock.ts'

const clock=(sec:number)=>stellarKeyTime(sec)-crabKeys.crab
const start=crabKeys.crabFlight-crabKeys.crab
const forward=V(0,0,-1),up=V(0,1,0)
export function crabAxes(ar:number){
  const previous=casAxes(ar),begin=crabStops.crabFlight
  const last=casViews(begin,ar,previous)
  const before=casViews(begin-.001,ar,previous)
  const toSky=previous.previous.previous.previous.toSky
  const target=crabPosition.clone().applyQuaternion(toSky)
  const heading=target.clone().sub(previous.target).normalize()
  const lateral=last.sky.clone().sub(previous.target).projectOnPlane(heading)
  const drift=last.sky.clone().sub(before.sky).multiplyScalar(1000).projectOnPlane(heading)
  const {x,y,z}=spinBasis
  const frame=toSky.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)))
  const inbound=heading.clone().negate().applyQuaternion(frame.clone().invert())
  const az=Math.atan2(inbound.x,inbound.z)/rad,el=Math.asin(inbound.y)/rad
  return {previous,last,target,heading,lateral,drift,frame,az,el}
}
export type CrabAxes=ReturnType<typeof crabAxes>

// First the compact star, then its light cylinder, the termination shock
// and finally the filament cage. This whole outward passage is observable
// even when the long crossing is skipped. The radius is never reset.
const ly=lightYear/pulsar.radius
const distance:Track=[
  [0,crabEntry/pulsar.radius],[8,11.08],[17,7.63],[24,5.94],[30,6.42],
  [37,5.31],[43,3.76],[50,2.69],[58,2.17],[64,2.26],[72,3.93],
  [78,7.25],[84,11.9],[92,14.53],[101,9.36],[109,8.87],[119,12.09],
  [127,18.76],[136,25.7],[146,16.08],[154,12.8],[161,24.9],
  [165,85],[170,311],[176,828],[180,1706],[184,1.62e5],[188,7.61e7],
  [193,.039*ly],[199,.215*ly],[205,.55*ly],[211,1.26*ly],[220,2.62*ly],
  [228,3.76*ly],[236,3.24*ly],[244,2.15*ly],[251,1.39*ly],[259,.95*ly],
  [266,.752*ly],[273,.84*ly],[281,1.34*ly],[290,1.88*ly],[298,1.67*ly],
  [306,1.97*ly],[314,2.92*ly],[323,5.31*ly],[332,7.66*ly],
  [343,8.91*ly],[353,7.17*ly],[362,5.15*ly],[371,3.96*ly],
  [381,3.41*ly],[391,4.13*ly],[400,6.52*ly],[408,10.1*ly],[414,15.93*ly],
  [424,21.61*ly],[436,23.1*ly],[445,21.75*ly],[454,27.48*ly],[462,44*ly],
  [471,132*ly],[478,783*ly],[486,5310*ly]
].map(([t,r])=>[t,Math.log(r)])
const ends={start:[logRangeRate(crabArrival,crabPace.enter)]}
// Y is the spin axis. The initial line is set by the previous target,
// the final broadside by the actual Earth direction in this local frame.
const orbit:Track=[
  [-87,0,0],[-70,-3,4],[-53,-17,12],[-39,-24,24],[-27,-8,32],
  [-14,10,33],[0,33,47],[11,57,63],[21,91,70],[32,136,51],
  [43,181,21],[53,221,7],[64,254,32],[73,288,61],[81,321,82],
  [91,348,75],[100,360,67.72],[111,364,67.72],[121,389,57],
  [128,411,45],[138,436,39],[148,460,50],[158,489,69],
  [169,521,61],[181,553,42],[193,607,55],[202,638,64],[213,666,72],
  [224,705,65],[232,734,58],[242,779,49],[251,807,45],[262,839,35],
  [273,865,28],[283,888,46],[294,921,68],[304,947,90],
  [313,981,83],[324,1014,61],[336,1045,52],[348,1083,69],
  [361,1120,78],[371,1157,68],[382,1190,46],[393,1224,25],
  [402,1261,31],[414,1321,50],[424,1373,61],[436,1417,70],[445,1440,67.72],
  [457,1472,61],[469,1495,55],[486,1510,62]
]
// Screen-space aim, horizon roll, starlight. The camera tracks a knot
// in the approaching jet before returning to the pulsar for the wide view.
const frame:Track=[
  [start,.118,.071,-14,1.31],[-245,.177,.04,-24,1.36],[-230,.151,.05,-18,1.46],
  [-215,.102,.038,-11,1.54],[-177,.093,.052,-13,1.62],[-127,.112,.053,-12,1.53],
  [-108,.175,.069,-4,1.37],[-87,.166,.066,14,1.16],[-72,.129,.045,23,.89],
  [-60,.065,.029,31,.63],[-51,.139,.065,18,.43],[-40,.205,.071,-7,.35],
  [-29,.146,.034,-19,.51],[-19,.127,.065,-12,.57],[-8,.187,.078,7,.51],
  [0,.155,.081,18,.44],[12,.102,.067,26,.33],[25,.066,.046,17,.24],
  [36,.024,.027,-4,.23],[46,-.051,-.072,-23,.18],[56,-.104,-.226,-15,.17],
  [64,-.123,-.178,2,.16],[72,-.114,-.003,17,.21],[81,-.099,.063,22,.27],
  [92,-.046,.081,8,.34],[100,-.007,.056,-7,.29],[111,.016,.042,-13,.27],
  [121,.072,.066,-3,.36],[132,.127,.081,17,.41],[143,.137,.058,33,.41],
  [155,.103,.061,26,.37],[165,.076,.03,7,.41],[179,.031,.06,-14,.36],
  [192,.113,.08,-22,.42],[205,.092,.053,-11,.24],[215,.073,.064,11,.28],
  [226,.019,.049,24,.34],[236,-.011,.048,13,.28],[246,.029,.068,-3,.23],
  [257,.146,.054,-13,.19],[268,.19,.056,-4,.16],[277,.144,.03,12,.21],
  [286,.087,.063,24,.25],[298,-.057,.077,18,.19],[306,-.117,.041,-8,.18],
  [316,-.076,.061,-27,.26],[328,.019,.06,-33,.42],[341,.079,.075,-23,.46],
  [351,.087,.049,-7,.37],[362,.114,.03,16,.28],[373,.171,.059,25,.29],
  [385,.067,.034,14,.27],[394,-.028,.068,-3,.36],[403,-.083,.045,-21,.46],
  [414,-.103,.059,-34,.61],[426,-.042,.063,-43,.74],[436,.053,.039,-33,.72],
  [445,.104,.045,-28,.77],[456,.165,.068,-9,.86],[467,.092,.094,7,1.04],
  [478,.054,.051,15,1.38],[486,.072,.079,11,1.63]
]
export function crabWide(sec:number){
  const t=clock(sec)
  return pulse(-237,-215,-127,-102,t)+smooth(468,485,t)
}
const narrow=(ar:number)=>smooth(1.28,.61,ar)
const flying=(t:number)=>pulse(start,-242,-12,0,t)
export function crabViews(sec:number,ar:number,axes=crabAxes(ar),height=860){
  const t=clock(sec),{target,heading}=axes
  const km=t<0?stellarTransit(sec)!.toKm:Math.exp(track(t,distance,ends)[0])*pulsar.radius
  const r=km/pulsar.radius,ly=km/lightYear
  const [a,b]=track(t,orbit),[u,v,roll,light]=track(t,frame)
  const hand=smooth(0,13.5,sec-crabStops.crabFlight)
  const adjust=smooth(-89,-30,t)
  const az=a+mix(axes.az,0,adjust),el=b+mix(axes.el,-39.02,adjust)
  const camera=new Quaternion().setFromEuler(new Euler(-el*rad,az*rad,0,'YXZ'))
  const eye=V(0,0,1).applyQuaternion(camera)
  if(hand<1){
    const dt=t-start
    const across=axes.lateral.clone().addScaledVector(axes.drift,dt/(1+dt*.11)).multiplyScalar(smooth(24,7,dt))
    eye.copy(across.addScaledVector(heading,-Math.sqrt(ly*ly-across.lengthSq())))
      .normalize().applyQuaternion(axes.frame.clone().invert())
  }
  const observer=eye.clone().multiplyScalar(ly)
  const sky=observer.clone().applyQuaternion(axes.frame).add(target)
  const thin=narrow(ar),low=smooth(852,394,height),flight=flying(t)
  const surface=pulse(32,47,67,80,t)
  const close=pulse(-14,0,35,48,t)+pulse(66,78,175,189,t)
  const wide=pulse(-98,-79,-67,-49,t)+pulse(204,219,235,251,t)+pulse(312,326,350,368,t)+pulse(399,418,467,478,t)
  const room=roomForStar(ar,height)
  const fitting=close+wide+flight*.89*(1-close-wide)
  const fit=mix(1,Math.min(1,ar/1.09),fitting)
  let zoom=fit*mix(1-.11*low*wide,room.magnification,close)*(1+.28*surface)
  // Bring out the polar tracks while the receiver is playing, then
  // reopen the shot before the wind takes over.
  zoom*=1+.39*pulse(132,143,152,164,t)
  const x=mix(u*(1-.19*thin),u*.48-.074-.037*room.short,room.side*close)
  const lift=thin*(.096+.056*low)+low*.132*(1-thin)
  const y0=mix(v+wide*lift,room.height+.38*(v-.056),close)+
    flight*mix(.142*low,-.084-.014*low,thin)-.133*thin*low*pulse(-11,-2,-1,6,t)
  const limb=apparentSine(r,pulsar.compactness)
  const d=zoom*limb/(halfH*Math.sqrt(Math.max(1e-7,1-limb*limb)))
  const y=mix(y0,zoom*horizonY(d/zoom,(.098+.16*low+.052*thin)/zoom),surface)
  const jet=pulse(279,294,307,322,t)
  if(jet>0){
    const [j]=track(t,[[279,.12],[291,.48],[300,1.06],[307,1.51],[322,1.71]])
    const look=V(.26*j*j,j,-.123*j)
    camera.slerp(new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(observer,look,up)),jet)
  }
  camera.multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(screen(x/zoom,y/zoom,1,ar).normalize(),forward))
  const q=axes.frame.clone().multiply(camera)
  let skyLight=light
  if(hand<1){
    const old=casViews(sec,ar,axes.previous,height)
    q.copy(old.q.slerp(q,hand))
    camera.copy(axes.frame).invert().multiply(q)
    zoom=mix(old.zoom,zoom,hand)
    skyLight=mix(old.skyLight,light,hand)
  }
  const inv=camera.clone().invert()
  const star=project(eye.clone().negate().applyQuaternion(inv),ar,zoom)
  const spin=spinAt(t)
  return {t,km,ly,r,limb,az,el,eye,observer,camera,q,sky,skyLight,zoom,hand,spin,star:{...star,d}}
}
export type CrabView=ReturnType<typeof crabViews>

// The vehicle dolly is independent of the optical scale. It drifts past
// the limb and then turns broadside to the moving shock, never vanishing.
const chase:Track=[
  [start,-.208,.068,44,-1,4619,-2],[-254,-.19,.046,32,13,4678,19],
  [-245,-.122,.071,68,16,4733,26],[-235,-.106,.033,249,6,4789,7],
  [-225,-.069,.023,745,-8,4827,-13],[-215,-.024,.016,1397,-13,4864,-19],
  [-174,.011,.003,1750,-1,4893,3],[-127,.019,-.012,1347,12,4949,18],
  [-114,-.042,.019,641,8,4986,11],[-102,-.123,.043,168,-7,5048,-12],
  [-92,-.18,.027,44,-14,5109,-22],[-82,-.231,.052,29,1,5166,2],
  [-71,-.274,.124,74,16,5231,21],[-62,-.25,.194,133,12,5284,14],
  [-52,-.127,.167,75,-7,5341,-11],[-42,-.172,.047,35,-17,5388,-28],
  [-32,-.216,.023,28,-6,5443,-11],[-20,-.146,.083,69,15,5512,22],
  [-9,-.183,.07,89,12,5581,18],[0,-.231,.035,58,-2,5629,-5],
  [11,-.284,.079,85,-15,5701,-24],[21,-.308,.175,142,-8,5762,-14],
  [32,-.302,.224,159,13,5826,17],[43,-.249,.241,94,16,5893,27],
  [53,-.127,.284,71,-1,5953,-1],[63,.046,.276,54,-16,6008,-24],
  [72,.195,.237,84,-8,6063,-15],[81,.279,.161,135,11,6114,18],
  [90,.307,.085,159,15,6165,24],[100,.311,.119,203,2,6221,3],
  [112,.296,.187,139,-15,6264,-22],[122,.296,.191,136,-7,6318,-11],
  [132,.303,.124,118,11,6374,17],[143,.318,.145,159,15,6439,22],
  [155,.293,.211,169,-4,6509,-9],[166,.112,.254,115,-16,6576,-26],
  [176,-.136,.08,31,-6,6638,-12],[187,-.121,.111,77,14,6701,17],
  [198,-.207,.127,117,14,6764,19],[210,-.263,.152,157,-4,6829,-5],
  [222,-.311,.153,186,-15,6897,-21],[233,-.31,.075,138,-4,6960,-9],
  [244,-.269,.035,84,16,7026,26],[256,-.132,.072,49,11,7093,15],
  [267,-.154,.227,95,-9,7165,-13],[277,-.248,.154,125,-16,7228,-22],
  [287,-.164,.037,62,-2,7288,0],[299,.133,.069,75,16,7358,23],
  [309,.22,.148,109,11,7410,17],[321,.273,.225,160,-9,7476,-15],
  [332,.31,.154,188,-14,7539,-19],[343,.265,.056,102,5,7606,7],
  [354,.115,.039,57,15,7669,23],[364,-.049,.141,82,5,7728,5],
  [376,-.188,.194,142,-16,7799,-23],[387,-.222,.053,69,-6,7861,-11],
  [397,-.106,.032,42,12,7916,19],[407,.136,.075,89,16,7974,24],
  [418,.275,.14,137,-4,8039,-8],[428,.298,.218,189,-14,8098,-24],
  [439,-.009,.273,175,-8,8161,-13],[451,-.298,.167,125,13,8227,19],
  [462,-.202,.059,48,15,8290,23],[470,-.139,.107,29,3,8339,4],
  [478,-.061,.052,256,-11,8397,-17],[486,-.012,.015,1420,-15,8446,-23]
]
export function crabFraming(sec:number,ar:number,height=860){
  const t=clock(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const coast=flying(t),thin=narrow(ar),low=smooth(852,394,height)
  const lift=mix(.158*low,.115+.081*low,thin)*(1-coast)
  const rig={x:x*(1-.086*thin)-.024*coast*thin,
    y:y+lift*(1-2.52*y)+mix(.143*low,-.056+.057*low,thin)*coast,
    z:z*(1+thin*(.9-.74*crabWide(sec)+.54*coast+.62*pulse(-16,0,166,181,t))),
    rx:pitch*rad,ry:yaw*rad,rz:bank*rad}
  if(t<start+6){
    const prev=casFraming(sec,ar,height),f=smooth(start,start+6,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(prev[k],rig[k],f)
  }
  return rig
}
