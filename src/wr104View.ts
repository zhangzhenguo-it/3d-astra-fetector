import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {AU,lightYear,wrNorth,wrPosition,wrWest} from './astrometry.ts'
import {project} from './cassiopeiaView.ts'
import {stellarTransit} from './centauri.ts'
import {cluster,eagleStops,modelLY,pillars} from './eagle.ts'
import {eagleAxes,eagleFraming,eagleViews} from './eagleView.ts'
import {mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {stellarKeyTime} from './stellarClock.ts'
import {apex,carbonRadius,obRadius,orbitA,orbitB,wrDeparture,wrKeys,wrStops} from './wr104.ts'
import {binaryAt,inclination,third,trailAt,turnsAt} from './wr104Flow.ts'

const clock=(sec:number)=>stellarKeyTime(sec)-wrKeys.wr104
const auPerLy=lightYear/AU
const forward=V(0,0,-1)
const begin=eagleStops.toWR104
const first=clock(begin),inbound=clock(wrStops.wrFlight)
export function wrAxes(ar:number){
  const previous=eagleAxes(ar)
  const {toSky}=previous
  // The Earth is at elevation -i in the orbital frame. Apply the
  // inverse rotation here, from the orbital frame back onto the sky.
  const x=wrWest,y=wrNorth.clone().applyAxisAngle(x,-inclination)
  const z=wrPosition.clone().normalize().negate().applyAxisAngle(x,-inclination)
  const frame=toSky.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)))
  const target=wrPosition.clone().applyQuaternion(toSky)
  const heading=target.clone().sub(previous.target).normalize()
  const last=eagleViews(begin,ar,previous)
  const start=last.sky.clone().sub(previous.target)
  const velocity=last.sky.clone().sub(eagleViews(begin-.001,ar,previous).sky).multiplyScalar(1000)
  const approach=heading.clone().negate().applyQuaternion(frame.clone().invert())
  const az=Math.atan2(approach.x,approach.z)/rad,el=Math.asin(approach.y)/rad
  const unit=start.clone().normalize(),initial=velocity.dot(unit)
  const drift=velocity.clone().addScaledVector(unit,-initial).divideScalar(start.length())
  const radii:Track=[[0,start.length()],[2,88.5],[5,91.5],[9,95],[12,103],[inbound-first,wrDeparture.advance]]
  return {previous,frame,target,heading,unit,initial,drift,radii,az,el}
}
export type WRAxes=ReturnType<typeof wrAxes>

// Leave M16 with its actual sightline and velocity. Merge onto the great
// baseline as the navigation chart opens, matching the log-range slope.
function depart(t:number,axes:WRAxes){
  const dt=t-first
  const {unit,initial,drift,radii,heading}=axes
  const [distance]=track(dt,radii,{start:[initial],end:[wrDeparture.speed]})
  // Keep receding from the Pillars throughout the turn. A straight
  // chord between the end poses would swing back toward the nebula.
  const direction=unit.clone().addScaledVector(drift,dt*smooth(5,0,dt)).normalize()
  const turn=new Quaternion().setFromUnitVectors(direction,heading)
  direction.applyQuaternion(new Quaternion().slerp(turn,smooth(first,inbound,t)))
  return axes.previous.target.clone().addScaledVector(direction,distance)
}

