import {Matrix4,Quaternion,type Vector3} from 'three'
import {giantFraming,giantViews,giantAxes} from './arcturusView.ts'
import {giantFirst} from './arcturus.ts'
import {arcturusLegLY,betelgeusePosition,cygnusLegLY,cygnusPosition,lightYear} from './astrometry.ts'
import {bendCourse,minimumLight,redDiameter,redKeys,redPace,redRadius,redStops,sourceLatitude,swanTurn} from './betelgeuse.ts'
import {logRangeRate,stellarTransit} from './centauri.ts'
import {cygnusKeys} from './cygnus.ts'
import {halfH,horizonY,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {stellarKeyTime} from './stellarClock.ts'

const age=(sec:number)=>stellarKeyTime(sec)-redKeys.betelgeuse
const begin=redKeys.betelgeuseFlight-redKeys.betelgeuse
const end=cygnusKeys.cygnusFlight-redKeys.betelgeuse
const xAxis=V(1),zAxis=V(0,0,1),forward=V(0,0,-1)
const rotate=(axis:Vector3,angle:number)=>new Quaternion().setFromAxisAngle(axis,angle)
export function redAxes(ar:number){
  const previous=giantAxes(ar)
  const last=giantViews(redStops.betelgeuseFlight,ar,previous)
  const {toSky}=previous
  const target=betelgeusePosition.clone().applyQuaternion(toSky)
  const outbound=cygnusPosition.clone().applyQuaternion(toSky).sub(target).normalize()
  const heading=target.clone().sub(last.sky).normalize()
  // Eruption frame. +Z points out of the emitting cell on the southern
  // hemisphere. At minimum light the camera looks along the Earth axis,
  // north up. The longitude and latitude of the cell are illustrative.
  const z=betelgeusePosition.clone().normalize().negate()
  const x=V().crossVectors(zAxis,z).normalize(),y=V().crossVectors(z,x)
  const frame=toSky.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)))
    .multiply(rotate(xAxis,sourceLatitude))
  const incoming=heading.clone().negate().applyQuaternion(frame.clone().invert())
  const dustStart=previous.dustStart+arcturusLegLY*(1-giantFirst)
  const dustOffset=(cue:number,p:Vector3)=>dustStart+(cue-redKeys.betelgeuseFlight)*.37+p.distanceTo(last.sky)*.043
  return {previous,last,target,heading,frame,incoming,dustStart,outbound,dustOffset}
}
type Axes=ReturnType<typeof redAxes>
const narrowGate=(ar:number)=>smooth(1.28,.52,ar)
const lowGate=(height:number)=>smooth(834,368,height)
export const redWide=(sec:number)=>pulse(-118,-99,-52,-31,age(sec))+smooth(250,263,age(sec))

