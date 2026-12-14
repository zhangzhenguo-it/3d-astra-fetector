import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {AU,eagleBasis,eagleFront,eaglePosition,lightYear} from './astrometry.ts'
import {project} from './cassiopeiaView.ts'
import {stellarTransit} from './centauri.ts'
import {crabAxes,crabFraming,crabViews} from './crabView.ts'
import {bow,bowRange,cluster,eagleKeys,eagleStops,engine,globules,jetSpine,modelAU,modelLY,newborn,pillars,proto} from './eagle.ts'
import {mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {stellarKeyTime} from './stellarClock.ts'

const clock=(sec:number)=>stellarKeyTime(sec)-eagleKeys.eagle
const start=eagleKeys.eagleFlight-eagleKeys.eagle
const forward=V(0,0,-1)
export function eagleAxes(ar:number){
  const previous=crabAxes(ar),begin=eagleStops.eagleFlight
  const last=crabViews(begin,ar,previous),before=crabViews(begin-.001,ar,previous)
  const sky=previous.previous.previous.previous.previous.toSky
  const {x,y,z}=eagleBasis
  const frame=sky.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)))
  const target=eaglePosition.clone().applyQuaternion(sky)
  const heading=target.clone().sub(previous.target).normalize()
  const marker=target.clone().addScaledVector(heading,-eagleFront)
  const lateral=last.sky.clone().sub(marker).projectOnPlane(heading)
  const drift=last.sky.clone().sub(before.sky).multiplyScalar(1000).projectOnPlane(heading)
  const inbound=heading.clone().negate().applyQuaternion(frame.clone().invert())
  const az=Math.atan2(inbound.x,inbound.z)/rad,el=Math.asin(inbound.y)/rad
  return {previous,frame,heading,target,marker,lateral,drift,az,el}
}
export type EagleAxes=ReturnType<typeof eagleAxes>