// Radius in AU, azimuth, elevation, roll, lens, framing, then aim along
// the moving line of centres. Other targets use their own worldlines.
const orbit:Track=[]
function shot(t:number,r:number,az:number,el:number,roll:number,lens:number,x:number,y:number,aim=0){
  orbit.push([t,Math.log(r),az,el,roll,lens,x,y,aim])
}
shot(first,15,0,0,13,.96,.157,.046)
shot(inbound,15,0,0,10,.98,.148,.048)
shot(-128,15,0,0,5.1,1,.129,.055)
shot(-120,15,0,0,3.92,1,.135,.054)
shot(-89,15,0,0,3.18,1.002,.129,.05)
shot(-59,15,0,0,2.39,1.004,.134,.05)
// Cross each dust ridge on a fixed bearing. A nearly level horizon
// and a fixed point of aim let the two lights separate in place.
shot(-43,15,0,0,1,.973,.102,.051)
shot(-38,15,0,0,.5,.956,.085,.052)
shot(-27,15,0,0,0,.904,.067,.05)
shot(-16,15,0,0,0,1.032,.063,.047)
shot(-8,15,0,0,0,1.328,.062,.045)
shot(0,15,0,0,0,1.57,.062,.045)
// Let the close pair settle. Pull straight back, then gradually
// level out over the orbital pole for the first wide view.
shot(7,15.7,0,0,0,1.54,.063,.046)
shot(12,21,0,0,0,1.331,.068,.05)
shot(18,47,0,0,0,1.145,.074,.056)
shot(26,174,0,0,0,1.035,.078,.059)
shot(34,647,0,0,0,.983,.076,.056)
shot(41,1590,0,0,0,.969,.065,.049)
shot(48,2440,0,0,0,.983,.049,.039)
shot(60,2820,0,0,0,1.001,.043,.033)
shot(71,3050,0,0,0,1,.048,.04)
shot(81,4690,-4,2,0,.987,.061,.047)
shot(90,9170,-11,4,0,.959,.076,.052)
shot(98,14800,-18,6,0,.95,.079,.053)
// Pass the tertiary with the binary still in the frame.
shot(104,12600,-22,7,-1,.949,.074,.051)
shot(112,6630,-26,7,-1,.95,.018,.024)
shot(120,2960,-32,6,-1,.964,-.102,.031)
shot(126,2300,-36,5,-1,.973,-.13,.043)
shot(132,3010,-41,4,-1,.954,-.083,.046)
shot(142,4410,-51,2,0,.92,.049,.046)
// First descend to see the thin shells edge-on. Move back above
// their rim before pushing in, avoiding a spinning tunnel of coils.
shot(150,4290,-66,1,0,.924,.065,.052)
shot(158,4090,-78,0,0,.947,.07,.055)
shot(164,3980,-78,0,0,.963,.07,.055)
shot(173,3720,-63,0,0,.957,.069,.054)
shot(181,2880,-51,0,0,.95,.068,.053)
shot(191,907,-50,0,0,.963,.066,.051)
shot(201,229,-50,0,0,.989,.064,.048)
shot(211,66,-50,0,0,1.018,.062,.045)
shot(218,29,-49,0,0,1.047,.062,.044)
shot(224,17,-48,0,0,1.066,.062,.044)
// Approach the barycentre and hold the frame as the binary moves
// across it. The camera does not rotate with the stars.
shot(233,9.1,-40,2,0,1.093,.057,.05,-.2)
shot(242,7.1,-31,4,0,1.113,.054,.052,-.36)
shot(255,6.7,-26,5,0,1.122,.051,.052,-.39)
shot(265,6.4,-24,5,0,1.114,.054,.052,-.42)
shot(273,5.5,-23,5,0,1.08,.057,.051,-.9)
shot(282,3.8,-22,5,0,1.036,.062,.05,-orbitA)
// A shallow arc at each photosphere. Re-establish the scale of the
// orbit before crossing the line of centres to the other star.
shot(290,.994,-19,6,-1,1.025,.066,.052,-orbitA)
shot(299,.211,-13,7,-1,1.02,.066,.051,-orbitA)
shot(307,.096,-6,7,-1,1.001,.063,.046,-orbitA)
shot(314,.085,3,6,-1,.975,.061,.042,-orbitA)
shot(320,.092,11,5,-1,.981,.061,.045,-orbitA)
shot(327,.246,17,4,-1,1.003,.064,.051,-orbitA)
shot(336,1.44,19,4,0,1.037,.067,.053,-orbitA)
shot(342,3.93,18,4,0,1.032,.066,.055,-1.12)
shot(346,5.38,17,4,0,1.012,.063,.057,-.35)
shot(352,4.06,14,3,0,1.009,.066,.055,orbitB)
shot(361,1.039,7,2,0,1.019,.072,.05,orbitB)
shot(369,.304,0,1,0,1.013,.067,.046,orbitB)
shot(377,.205,-7,0,0,.997,.06,.043,orbitB)
shot(384,.22,-15,-1,0,.99,.057,.043,orbitB)
shot(390,.461,-20,-2,0,1.006,.059,.049,orbitB)
shot(398,1.756,-24,-3,0,1.029,.064,.052,orbitB)
shot(406,4.9,-24,-4,0,1.045,.07,.053,-.35)
// Approach the apex broadside. Keep it fixed while the interaction
// front fills the view and the eye picks out the outflow.
shot(414,4.21,-22,-4,0,1.048,.074,.052,.025)
shot(423,1.784,-16,-4,0,1.04,.071,.051,apex)
shot(433,.66,-8,-3,0,1.027,.067,.05,apex+.038)
shot(442,.413,1,-2,0,1.008,.066,.047,apex+.021)
shot(450,.536,9,-1,0,.997,.068,.044,apex)
shot(460,2.64,15,0,0,.977,.074,.047,apex)
// Carry the line of sight with one gas parcel. Ease away from the
// knot only once the surrounding gas has cooled into carbon grains.
shot(469,5.32,18,1,0,.972,.078,.054,apex)
shot(479,6.31,16,2,0,.982,.081,.059)
shot(489,6.74,10,3,0,1.016,.078,.056)
shot(498,7.91,6,4,0,1.034,.074,.055)
shot(504,14.2,3,3,0,1.021,.071,.056)
shot(512,61,0,1,0,.972,.065,.06)
shot(520,195,0,0,0,.937,.058,.064)
// Keep north up for the entire measured orbit. The stars turn and
// the knot moves outward. The camera retreats at a declining rate.
shot(532,436,0,0,0,.933,.051,.061)
shot(548,618,0,0,0,.931,.049,.058)
shot(569,810,0,0,0,.942,.05,.054)
shot(592,1060,0,0,0,.964,.055,.052)
// From the pole to Earth's line of sight, pause there, then reverse
// the tilt once to see how the same plume projects into a pinwheel.
shot(604,1290,0,-10,0,.963,.063,.052)
shot(616,1570,0,-29,0,.961,.067,.052)
shot(628,1990,0,-40,0,.971,.064,.049)
shot(638,2170,0,-40,0,.982,.061,.047)
shot(646,2320,0,-40,0,.99,.058,.045)
shot(658,2650,0,-25,0,1.012,.055,.042)
shot(672,3180,0,0,0,1.035,.051,.04)
shot(680,4320,0,0,0,1.013,.056,.048)
shot(690,11400,0,0,0,.982,.071,.054)
shot(700,36000,0,0,0,.971,.083,.051)
shot(710,204000,3,2,0,.991,.068,.036)
shot(719,1160000,5,3,0,.997,.042,.023)
shot(724,2150000,6,4,0,1,.031,.017)