// Keep the probe in frame, from a pinprick in the wide shot to a dark
// silhouette over the photosphere. Its higher passes leave the ejecta
// clear as we move from the illuminated face to the shaded face.
const chase:Track=[
  [-142,.029,.098,274,9,-1203,14],[-135,.052,.091,296,8,-1179,17],
  [-126,-.092,.024,59,-4,-1134,-4],[-120,-.189,.006,25,-16,-1097,-23],
  [-115,-.183,.041,63,-11,-1055,-17],[-108,-.069,.046,459,3,-1010,6],
  [-99,-.017,.028,1310,9,-981,14],[-81,.01,.001,1560,4,-959,5],
  [-62,.042,.011,1550,-5,-934,-8],[-52,.029,.033,1410,-8,-918,-12],
  [-44,-.034,.054,904,-7,-889,-8],[-35,-.151,.033,138,6,-839,11],
  [-28,-.204,-.006,26,15,-801,23],[-21,-.182,.032,36,7,-759,8],
  [-13,-.149,.108,71,-5,-715,-12],[-6,-.197,.12,47,-16,-679,-25],
  [0,-.236,.059,37,-9,-638,-16],[8,-.227,.006,82,5,-597,7],
  [16,-.171,.077,174,16,-559,24],[26,-.122,.192,238,9,-522,15],
  [36,-.158,.225,149,-6,-489,-8],[44,-.219,.141,64,-14,-453,-23],
  [53,-.226,.039,45,-6,-409,-11],[62,-.146,-.005,82,9,-366,14],
  [70,-.037,.067,147,16,-327,27],[78,.103,.176,212,6,-292,13],
  [86,.212,.206,146,-8,-256,-14],[95,.246,.122,82,-17,-219,-27],
  [104,.222,.04,131,-8,-183,-13],[114,.174,.022,254,7,-142,10],
  [122,.149,.103,174,17,-109,24],[130,.183,.206,79,10,-68,12],
  [139,.234,.19,41,-8,-24,-14],[147,.182,.076,67,-16,20,-26],
  [156,.068,-.019,154,-5,58,-7],[166,-.107,.056,234,11,93,18],
  [177,-.214,.156,154,14,127,22],[187,-.244,.12,82,4,161,6],
  [197,-.215,.043,61,-9,203,-17],[207,-.158,.013,108,-16,248,-26],
  [216,-.088,.107,195,-6,282,-7],[224,.025,.211,169,9,317,13],
  [233,.157,.191,87,15,362,25],[240,.219,.089,43,7,406,8],
  [246,.181,.046,23,-8,452,-11],[251,.108,.094,41,-14,490,-23],
  [258,.025,.101,264,9,541,14],[265,.078,.068,432,8,577,21]
]
export function redFraming(sec:number,ar:number,height=860){
  const t=age(sec),[x,y,z,pitch,yaw,roll]=track(t,chase)
  const narrow=narrowGate(ar),low=lowGate(height)
  const coast=pulse(begin,-129,-8,0,t)
  const lift=mix(.19*low,.073+.087*low,narrow)
  const survey=pulse(-7,0,239,248,t)
  const rig={
    x:x*(1-.14*narrow),y:y+coast*mix(.13*low,-.048+.061*low,narrow)+
      lift*(1-y*2.63)*survey+.109*low*smooth(237,248,t),
    z:z*(1+narrow*(.78-.68*redWide(sec)+.53*coast)),
    rx:pitch*rad,ry:yaw*rad,rz:roll*rad
  }
  if(t<begin+7){
    const old=giantFraming(sec,ar,height),f=smooth(begin,begin+7,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}

// Fit the approach and the close orbit in stellar radii. Interpolating log
// range preserves the derivative at acquisition, even for this huge star.
const range:Track=[
  [0,redDiameter],[9,.565],[19,.708],[28,.81],[36,.97],[45,1.59],
  [56,2.92],[67,4.47],[76,4.92],[85,4.2],[96,3.58],[105,3.09],
  [114,2.38],[124,1.88],[134,1.59],[144,1.36],[154,1.053],
  [166,.827],[178,.748],[minimumLight,.719],[196,.692],[205,.766],
  [214,.937],[222,.839],[232,.597],[240,.408],[246,.164],[251,.023],
  [255,.00265],[258,.00034],[265,.000003]
].map(([t,d])=>[t,Math.log(Math.hypot(1,1/(d*halfH)))])
const slope={start:[logRangeRate(redDiameter,redPace.enter)]}
// Polar angle from the rising column, azimuth around it, roll, framing
// offsets, tangent height and sky exposure. The polar angle crosses zero
// continuously over the plume, avoiding an abrupt 180° pole flip.
const orbit:Track=[
  [-142,22,6,151,.18,.043,.36,1.5],[-123,22,6,157,.171,.066,.36,1.54],
  [-99,22,6,159,.109,.046,.36,1.48],[-52,22,6,160,.121,.042,.36,1.58],
  [-35,22,6,165,.156,.065,.36,1.31],[-23,22,6,174,.189,.062,.36,1.15],
  [-12,22,6,166,.163,.027,.36,.91],[0,22,6,151,.131,.055,.36,.557],
  [10,23,9,147,.144,.072,.36,.335],[22,29,16,148,.125,.032,.36,.26],
  [32,38,28,158,.092,.014,.37,.188],[42,49,43,168,.045,-.075,.378,.124],
  [51,56,59,181,-.025,-.111,.252,.083],[62,49,78,197,-.067,-.123,.113,.062],
  [71,36,92,199,-.048,-.109,.055,.048],[81,31,103,190,.027,-.13,.043,.073],
  [89,34,112,179,.045,-.16,.007,.088],[97,37,123,171,.054,-.17,-.093,.096],
  [106,42,138,167,.034,-.21,-.171,.079],[116,51,154,175,-.007,-.244,-.198,.126],
  [126,56,169,185,-.063,-.261,-.164,.166],[136,51,186,191,-.095,-.34,-.146,.18],
  [146,37,196,194,-.112,-.301,-.012,.219],[155,17,195,192,-.051,-.153,.151,.277],
  [165,-5,189,186,.063,.016,.32,.294],[176,-17,182,181,.116,.043,.35,.274],
  [minimumLight,-21,180,180,.132,.052,.35,.273],[196,-22,181,181,.142,.065,.35,.268],
  [205,-29,187,184,.111,.053,.35,.229],[214,-47,197,191,.041,.015,.36,.172],
  [224,-71,213,199,-.053,.031,.36,.223],[232,-86,228,204,-.13,.057,.36,.382],
  [240,-93,237,207,-.158,.073,.36,.548],[247,-98,241,207,-.172,.09,.36,.853],
  [258,-102,244,206,-.202,.091,.36,1.41],[265,-103,245,205,-.213,.077,.36,1.59]
]
function project(v:Vector3,ar:number,zoom:number){
  const f=zoom/(Math.max(1e-24,-v.z)*2*halfH)
  return {x:v.x*f/ar,y:v.y*f,visible:v.z<0}
}
export function redViews(sec:number,ar:number,axes=redAxes(ar),height=860){
  const {target,frame,previous,incoming}=axes
  const t=age(sec),elapsed=sec-redStops.betelgeuseFlight,hand=smooth(0,11,elapsed)
  const [theta,az,roll,x,y,top,light]=track(t,orbit)
  const r=t<0?stellarTransit(sec)!.toKm/redRadius:Math.exp(track(t,range,slope)[0])
  const d=1/(halfH*Math.sqrt(r*r-1))
  const narrow=narrowGate(ar),low=lowGate(height)
  const close=smooth(1.02,1.71,d)
  const survey=pulse(-7,0,239,249,t),coast=pulse(begin,-129,-8,0,t)
  const profile=narrow*pulse(63,91,136,161,t)
  const zoom=mix(Math.min(1,ar/mix(1.14,1.21,survey)),1-.426*profile,close)*(1-.117*low*survey*(1-close))
  const lift=survey*mix(.145*low,.084+.078*low,narrow)
  const u=x*(1-.27*narrow-.33*profile)
  const v=mix(y+lift+coast*mix(.132*low,-.057+.036*low,narrow),
    zoom*horizonY(d,(top+.124*low+.082*narrow+.041*profile)/zoom),close)
  const local=rotate(zAxis,az*rad).multiply(rotate(xAxis,-theta*rad)).multiply(rotate(zAxis,mix(roll,180,.82*profile)*rad))
  // Hold the exact incoming line of sight all the way to the star.
  const eye=zAxis.clone().applyQuaternion(local)
  const align=new Quaternion().setFromUnitVectors(eye,incoming)
  local.premultiply(new Quaternion().slerp(align,smooth(9,0,t)))
  const ray=screen(u/zoom,v/zoom,1,ar).normalize()
  const observer=zAxis.clone().applyQuaternion(local).multiplyScalar(r)
  const q=frame.clone().multiply(local).multiply(new Quaternion().setFromUnitVectors(ray,forward))
  const delta=observer.clone().applyQuaternion(frame).multiplyScalar(redRadius/lightYear)
  if(t>end-8){
    const turn=bendCourse(delta,axes.outbound,cygnusLegLY,swanTurn,t-end)
    q.premultiply(turn)
    delta.applyQuaternion(turn)
  }
  let skyLight=light
  if(hand<1){
    // Continue the old tangent for the first moments only. Holding its
    // extrapolated angular velocity through the entire turn can reverse
    // the pan when the new course is nearly opposite to the old one.
    const old=giantViews(redStops.betelgeuseFlight+elapsed/(1+elapsed),ar,previous,height)
    q.copy(old.q.slerp(q,hand))
    skyLight=mix(old.skyLight,light,hand)
    if(t<begin+6)delta.lerp(old.sky.sub(target),smooth(begin+6,begin,t)).setLength(r*redRadius/lightYear)
  }
  const sky=target.clone().add(delta),inverse=q.clone().invert()
  const sight=delta.clone().negate().normalize().applyQuaternion(inverse)
  const toward=previous.target.clone().sub(sky).applyQuaternion(inverse)
  const star={...project(sight,ar,zoom),d:d*zoom}
  const camera=frame.clone().invert().multiply(q)
  observer.copy(delta).applyQuaternion(frame.clone().invert()).multiplyScalar(lightYear/redRadius)
  return {t,r,sky,q,camera,observer,sight,star,toward,old:project(toward,ar,zoom),hand,zoom,skyLight}
}
export type RedView=ReturnType<typeof redViews>