const atEdge=(eagleFront+AU/lightYear)/modelLY
const summit=V(8.81,33.43,15.87)
const centre=V(-.7,10,15)
const path:Track=[]
// Time, tracked position, logarithmic dolly radius, azimuth, elevation,
// roll, magnification and the aim's offset from the centre of the sensor.
function key(t:number,p:Vector3,r:number,a:number,b:number,roll:number,lens:number,x:number,y:number){
  path.push([t,p.x,p.y,p.z,Math.log(r),a,b,roll,lens,x,y])
}
// Approach from the Crab direction. Keep the nebula compact until the
// last part of the crossing. The inset measures range to the near rim.
key(start,pillars,atEdge,0,0,-49,.99,.151,.066)
key(-273,pillars,atEdge,0,0,-40,1,.181,.049)
key(-241,pillars,atEdge,0,0,-36,.99,.111,.044)
key(-138,pillars,atEdge,0,0,-35,.98,.087,.039)
key(-109,pillars,atEdge,0,0,-37,.99,.157,.066)
key(-81,pillars,atEdge,0,0,-37,1.05,.138,.047)
key(-61,pillars,atEdge,0,0,-35,1.015,.125,.033)
key(-45,pillars,atEdge,0,0,-32,.91,.093,-.011)
key(-30,pillars,atEdge,0,0,-28,.655,.069,-.061)
key(-17,pillars,atEdge,0,0,-26,.429,.056,-.09)
key(-8,pillars,atEdge,0,0,-28,.437,.061,-.098)
key(0,pillars,atEdge,0,0,-31,.461,.08,-.088)
// Wide field, swing toward the OB association, then pick the much
// smaller pillars out of the cavity below the cluster.
key(12,pillars,571,1,5,-32,.475,.107,-.084)
key(23,V(-7,44,9),492,7,11,-26,.493,.075,-.032)
key(34,V(12,123,3),378,11,10,-15,.668,.088,.034)
key(43,cluster,283,6,5,-6,1.041,.079,.068)
key(51,V(21,128,3),251,-2,-1,3,.926,.043,.039)
key(61,V(3,39,14),229,-7,2,6,1.155,.059,.034)
key(70,centre,223,-4,3,4,1.62,.07,.039)
key(81,centre,211,0,0,0,1.863,.073,.039)
key(92,centre,189,1,1,-1,1.676,.067,.034)
// From the west side the foreground half of the left column (1B)
// separates from 1A. The other two columns remain to the right.
key(102,centre,159,-8,4,-5,1.32,.03,.039)
key(114,centre,128,-34,9,-9,1.025,-.039,.046)
key(126,centre,109,-65,12,-3,.819,-.035,.055)
key(135,centre,94,-79,8,4,.697,.018,.069)
key(145,V(3,15.4,19),72,-68,12,7,.791,.089,.084)
key(156,V(6.8,25.9,18.2),32.4,-33,7,3,1.043,.116,.048)
key(167,V(8.8,32.8,16.4),17,-3,14,-7,1.097,.074,.019)
// Run just above the ionisation front. The atmosphere moves, while the
// coordinates of the cold pillar and the evaporating globules stay fixed.
key(177,summit,10.6,37,27,-13,1.04,-.028,.04)
key(186,summit,5.66,79,28,-9,1.175,-.041,.061)
key(194,summit,3.35,127,36,3,1.163,.009,.012)
key(201,summit,4.31,166,43,11,1.035,.104,-.007)
key(209,proto,6.79,213,35,13,.956,.117,.069)
key(217,proto,6.36,251,28,7,1.07,.114,.047)
key(224,proto,3.69,292,24,-7,1.19,.046,.033)
key(231,proto,1.39,323,16,-13,1.06,.023,.061)
key(237,proto,.353,342,17,-8,.97,.061,.068)
// Move the origin to the protostar for the AU-scale passage. The camera
// follows a single path all the way to the accretion footprints.
key(243,proto,.181,367,22,6,1.145,.067,.045)
key(252,proto,.128,409,40,13,1.124,.064,.024)
key(261,proto,.087,458,17,5,.937,.031,.062)
// Hold outside the flared disk while cutting across its dark lane.
key(268,proto,.056,502,.5,-7,.864,.018,.057)
key(270,proto,.052,514,5.6,-9,.869,.014,.058)
key(275,proto,.021,543,30,-15,.95,.035,.05)
key(281,proto,.0024,572,39,-11,1.03,.069,.063)
key(287,proto,.00031,614,39,1,.994,.066,.061)
key(293,proto,.000061,658,26,14,1.03,.073,.04)
key(300,proto,.0000206,701,17,9,1.052,.042,.051)
key(306,proto,.0000159,737,6,-5,1.039,-.043,.08)
key(312,proto,.000038,778,-3,-14,.967,-.03,.038)
key(320,proto,.00084,832,16,-13,.963,.031,.059)
key(326,proto,.029,844,27,-5,1.02,.093,.083)
// Emerge along the flank instead of climbing back over the crown.
// The rear cloud comes into view through the gap between the fingers.
key(333,proto,3.24,823,22,7,.954,.103,.074)
// Across the gap to the star emerging from a finger of the rear cloud.
key(341,V(2,28,4),23.8,787,23,13,.901,.064,.048)
key(349,newborn,11.9,774,12,4,1.146,.041,.05)
key(356,newborn,3.93,784,19,-9,1.174,.011,.086)
key(361,newborn,2.73,808,24,-12,1.08,-.055,.074)
key(367,V(-5,25,-16),13.6,839,15,-10,.947,-.026,.067)
// The jet belongs to a different object. Catch up with a compact knot
// and follow that same knot to the leading shock before looking back.
key(374,engine,27.5,862,12,4,.909,.076,.061)
key(384,engine,29.6,825,9,11,1.019,.075,.037)
key(391,engine,22.1,795,6,8,1.014,.053,.037)
key(398,engine,7.27,766,11,-7,1.027,.006,.063)
key(406,engine,2.56,743,17,-16,.921,-.04,.056)
key(414,engine,2.04,719,7,-6,.975,-.023,.04)
key(422,bow,2.36,692,5,6,.967,.105,.033)
key(429,bow,3.47,666,12,12,1.072,.101,.063)
key(436,bow,5.96,654,21,9,1.076,.069,.061)
key(443,V(-3,36,-10),24,651,23,-5,.88,.056,.048)
key(451,V(-3,26,-4),61,663,18,-11,.837,.039,.074)
key(461,centre,112,694,8,-5,.93,.022,.04)
key(470,centre,164,720,0,0,1.387,.034,.035)
key(478,centre,269,731,4,7,1.007,.033,.027)
key(486,pillars,1300,741,7,11,.912,.094,.05)
key(498,pillars,12740,749,10,7,.973,.049,.049)
key(510,pillars,113000,754,13,3,1,.034,.034)

export function knotDistance(t:number){
  return bowRange*smooth(391,422,t)
}
export function eagleWide(sec:number){
  const t=clock(sec)
  return pulse(-268,-241,-138,-107,t)+smooth(490,509,t)
}