export function wrWide(sec:number){
  const t=clock(sec)
  return pulse(-139,-120,-59,-32,t)+smooth(704,722,t)
}
export type WRDeparture={sky:Vector3,q:Quaternion,zoom:number}
export function wrViews(sec:number,ar:number,axes=wrAxes(ar),height=860,departure?:WRDeparture){
  const t=clock(sec),{target,frame}=axes
  const turns=turnsAt(t),stars=binaryAt(turns),parcel=trailAt(turns)
  const [logR,a,b,roll,lens,x,y,along]=track(t,orbit)
  const focusB=pulse(97,120,126,145,t)
  const follow=pulse(460,463,514,536,t)
  const aim=stars.axis.clone().multiplyScalar(along).addScaledVector(third,focusB).lerp(parcel,follow)
  const hand=smooth(first,inbound,t)
  const previous=t<inbound?eagleViews(sec,ar,axes.previous,height):null
  const approach=t<0&&!previous?stellarTransit(sec):null
  const sky=previous?depart(t,axes):target.clone()
  let r=Math.exp(logR)
  if(approach)r=approach.toKm/AU
  if(previous)r=sky.distanceTo(target)*auPerLy
  const align=smooth(44,6,t)
  let az=a+align*axes.az,el=b+align*axes.el
  if(previous){
    const local=sky.clone().sub(target).normalize().applyQuaternion(frame.clone().invert())
    az=Math.atan2(local.x,local.z)/rad
    el=Math.asin(local.y)/rad
  }
  const camera=new Quaternion().setFromEuler(new Euler(-el*rad,az*rad,0,'YXZ'))
  const observer=V(0,0,r).applyQuaternion(camera).add(aim)
  if(!previous)sky.add(observer.clone().applyQuaternion(frame).divideScalar(auPerLy))
  const thin=smooth(1.27,.56,ar),low=smooth(810,387,height)
  const wide=pulse(-24,-5,15,36,t)+pulse(37,48,195,218,t)+
    pulse(223,233,267,280,t)+pulse(398,406,415,428,t)+pulse(501,518,698,712,t)
  const surface=pulse(287,304,324,337,t)+pulse(357,369,386,399,t)
  const fit=Math.min(1,ar/(.81+.35*wide+.38*surface))
  let zoom=lens*mix(1,fit,.7+.3*Math.max(wide,surface))*(1-.103*low)
  const coast=smooth(-9,-34,t)
  const rise=mix(.117*low,.101+.049*low,thin)
  const sx=x*(1-.53*thin),sy=y+mix(rise*(1-.51*wide-.68*surface),mix(.134*low,-.05,thin),coast)
  camera.multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(screen(sx/zoom,sy/zoom,1,ar).normalize(),forward))
  const q=frame.clone().multiply(camera)
  const close=pulse(209,233,504,527,t)
  const nearWind=smooth(110,8,observer.length())
  const closePass=smooth(16,3,Math.min(observer.distanceTo(stars.wr)/carbonRadius,observer.distanceTo(stars.ob)/obRadius))
  let skyLight=1.54-pulse(-53,-28,700,721,t)*1.13-.312*close
  if(previous){
    q.copy(previous.q.slerp(q,hand))
    camera.copy(frame).invert().multiply(q)
    zoom=mix(previous.zoom,zoom,hand)
    skyLight=mix(previous.skyLight,skyLight,hand)
  }
  if(departure){
    sky.copy(departure.sky)
    q.copy(departure.q)
    zoom=departure.zoom
    camera.copy(frame).invert().multiply(q)
    observer.copy(sky).sub(target).applyQuaternion(frame.clone().invert()).multiplyScalar(auPerLy)
    r=observer.length()
  }
  const inverse=camera.clone().invert()
  const screenOf=(p:Vector3)=>project(p.clone().sub(observer).applyQuaternion(inverse),ar,zoom)
  return {t,r,turns,stars,parcel,aim,observer,sky,q,camera,zoom,hand,close,nearWind,closePass,skyLight,
    center:screenOf(V()),wr:screenOf(stars.wr),ob:screenOf(stars.ob),b:screenOf(third),
    shock:screenOf(stars.shock),knot:screenOf(parcel)}
}
export type WRView=ReturnType<typeof wrViews>

