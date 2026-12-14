import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {casPosition,lightYear} from './astrometry.ts'
import {casArrival,casKeys,casPace,casStops,cco,ccoEntry,echoCentre,kick,neutronArrival,remnantEntry,webRange} from './cassiopeia.ts'
import {logRangeRate,stellarTransit} from './centauri.ts'
import {cygnusAxes,cygnusFraming,cygnusViews} from './cygnusView.ts'
import {halfH,horizonY,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {apparentSine} from './neutronGravity.ts'
import {stellarKeyTime} from './stellarClock.ts'

const up=V(0,1,0),zAxis=V(0,0,1),forward=V(0,0,-1)
const time=(sec:number)=>stellarKeyTime(sec)-casKeys.cassiopeia
const start=-179
export function casAxes(ar:number){
  const previous=cygnusAxes(ar)
  const last=cygnusViews(casStops.casFlight,ar,previous)
  const target=casPosition.clone().applyQuaternion(previous.previous.previous.toSky)
  const heading=previous.outbound
  const lateral=last.sky.clone().sub(previous.target).projectOnPlane(heading)
  const before=cygnusViews(casStops.casFlight-.001,ar,previous)
  const drift=last.sky.clone().sub(before.sky).multiplyScalar(1000).projectOnPlane(heading)
  // The fly-in is oblique to our view from Earth. Round the shell into
  // the Earth-facing view before bringing the much more distant echo into
  // the field. Only the roll of the reconstructed volume is illustrative.
  const earth=target.clone().negate().normalize()
  const y=V().crossVectors(earth,heading).normalize()
  const x=V().crossVectors(y,earth)
  const frame=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,earth))
  return {previous,last,target,heading,lateral,drift,frame,offset:heading.angleTo(earth.clone().negate())/rad}
}
export type CasAxes=ReturnType<typeof casAxes>
const logTrack=(points:Track)=>points.map(([t,r])=>[t,Math.log(r)])
// Range to the compact object, in light-years. The three slow passages
// lie at the leading edge, the perforated sheet and the inner oxygen web.
const shell=logTrack([
  [0,remnantEntry],[8,55],[17,38],[26,31.3],[35,28.7],[46,29.2],
  [57,27.3],[69,23.8],[77,16.7],[85,11.06],[92,9.36],[99,8.77],
  [106,8.36],[114,7.84],[122,7.46],[130,7.02],[137,6.73],
  [144,6.535],[149,6.45],[154,6.31],[163,5.07],[174,3.48],[182,2.04],[191,webRange]
])
const shellSlopes={start:[logRangeRate(casArrival,casPace.cassiopeia.enter)],end:[-.103]}
// The epilogue returns to the *same* expanding knots, now seen from
// across the cavity. No cut from kilometres to light-years.
const R=lightYear/cco.radius
const stellar=logTrack([
  [236,ccoEntry/cco.radius],[245,11.6],[253,7.05],[262,5.03],[269,5.42],
  [276,4.26],[283,3.17],[290,2.39],[299,2.06],[305,2.14],[312,2.91],
  [318,5.97],[325,9.88],[333,11.6],[341,9.8],[350,7.07],[359,6.72],
  [365,8.94],[371,24],[375,811],[380,1.3e6],[386,2.5e9],[391,.53*R],
  [396,3.39*R],[400,6.14*R],[404,9.07*R],[410,18.3*R],[420,42*R],
  [428,56*R],[436,72*R],[444,94*R]
])
const closeSlopes={start:[logRangeRate(neutronArrival,casPace.neutron.enter)]}
function rangeKm(sec:number,t:number){
  if(t<0||t>=191&&t<236)return stellarTransit(sec)!.toKm
  if(t<191)return Math.exp(track(t,shell,shellSlopes)[0])*lightYear
  return Math.exp(track(t,stellar,closeSlopes)[0])*cco.radius
}
// Camera position about the compact object. Azimuth is relative to
// the Webb sight line. Keep the small offset of the kick all the way in.
const orbit:Track=[
  [0,0,0],[8,6,-3],[18,20,-6],[26,32,-4],[34,42,-1],[42,52,-4],
  [53,59,-7],[63,64,1],[70,66,8],[80,61,22],[90,51,34],[98,42,42],
  [106,31,41],[115,22,34],[123,21,26],[131,28,16],[138,36,7],
  [144,40,3.8],[150,41,3.1],[156,42,2.4],[165,48,-6],[177,36,-16],
  [191,8,-9],[204,-4,-4],[219,6,6],[236,23,14],[247,58,6],[258,98,-19],
  [270,141,-33],[280,178,-13],[291,203,7],[302,223,19],[313,259,26],
  [320,290,18],[328,327,4],[338,355,-8],[347,371,-5],[357,393,9],
  [365,421,21],[377,477,27],[389,510,12],[399,535,-9],[412,580,-12],
  [420,622,1],[428,666,9],[436,720,12],[444,757,8]
]
// Keep the direction of the aperture and the lens alignment independent
// of display layout and of the adopted distance to the binary.
export function casBearing(t:number,offset:number){
  // Slow the azimuth and elevation together on both stellar alignments.
  // The background stars stay fixed while each arc closes and reopens.
  for(const alignment of [336,354]){
    const dt=t-alignment
    if(Math.abs(dt)<4)t=alignment+dt*mix(.109,1,smooth(0,4,Math.abs(dt)))
  }
  const [a,b]=track(t,orbit)
  const az=(a-mix(offset,34,smooth(0,26,t)))*rad,el=b*rad
  return new Quaternion().setFromEuler(new Euler(-el,az,0,'YXZ'))
}
export function localEye(t:number){
  return zAxis.clone().applyQuaternion(casBearing(t,34))
}
// [cue, framing X and Y, roll, light, local pan and tilt]. The long lens
// follows the illuminated dust, never pulling it onto the front shock.
const framing:Track=[
  [start,.138,.053,6,1.42,0,0],[-166,.195,.067,14,1.37,0,0],
  [-148,.164,.051,7,1.48,0,0],[-132,.113,.044,1.7,1.48,0,0],
  [-96,.101,.038,1.45,1.53,0,0],[-66,.095,.036,1.3,1.61,0,0],
  [-49,.131,.048,-4,1.47,0,0],[-32,.179,.075,-15,1.38,0,0],
  [-18,.208,.048,-9,1.19,0,0],[-9,.178,.069,3,1.11,0,0],
  [0,.137,.077,11,.91,0,0],[10,.102,.058,8,.82,0,0],
  [21,.064,.069,-3,.67,0,0],[31,.019,.047,-8,.59,0,0],
  [40,-.087,.056,-3,.61,0,0],[49,.063,.087,10,.74,0,0],
  [57,.094,.021,16,.53,0,0],[64,.031,.08,4,.67,0,0],
  [70,-.094,.032,-5,.55,0,0],[77,-.153,.085,-13,.45,4,1],
  [84,-.112,.052,-19,.32,17,9],[93,-.062,-.01,-7,.31,34,24],
  [101,.084,.033,14,.34,42,15],[109,.148,.047,19,.48,28,4],
  [116,.117,.03,12,.41,-2,-4],[124,.041,.011,-4,.36,-25,-4],
  [133,-.039,.038,-19,.29,-18,-9],[141,-.013,.064,-9,.29,-8,-5],
  [149,.049,.019,17,.32,-3,-4],[157,.063,.051,24,.38,7,1],
  [167,.101,.054,8,.58,18,9],[178,.194,.07,-16,.64,8,4],
  [191,.148,.08,-9,.71,0,0],[204,.178,.054,5,.81,0,0],
  [216,.162,.057,12,.75,0,0],[226,.147,.048,7,.64,0,0],
  [236,.165,.089,-4,.46,0,0],[245,.144,.091,-11,.38,0,0],
  [254,.083,.066,-4,.34,0,0],[263,.041,.039,9,.29,0,0],
  [272,.061,.013,17,.24,0,0],[282,.124,-.069,12,.21,0,0],
  [291,.109,-.16,1,.17,0,0],[302,.022,-.178,-14,.14,0,0],
  [312,-.042,-.071,-22,.21,0,0],[320,-.106,.051,-11,.34,0,0],
  [331,-.081,.067,-2,.45,0,0],[341,-.032,.041,5,.43,0,0],
  [350,-.051,.047,15,.37,0,0],[358,-.094,.085,10,.31,0,0],
  [366,-.143,.107,-4,.44,0,0],[377,-.156,.099,-13,.64,0,0],
  [390,-.049,.074,-7,.72,0,0],[402,.126,.037,17,.48,0,0],
  [411,.193,.044,9,.64,0,0],[420,.148,.073,-5,.89,0,0],
  [432,.097,.087,-14,1.17,0,0],[444,.176,.136,-17,1.52,0,0]
]
const narrow=(ar:number)=>smooth(1.28,.61,ar)
const shallow=(h:number)=>smooth(852,394,h)
const echoPower=(t:number)=>pulse(37,47,63,72,t)
const longLens:Track=[[41,1],[46,2.3],[51,13],[55,22],[59,24],[63,11],[68,1.63],[72,1]]
const gateTime=(t:number)=>pulse(start,-163,-10,0,t)+pulse(183,191,226,236,t)
// Keep the two complete stellar discs in the clear part of the image.
// On phones the captions stack above the data, while on small tablets
// and short landscape displays the instruments occupy the right third.
export function roomForStar(ar:number,h:number){
  const w=ar*h
  const stack=smooth(1.08,.96,ar)*smooth(740,690,w)
  const side=(1-stack)*Math.max(smooth(1230,844,w)*smooth(1150,780,h),smooth(1.87,1.28,ar)*smooth(1110,746,h)*.86)
  const short=side*smooth(540,320,h)*smooth(962,618,w)
  const rows=h<790?195+Math.min(180,Math.max(157,w*.44)):215+Math.min(217,Math.max(183,w*.53))
  const room=1-rows/h
  const scale=Math.min(1,ar/1.09)
  const portraitFit=Math.min(1,Math.max(.194,room-.148)/(.64*scale))
  const magnification=mix(1,portraitFit,stack)-.297*side-.061*short-.148*short*smooth(362,320,h)
  const height=mix(.067+.094*shallow(h),Math.max(.12,.529-room+.323*scale*portraitFit),stack)
  return {side,short,magnification,height:mix(height,.227+.022*short,side)}
}
export function casWide(sec:number){
  const t=time(sec)
  return pulse(-153,-132,-66,-43,t)
}
export function project(p:Vector3,ar:number,zoom:number){
  const f=zoom/(Math.max(1e-24,-p.z)*2*halfH)
  return {x:p.x*f/ar,y:p.y*f,visible:p.z<0}
}
export function casViews(sec:number,ar:number,axes=casAxes(ar),height=860){
  const t=time(sec),km=rangeKm(sec,t),ly=km/lightYear,r=km/cco.radius
  const {previous,frame,target}=axes
  const [u,v,roll,light,pan,pitch]=track(t,framing)
  const orient=casBearing(t,axes.offset)
  const eye=zAxis.clone().applyQuaternion(orient)
  // The camera-to-star vector stays factored, even when adding it to
  // the light-year coordinates would erase the entire star in a float.
  const hand=smooth(start,-155,t)
  if(hand<1){
    // Continue the outgoing tangent while gaining speed along the new
    // course. Constrain every position to the chart's sphere of range.
    const dt=t-start
    const side=axes.lateral.clone().addScaledVector(axes.drift,dt/(1+dt*.19))
      .multiplyScalar(smooth(24,10,dt))
    eye.copy(side.addScaledVector(axes.heading,-Math.sqrt(ly*ly-side.lengthSq())))
      .normalize().applyQuaternion(frame.clone().invert())
  }
  const relative=eye.clone().multiplyScalar(ly)
  const observer=relative.clone().add(kick)
  const sky=target.clone().add(relative.clone().applyQuaternion(frame))
  const narrowScreen=narrow(ar),low=shallow(height)
  const portrait=smooth(1.02,.92,ar)*smooth(748,685,ar*height)
  const small=smooth(690,370,height)
  const telephoto=echoPower(t),flight=gateTime(t)
  const whole=pulse(-15,0,70,84,t)+pulse(404,412,425,435,t)
  const close=pulse(219,236,277,288,t)+pulse(306,317,365,384,t)
  const grazing=pulse(275,289,306,319,t)
  const reserve=Math.max(whole,close)
  const fit=mix(1,Math.min(1,ar/1.09),reserve+flight*.81*(1-reserve))
  const top=portrait*(.09+.086*low)+low*.122*(1-portrait)
  const aperture=roomForStar(ar,height)
  const zoom=track(t,longLens)[0]*fit*mix(1-.13*small*reserve-.11*portrait*low*reserve,aperture.magnification,close)*
    (1-.133*pulse(316,325,363,378,t))*(1+.32*grazing)
  const x=mix(u*(1-.28*narrowScreen),u*.41-.043-.033*aperture.short,aperture.side*close)+
    .083*narrowScreen*pulse(235,255,275,289,t)
  const dial=smooth(806,560,height)*narrowScreen*(pulse(-10,-1.4,-.9,8,t)+pulse(225,234,235,244,t))
  const y0=mix(v+reserve*top,aperture.height+.42*(v-.046),close)+
    flight*mix(.141*low,-.061-.038*low,narrowScreen)-.167*dial
  const sine=apparentSine(r)
  const d=zoom*sine/(halfH*Math.sqrt(Math.max(.001,1-sine*sine)))
  const y=mix(y0,zoom*horizonY(d/zoom,(.069+.098*low+.048*narrowScreen)/zoom),grazing)
  if(telephoto>0){
    const view=new Matrix4().lookAt(observer,echoCentre,up)
    orient.slerp(new Quaternion().setFromRotationMatrix(view),telephoto)
  }
  orient.multiply(new Quaternion().setFromEuler(new Euler(pitch*rad,pan*rad,-roll*rad,'YXZ')))
    .multiply(new Quaternion().setFromUnitVectors(screen(x/zoom,y/zoom,1,ar).normalize(),forward))
  const q=frame.clone().multiply(orient)
  let skyLight=light,glass=zoom
  if(hand<1){
    const old=cygnusViews(sec,ar,previous,height)
    q.copy(old.q.slerp(q,hand))
    orient.copy(frame).invert().multiply(q)
    skyLight=mix(old.skyLight,light,hand)
    glass=mix(old.zoom,zoom,hand)
  }
  const inv=orient.clone().invert()
  const star=project(eye.clone().negate().applyQuaternion(inv),ar,glass)
  const shell=project(observer.clone().negate().applyQuaternion(inv),ar,glass)
  const echo=project(echoCentre.clone().sub(observer).applyQuaternion(inv),ar,glass)
  const oldVector=previous.target.clone().sub(sky).applyQuaternion(q.clone().invert())
  const binary=project(oldVector,ar,glass)
  return {t,km,ly,r,eye,observer,frame,camera:orient,q,sky,skyLight,zoom:glass,hand,
    star:{...star,d},shell,echo,binary,oldVector}
}
export type CasView=ReturnType<typeof casViews>