export function eagleViews(sec:number,ar:number,axes=eagleAxes(ar),height=860){
  const t=clock(sec),{frame,target,heading}=axes
  const [x,y,z,d,a,b,roll,mag,u,v]=track(t,path)
  const knot=knotDistance(t)
  const aim=t>391&&t<422?jetSpine(knot):V(x,y,z)
  const hand=smooth(0,15.5,sec-eagleStops.eagleFlight)
  const inbound=t<0?stellarTransit(sec):null
  const km=inbound?.toKm??AU
  const axial=smooth(22,0,t)
  let az=a+axes.az*axial,el=b+axes.el*axial
  let r=Math.exp(d)
  if(inbound){
    const dt=t-start
    // Continue both the position and the transverse velocity of the
    // preceding orbit. Match the measured range even during the turn.
    const side=axes.lateral.clone().addScaledVector(axes.drift,dt/(1+.17*dt)).multiplyScalar(smooth(47,5,dt))
    const remaining=km/lightYear
    const local=side.addScaledVector(heading,-Math.sqrt(remaining*remaining-side.lengthSq())-eagleFront)
      .applyQuaternion(frame.clone().invert())
    r=local.length()/modelLY
    az=Math.atan2(local.x,local.z)/rad
    el=Math.asin(local.y/local.length())/rad
  }
  const camera=new Quaternion().setFromEuler(new Euler(-el*rad,az*rad,0,'YXZ'))
  const offset=V(0,0,r).applyQuaternion(camera),observer=offset.clone().add(aim)
  const sky=observer.clone().sub(pillars).multiplyScalar(modelLY).applyQuaternion(frame).add(target)
  const thin=smooth(1.32,.54,ar),low=smooth(841,394,height)
  const wide=pulse(-85,-32,27,49,t)+pulse(63,77,140,156,t)+pulse(441,456,485,496,t)
  const jet=pulse(364,374,391,398,t)
  const close=pulse(225,240,324,334,t)
  const photosphere=pulse(287,296,313,319,t)
  const width=mix(.82,1.29,jet+wide*pulse(97,111,149,156,t)+photosphere)
  // Ease into the portrait lens. Hard limits here produce a small
  // angular kick as the jets come into the frame.
  const ratio=ar/width
  const fit=ratio<.94?ratio:1-Math.max(0,1.06-ratio)**2/.24
  const localWeight=.74+.26*Math.max(wide,jet,close)
  let zoom=mag*mix(1,fit,localWeight)*(1-low*.109)
  // On a short landscape screen the upper limb of the resolved star
  // needs the space normally reserved for lifting the aim over the HUD.
  const lift=.116*low*(1-thin)*(1-.73*wide-.24*jet-.81*photosphere-.79*pulse(167,184,201,210,t))
  const sx=u*(1-.48*thin),sy=v+smooth(-20,2,t)*(.083*thin+lift)+
    pulse(start,-274,-25,-6,t)*mix(.145*low,-.056,thin)
  // A narrow sensor cuts off the illuminated globule halfway through
  // the turn. Pan toward its actual world position while retaining the
  // same orbit, so we see the opposite side of the same finger.
  const ridge=smooth(1.46,.75,ar)*pulse(160,176,202,218,t)
  if(ridge>0){
    const local=globules[0].head.clone().sub(observer).applyQuaternion(camera.clone().invert())
    camera.multiply(new Quaternion().setFromUnitVectors(forward,local.normalize()).slerp(new Quaternion(),1-.92*ridge))
  }
  camera.multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(screen(sx/zoom,sy/zoom,1,ar).normalize(),forward))
  const q=frame.clone().multiply(camera)
  const crossed=smooth(-111,-37,t)*smooth(506,479,t)
  let skyLight=1.54-.97*crossed-.44*pulse(69,103,437,482,t)
  if(hand<1){
    const old=crabViews(sec,ar,axes.previous,height)
    q.copy(old.q.slerp(q,hand))
    camera.copy(frame).invert().multiply(q)
    zoom=mix(old.zoom,zoom,hand)
    skyLight=mix(old.skyLight,skyLight,hand)
  }
  const inverse=camera.clone().invert()
  const screenOf=(p:Vector3)=>project(p.clone().sub(observer).applyQuaternion(inverse),ar,zoom)
  const center=screenOf(pillars)
  const ir=pulse(198,225,453,475,t)
  // Subtract the target on the CPU in double precision. At the closest
  // pass the star is only a few millionths of a mesh unit in radius.
  const diskEye=observer.clone().sub(proto).multiplyScalar(modelAU)
  const inside=pulse(218,239,329,336,t)
  // Logarithmic radial travel in a short shutter interval. Evaluate the
  // same path even on a paused seek, independently of the display rate.
  const diskTravel=inside>0?Math.abs(track(t+.01,path)[3]-d):0
  return {t,km,r,observer,sky,aim,diskEye,diskTravel,q,camera,zoom,hand,skyLight,ir,inside,center,
    core:screenOf(proto),young:screenOf(newborn),nozzle:screenOf(engine),knot}
}
export type EagleView=ReturnType<typeof eagleViews>