// Keep one light attached to each wind source. Swapping their positions
// at equal distances would flash across the probe's foil during a pass.
export function wrLighting(v:WRView,axes:WRAxes){
  const {observer,stars,hand,sky,t,nearWind:near,closePass:hot}=v
  const inv=v.camera.clone().invert()
  const wa=stars.wr.clone().sub(observer),wb=stars.ob.clone().sub(observer)
  const red=wb.lengthSq()/(wa.lengthSq()+wb.lengthSq())
  const blue=wb.normalize().applyQuaternion(inv)
  const key=wa.normalize().applyQuaternion(inv).lerp(blue,.48*(1-near))
  if(hand<1){
    const old=axes.previous
    const prior=cluster.clone().sub(pillars).multiplyScalar(modelLY).applyQuaternion(old.frame)
      .add(old.target).sub(sky).normalize().applyQuaternion(v.q.clone().invert())
    key.lerp(prior,1-hand)
  }
  key.addScaledVector(V(.25,.85,.319),.43-.36*near).normalize()
  const lightB=pulse(98,118,128,147,t)
  const fill=V(4,3,-5).lerp(blue.multiplyScalar(6),near)
  if(lightB>0)fill.lerp(third.clone().sub(observer).normalize().applyQuaternion(inv).multiplyScalar(6),lightB)
  const warmth=hand*smooth(-53,-14,t)*mix(.86,1,near)
  const energy=6.1+2.38*hot,share=mix(.24,.76,red)
  return {key,fill,warmth,lightB,keyPower:mix(2.892,energy*share,near),
    fillPower:mix(1.447,energy*(1-share),near)+.77*lightB}
}