// Separate probe dolly. Hold the spacecraft clear of the lens annulus
// and lift it above the limb during the low atmospheric pass.
const chase:Track=[
  [start,-.205,.09,158,-1,1415,-4],[-172,-.162,.092,107,8,1454,17],
  [-162,-.071,.063,43,18,1516,29],[-155,-.098,.045,73,11,1561,18],
  [-143,-.076,.018,366,-7,1606,-4],[-132,-.021,.011,1390,-9,1642,-13],
  [-107,.024,.004,1690,2,1668,5],[-82,.032,-.011,1510,6,1692,11],
  [-66,.042,.027,1290,9,1711,15],[-55,-.013,.043,847,7,1751,10],
  [-43,-.096,.061,228,-2,1811,-5],[-33,-.19,.022,52,-13,1874,-23],
  [-26,-.225,.009,25,-17,1910,-28],[-18,-.192,.068,41,-8,1954,-14],
  [-10,-.207,.083,54,6,1996,11],[0,-.24,.092,68,17,2057,24],
  [10,-.272,.147,88,11,2110,16],[20,-.301,.21,135,-6,2177,-15],
  [30,-.322,.178,189,-17,2236,-24],[39,-.306,.074,94,-7,2290,-11],
  [46,-.261,.019,69,9,2331,9],[54,-.264,.135,105,15,2376,24],
  [62,-.273,.223,152,5,2420,8],[70,-.249,.148,102,-11,2464,-18],
  [79,-.19,.037,55,-16,2516,-23],[88,-.082,.098,78,-2,2571,-3],
  [98,.159,.225,136,14,2634,23],[108,.249,.168,89,13,2705,21],
  [118,.207,.039,46,-4,2772,-9],[127,.117,.107,77,-16,2826,-25],
  [137,-.102,.204,157,-6,2885,-12],[146,-.224,.127,93,11,2932,14],
  [154,-.209,.011,57,17,2971,27],[164,-.03,.065,91,6,3030,11],
  [176,.131,.181,127,-11,3103,-17],[184,.002,.126,84,-17,3146,-29],
  [191,-.164,.027,49,-11,3184,-17],[199,-.222,.051,28,2,3227,4],
  [208,-.121,.124,65,16,3288,22],[218,-.161,.198,103,9,3344,13],
  [228,-.242,.106,71,-8,3407,-15],[236,-.23,.042,52,-16,3455,-24],
  [247,-.261,.13,81,-7,3519,-11],[256,-.29,.22,147,9,3572,15],
  [265,-.304,.181,157,16,3628,27],[275,-.257,.143,97,7,3683,12],
  [285,-.181,.241,69,-11,3742,-16],[296,-.041,.257,53,-16,3802,-24],
  [304,.121,.276,69,-4,3844,-9],[313,.247,.222,109,12,3897,19],
  [322,.296,.138,154,14,3954,24],[333,.311,.102,183,1,4015,3],
  [344,.313,.212,219,-15,4074,-21],[355,.297,.204,139,-8,4137,-13],
  [365,.243,.092,71,8,4191,14],[376,.163,.01,34,18,4247,26],
  [389,.008,.128,103,1,4325,2],[401,-.193,.176,139,-14,4398,-22],
  [413,-.279,.067,83,-6,4467,-11],[421,-.23,.045,41,12,4517,18],
  [427,-.139,.15,32,16,4551,24],[435,-.2,.079,43,1,4613,2],
  [444,-.142,.045,63,-13,4658,-19]
]
export function casFraming(sec:number,ar:number,height=860){
  const t=time(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const coast=gateTime(t),thin=narrow(ar),low=shallow(height)
  const close=pulse(221,247,360,377,t)
  const lift=mix(.166*low,.12+.093*low,thin)*(1-coast)
  const rig={
    x:x*(1-.11*thin)-.025*coast*thin,
    y:y+lift*(1-2.44*y)+mix(.149*low,-.063+.062*low,thin)*coast,
    z:z*(1+thin*(.92-.76*casWide(sec)+.57*coast+.54*close)),
    rx:pitch*rad,ry:yaw*rad,rz:bank*rad
  }
  if(t<start+6){
    const old=cygnusFraming(sec,ar,height),f=smooth(start,start+6,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}