// Independent camera dolly for the metre-scale vehicle. The hold runs
// from 39 s to 76 s after departure in real playback time.
const chase:Track=[
  [start,-.083,.029,233,-13,8399,-15],[-286,-.161,.076,36,1,8440,6],
  [-274,-.207,.089,63,14,8497,21],[-257,-.112,.07,376,12,8556,12],
  [-241,-.016,.012,1450,-7,8592,-12],[-193,.013,.003,1890,2,8643,-3],
  [-138,.029,-.008,1400,11,8687,18],[-121,-.072,.023,494,4,8725,9],
  [-106,-.145,.066,95,-12,8781,-19],[-91,-.21,.067,32,-9,8823,-10],
  [-76,-.167,.037,64,13,8844,17],[-58,-.111,.043,119,9,8878,13],
  [-41,-.17,.079,55,-9,8904,-14],[-25,-.213,.069,37,-14,8938,-19],
  [-10,-.262,.107,69,3,8955,11],[0,-.298,.157,105,14,8961,22],
  [13,-.311,.2,142,5,8968,9],[26,-.251,.167,79,-13,8984,-21],
  [38,-.158,.087,39,-6,9016,-9],[51,-.192,.073,69,11,9055,22],
  [65,-.271,.101,104,11,9068,14],[79,-.304,.153,156,-5,9077,-13],
  [94,-.284,.194,142,-11,9081,-22],[109,-.182,.258,84,3,9107,7],
  [122,.038,.33,145,14,9146,21],[136,.267,.357,175,1,9168,7],
  [150,.308,.155,104,-14,9184,-22],[164,.268,.05,64,-1,9226,-12],
  [180,.226,.038,56,13,9268,18],[195,.262,.114,94,4,9281,12],
  [210,.301,.163,117,-13,9296,-17],[224,.282,.209,66,-5,9337,-13],
  [239,.228,.248,101,12,9354,18],[252,.101,.279,144,8,9376,20],
  [267,-.152,.269,151,-9,9404,-8],[282,-.294,.18,108,-11,9417,-20],
  [296,-.312,.103,133,6,9443,14],[308,-.326,.151,164,13,9454,22],
  [321,-.286,.226,92,-2,9477,-8],[334,-.172,.127,39,-12,9524,-19],
  [347,-.235,.069,77,1,9553,5],[361,-.307,.061,122,14,9568,23],
  [376,-.303,.163,134,3,9593,4],[391,-.245,.2,97,-14,9634,-18],
  [403,-.199,.227,47,-7,9661,-16],[415,-.165,.173,64,9,9675,16],
  [427,-.227,.084,102,11,9682,19],[441,-.111,.04,58,-8,9704,-18],
  [455,-.228,.132,96,-11,9753,-22],[469,-.297,.138,139,5,9780,9],
  [481,-.253,.124,49,12,9789,19],[490,-.149,.068,31,4,9821,5],
  [499,-.043,.034,255,-11,9867,-16],[510,.003,.008,1710,-7,9895,-11]
]
export function eagleFraming(sec:number,ar:number,height=860){
  const t=clock(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const thin=smooth(1.18,.55,ar),low=smooth(820,378,height)
  const coast=pulse(start,-278,-30,-5,t)
  const rise=mix(.152*low,.101+.088*low,thin)
  const alongside=pulse(288,300,311,322,t)*smooth(1.56,1.26,ar)
  const rig={
    x:x*(1-.106*thin)-.021*thin*coast+.041*thin*pulse(167,177,194,204,t)
      -.038*alongside-.049*smooth(1.5,.99,ar)*pulse(393,404,418,432,t),
    y:y+.112*thin*pulse(288,298,315,321,t)+rise*(1-2.55*y)*(1-coast)+coast*mix(.135*low,-.059,thin),
    z:z*(1+thin*(1.05+.96*pulse(214,234,319,335,t)-.89*eagleWide(sec))),
    rx:pitch*rad,ry:yaw*rad,rz:bank*rad
  }
  if(t<start+7){
    const old=crabFraming(sec,ar,height),f=smooth(start,start+7,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}