// Same metre-scale spacecraft rig as the preceding survey. Keep the
// wings outside the hot centre as the ship trades sides with star B.
const chase:Track=[
  [first,-.20,.095,35,9,9804,13],[-153,-.176,.068,34,1,9820,2],
  [inbound,-.208,.083,49,-6,9844,-8],[-138,-.166,.062,90,-4,9857,-6],
  [-128,-.072,.03,496,3,9868,2],[-120,-.019,.011,1440,6,9875,6],
  [-91,.011,.003,1890,2,9892,3],[-59,.029,-.003,1410,-4,9907,-3],
  [-49,-.023,.017,795,-2,9913,-2],[-42,-.104,.047,374,2,9917,2],
  [-38,-.151,.071,226,4,9920,4],[-31,-.219,.101,94,5,9929,5],
  [-23,-.241,.123,77,2,9937,1],[-10,-.261,.14,75,-3,9951,-4],
  [0,-.271,.161,95,-2,9960,-4],
  [16,-.282,.174,114,3,9975,2],[34,-.287,.21,145,6,9991,6],
  [51,-.275,.174,131,4,10006,4],[70,-.244,.116,89,-2,10023,-3],
  [86,-.228,.103,78,-4,10036,-5],[101,-.253,.155,119,0,10053,0],
  [115,-.079,.29,152,5,10065,4],[131,.203,.246,138,6,10081,6],
  [149,.262,.163,99,2,10097,2],[168,.239,.123,74,-2,10114,-3],
  [193,.247,.11,79,-4,10128,-5],[212,.259,.139,110,-1,10139,-3],
  [232,.279,.195,141,4,10152,4],[251,.29,.207,144,6,10172,6],
  [270,.194,.258,114,2,10189,2],[283,-.07,.283,127,0,10200,-2],
  [300,-.268,.231,152,-4,10214,-5],[316,-.304,.18,159,-5,10229,-5],
  [332,-.283,.137,121,-2,10244,-2],[346,-.272,.121,89,3,10256,4],
  [362,-.284,.167,122,6,10271,6],[378,-.303,.213,158,5,10284,4],
  [393,-.287,.184,120,2,10298,2],[407,-.239,.144,78,0,10310,-1],
  [424,-.246,.119,88,-4,10324,-5],[444,-.273,.16,133,-6,10342,-6],
  [460,-.27,.195,130,-2,10354,-2],[479,-.238,.143,86,3,10371,2],
  [498,-.215,.099,86,4,10389,5],[520,-.256,.127,116,1,10405,2],
  [544,-.274,.155,124,-3,10422,-3],[569,-.244,.123,101,-4,10441,-6],
  [592,-.22,.095,83,-1,10458,-2],[615,-.222,.102,93,3,10474,4],
  [639,-.263,.147,125,5,10492,6],[663,-.274,.169,133,2,10512,2],
  [684,-.23,.11,95,-3,10528,-4],[700,-.182,.068,59,-5,10544,-5],
  [711,-.11,.047,98,-1,10557,-1],[724,.001,.006,1830,5,10573,4]
]
export function wrFraming(sec:number,ar:number,height=860){
  const t=clock(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const thin=smooth(1.18,.55,ar),low=smooth(820,378,height)
  const coast=smooth(-9,-34,t),rise=mix(.148*low,.083+.071*low,thin)
  const faces=pulse(282,295,328,341,t)+pulse(354,366,390,402,t)
  const rig={x:x*(1-.1*thin),y:y+mix(rise*(1-2.4*y),mix(.135*low,-.059,thin),coast)+thin*(.105*faces+
      .128*pulse(333,343,349,361,t)+.081*pulse(426,439,449,461,t)),
    z:z*(1+thin*(1.03+.8*faces-.89*wrWide(sec))),rx:pitch*rad,ry:yaw*rad,rz:bank*rad}
  if(t<first+6){
    const old=eagleFraming(sec,ar,height),f=smooth(first,first+6,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}
