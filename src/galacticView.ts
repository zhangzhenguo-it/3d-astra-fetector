import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {archesAxes,archesFraming,archesViews} from './archesView.ts'
import {archesStops} from './arches.ts'
import {centreOffset,lightYear} from './astrometry.ts'
import {project} from './cassiopeiaView.ts'
import {stellarTransit} from './centauri.ts'
import {auPerLy,centreDeparture,centreStops,entryDirection,flarePeak,rgAU,surveyRadius} from './galactic.ts'
import {outboundRange} from './outbound.ts'
import {outboundFraming,outboundView} from './outboundView.ts'
import {orbitYear,s2Axis,s2Cross,s2Pole,stellarOrbits,starAt} from './galacticOrbits.ts'
import {clamp,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'

const depart=archesStops.toGalactic,inbound=centreStops.centreFlight
const forward=V(0,0,-1),up=V(0,1,0)
const attitude=(az:number,el:number,roll=0)=>new Quaternion().setFromEuler(new Euler(-el*rad,az*rad,-roll*rad,'YXZ'))
const along=(radius:number,az:number,el:number)=>V(0,0,radius).applyQuaternion(attitude(az,el))
export function centreAxes(ar:number){
  const previous=archesAxes(ar),edge=archesViews(depart,ar,previous)
  const drift=edge.eye.clone().sub(archesViews(depart-.001,ar,previous).eye).multiplyScalar(1e3)
  const basis=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(entryDirection,V(),up.clone().applyQuaternion(edge.camera)))
  drift.applyQuaternion(basis.clone().invert())
  const frame=previous.frame.clone().multiply(basis)
  const origin=centreOffset.clone().applyQuaternion(previous.frame).add(previous.target)
  return {previous,origin,frame,drift}
}
export type CentreAxes=ReturnType<typeof centreAxes>
export const scarlet=V(-.82,.476,14.47)
export const blueGroup=V(.49,.31,11.37)
export const windSources=[V(-.017,.007,.001),V(.016,.014,-.013),V(.003,-.008,.002)].map(p=>p.add(blueGroup))
const passage:Track=[
  // Eye and sightline in light-years. The last part glides along
  // the Northern Arm and crosses the Eastern Arm above the Bar.
  [0,0,0,surveyRadius+1/auPerLy,.18,1.3,36],
  [17,.32,.25,63.7,.42,.46,39],[36,-.35,.57,59.52,-.46,.81,37],
  [52,-1.18,.26,55,-1.81,.12,38],[68,-1.7,-.49,50.71,-.72,-.86,37],
  [84,-.52,-.84,46.3,2.1,-.62,34],[102,.77,-.35,41.61,3.07,.91,33],
  [119,1.37,.31,37.9,3.31,1.24,32.3],[134,1.87,1.16,34.83,3.52,1.61,30.5],
  [148,1.3,1.59,32.29,2.38,1.88,28],[162,.21,1.27,29.86,-.45,.64,20],
  [177,-.99,.65,27.5,-1.18,.31,6.4],[190,-1.38,.28,25.49,.09,.06,1],
  [212,-.88,-.13,20.56,.22,.3,7.6],[224,-.43,.18,17.38,-.7,.44,13.8],
  [232,-.41,.39,15.89,-.82,.48,14.47],
  [326,-.74,.55,13.42,.3,.37,9.53],[341,-.28,.54,12.63,.47,.37,11.16],
  [353,.257,.426,11.86,.485,.3,11.27],[362,.465,.306,11.421,.534,.331,11.253],
  [370,.602,.245,11.23,.678,.314,10.81],[382,.46,.55,11.12,.34,.81,6.75],
  [397,-.28,.91,11.87,-.08,1.07,.94],[418,-.61,1.18,11.56,-.22,1.18,.76],
  [439,2.68,1.02,10.44,-.45,1.17,.72],[456,6.28,1.11,7.59,.29,1.26,1.82],
  [471,7.07,1.84,4.13,.41,.35,1.51],[486,5.33,2.81,1.47,-.41,1.14,.36],
  [503,2.22,3.15,.84,-.83,2.17,.07],[520,.18,2.58,.83,-.96,1.79,-.09],
  [534,-.54,1.94,.41,-.98,1.2,-.28],[546,-.65,1.06,.17,-.91,.493,-.31],
  [557,-.84,.42,.27,-1.18,-.53,-.062],[568,-1.24,.018,.69,-1.44,-.71,.224],
  [581,-1.08,-.57,.734,-.99,-.94,-.048],[595,-.53,-.75,.474,-.311,-.64,-.395],
  [606,.096,-.61,.295,.103,-.5,-.456],[617,.32,-.38,.44,.162,-.23,-.25],
  [628,.199,-.174,.397,.053,-.029,-.068],[640,.041,-.041,.29,0,0,0],[650,0,0,.13,0,0,0]
]
// Turn from the large-scale flight to a star-local frame without
// subtracting two float positions at sub-AU separation on the GPU.
const giantPass:Track=[
  [214,5.6*auPerLy,5,-4,6,-2],[225,2.5*auPerLy,9,-5,9,-5],[234,.38*auPerLy,12,-6,12,-6],
  [243,1250,14,-7,14,-7],[252,49,17,-6,17,-6],[261,7.3,21,-3,21,-3],
  [271,3.21,29,1,29,1],[279,2.69,42,4,38,4],[288,3.38,69,6,45,5],
  [298,7.94,94,7,41,5],[307,68,121,8,31,4],[316,1840,154,6,12,1],
  [326,.96*auPerLy,174,4,-6,-1],[341,1.93*auPerLy,166,2,-25,-6]
].map(([t,r,...pose])=>[t,Math.log(r),...pose])
// The S2 major axis lies diagonally across the sensor. Preserve all
// relative inclinations in a single orthogonal change of viewing basis.
export const stellarFrame=attitude(21,-18,-17).multiply(new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(s2Axis,s2Cross,s2Pole)).invert())
export function groupAt(time:number){
  const year=orbitYear(time)
  return stellarOrbits.map(s=>{
    const sample=starAt(s,year)
    sample.position.applyQuaternion(stellarFrame)
    return sample
  })
}
// Radius (AU, then GM/c²), bearing, elevation and tracking fraction.
// Release the tracking gradually so the dark focus stays on screen.
const corePass:Track=[
  [628,.459*auPerLy,26,-21,0],[640,.3*auPerLy,9,-9,0],[650,.13*auPerLy,1,-3,0],
  [667,5170,-9,2,.1],[686,4130,-13,6,.37],[708,3680,-10,10,.59],
  [719,3100,-5,13,.62],[727,2050,1,14,.66],[734,1205,7,11,.69],[740,762,13,6,.59],
  [746,1120,19,1,.52],[754,2180,24,-5,.37],[762,3040,23,-8,.27],
  [772,3940,17,-10,.35],[779,3550,14,-9,.19],[785,1900,8,-9,0],
  [790,486,5,-7,0],[795,151,2,-5,0],[798,104,.5,-3.5,0],[802,93,-1,-2,0],
  [808,84,-4,-1,0],[815,74,-7,0,0],[825,45,-8,3,0],
  ...[[837,412,-6,6],[850,129,-3,8],[867,61,0,11],[884,39,5,15],
    [901,28.6,12,15],[921,21.3,21,7],[938,18.8,28,-3],[953,23.6,38,-9],
    [970,34.2,52,-12],[989,29.1,67,-4],[1006,22.6,79,13],[1025,25.8,92,31],
    [1045,31,108,47],[1064,25,121,61],[1089,22.7,146,64],[1104,24.5,169,54],
    [1122,31,191,31],[1140,41,209,16]].map(([t,r,az,el])=>[t,r*rgAU,az,el,0])
].map(([t,r,...pose])=>[t,Math.log(r),...pose])
// Once S2 is released the orbit is centred exactly on Sgr A*.
export function centreRangeAU(t:number){return outboundRange(t,Math.exp(track(t,corePass)[0]))}
const optics:Track=[
  [-60,1,.12,.055,-1],[-44,.86,.093,.038,-2],[-36,.87,.071,.048,-3],[-22,.92,.06,.037,-2],
  [-10,.863,.071,.024,0],[0,.79,.091,.04,1],[28,.94,.066,.062,3],[52,.89,.089,.06,1],
  [78,.693,.087,.033,-4],[106,.859,.061,.043,-1],[132,.971,.043,.057,2],[154,.815,.073,.025,3],
  [181,.98,.092,.024,-2],[197,1.18,.097,.04,-3],[217,1.05,.04,.079,-1],[239,1.23,.069,.042,0],
  [264,1.07,.094,.048,2],[279,1.016,.079,.03,3],[296,.837,.086,.037,1],[315,.73,.065,.059,-3],
  [341,1.027,.069,.055,-5],[359,.841,.073,.063,-2],[373,.671,.056,.061,1],[390,.597,.047,.024,4],
  [417,.638,.043,.018,1],[443,.59,.081,.012,-2],[465,.63,.059,.028,-5],[486,.801,.07,.066,-3],
  [509,1.034,.073,.063,2],[535,.968,.058,.051,5],[556,.813,.053,.029,2],[580,.947,.077,.056,-5],
  [602,.835,.08,.041,-3],[623,.72,.082,.055,2],[650,.901,.049,.047,5],[678,.99,.048,.035,3],
  [708,1.04,.041,.063,0],[728,1.07,.047,.059,-3],[741,.997,.056,.048,-2],[765,.96,.087,.066,3],
  [791,1.03,.086,.045,4],[816,1.18,.113,.024,1],[839,1.23,.09,.056,-3],[868,1.14,.078,.068,-4],
  [886,1.103,.047,.054,-2],[918,1.087,.054,.042,3],[940,1.108,.041,.032,6],[960,.98,.081,.033,5],
  [989,1.034,.082,.045,-2],[1016,1.082,.064,.061,-5],[1044,.998,.038,.026,-4],
  [1073,1.096,.031,.033,1],[1095,1.128,.042,.027,2],[1118,1.116,.07,.02,-2],[1140,1.06,.101,.016,-4]
]
export function centreWide(sec:number){
  return pulse(-42,-36,-22,-11,sec-centreStops.galactic)
}
export function flareStrength(t:number){
  // Fast onset and a train of progressively weaker, sheared knots.
  const dt=t-flarePeak
  return pulse(-5.3,0,0,19,dt)*Math.exp(-.084*Math.max(0,dt))
    +.39*pulse(5,7.6,8,16,dt)+.24*pulse(12.6,14.5,15,23,dt)+.115*pulse(17,19.8,20,34,dt)
}
// Shift the film back instead of tipping the camera on phones. Looking
// across the lens at a steep angle would stretch the shadow into an oval.
// Compose once for each viewport so toggling readings never moves a star.
function composition(t:number,ar:number,height:number){
  const width=Math.round(ar*height)
  const stacked=height>=445&&(width<=560||width<=690&&ar<=1)
  const late=smooth(1095,1138,t)
  const upright=smooth(1.28,.97,ar)
  const large=pulse(227,258,291,320,t)+pulse(619,656,1095,1126,t)
  const cloud=pulse(70,106,177,207,t)+pulse(320,353,601,619,t)
  const narrow=smooth(1240,550,width)
  const lift=stacked?clamp(124/height,.095,.186):.058*upright+.033*narrow
  const rise=lift*(large+.61*cloud)+late*.125*upright
  const room=stacked?clamp((height-317)/(.86*width),.51,1):
    mix(1-.25*smooth(1.91,1.17,ar)-.32*smooth(890,490,width),.985,upright)
  return {rise,room:mix(1,room,large),late:late*(1-upright)}
}
export function centreView(sec:number,ar:number,a=centreAxes(ar),height=860){
  const t=sec-centreStops.galactic
  const old=sec<inbound?archesViews(depart,ar,a.previous,height):null
  const hand=smooth(depart,inbound,sec),travel=sec>=inbound&&t<=0?stellarTransit(sec):null
  const [x,y,z,fx,fy,fz]=track(t,passage)
  const eye=V(x,y,z),aim=V(fx,fy,fz)
  if(old){
    const dt=sec-depart
    const [advance]=track(dt,[[0,0],[5,-4.4],[10,-.4],[16,centreDeparture.advance]],
      {start:[-a.drift.z],end:[centreDeparture.speed]})
    eye.set(0,0,entryDirection.length()-advance)
    eye.addScaledVector(V(a.drift.x,a.drift.y,0),dt*Math.exp(-dt*.41)*smooth(11,4,dt))
  }else if(travel)eye.set(0,0,surveyRadius+travel.toKm/lightYear)
  const camera=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye,aim,up))
  let giantEye=eye.clone().sub(scarlet).multiplyScalar(auPerLy)
  if(t>214&&t<341){
    const w=pulse(214,230,326,341,t),[logR,az,el,yaw,pitch]=track(t,giantPass)
    const rel=along(Math.exp(logR),az,el)
    eye.lerp(rel.clone().divideScalar(auPerLy).add(scarlet),w)
    giantEye.lerp(rel,w)
    camera.slerp(attitude(yaw,pitch),w)
  }
  const group=groupAt(t)
  if(t>628){
    const w=smooth(628,643,t),[logR,az,el,follow]=track(t,corePass)
    const trackStar=group[0].position
    const focus=along(Math.exp(logR),az,el).addScaledVector(trackStar,follow)
    eye.lerp(focus.divideScalar(auPerLy),w)
    camera.slerp(attitude(az,el),w)
  }
  const [glass,dx,dy,roll]=track(t,optics)
  const tall=smooth(1.29,.55,ar),low=smooth(800,375,height)
  const scope=pulse(242,262,291,312,t)+pulse(362,392,472,508,t)+smooth(639,674,t)
  const fit=Math.min(1,ar/(.72+.44*scope))
  const layout=composition(t,ar,height),{room,late}=layout
  let rise=layout.rise
  let zoom=glass*mix(1,fit,.71+.29*scope)*(1-.092*low)*room
  const across=pulse(232,262,288,306,t)+pulse(676,710,1090,1126,t)
  const sx=dx*(1-.67*tall)*(1-.81*across)+late*.091
  const sy=dy+(.096*low+.072*tall)*(1-.55*scope)*smooth(1121,1090,t)+late*.064
  camera.multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(screen(sx/zoom,sy/zoom,1,ar).normalize(),forward))
  if(t>1105){
    const out=outboundView(t,ar,height),w=smooth(1105,1114,t)
    const r=mix(eye.length(),out.eye.length(),w)
    eye.lerp(out.eye,w).setLength(r)
    camera.slerp(out.camera,w)
    zoom=mix(zoom,out.zoom,w)
    rise=mix(rise,out.rise,w)
  }
  const q=a.frame.clone().multiply(camera)
  if(old){
    q.slerpQuaternions(old.q,q.clone(),hand)
    camera.copy(a.frame).invert().multiply(q)
    zoom=mix(old.zoom,zoom,hand)
  }
  const sky=eye.clone().applyQuaternion(a.frame).add(a.origin)
  const inner=eye.clone().multiplyScalar(auPerLy)
  const inv=camera.clone().invert()
  const image=(p:Vector3)=>{
    const point=project(p.clone().applyQuaternion(inv),ar,zoom)
    point.y+=rise
    return point
  }
  const hot=blueGroup.clone().sub(eye)
  const flare=flareStrength(t)
  return {t,hand,old,eye,camera,zoom,rise,sky,q,giantEye,inner,group,flare,hot,
    core:image(eye.clone().negate()),giant:image(giantEye.clone().negate()),blue:image(hot),
    giantLight:pulse(221,250,309,335,t),young:pulse(311,342,377,396,t),
    hole:inner.length()/rgAU,close:smooth(803,850,t),images:smooth(647,682,t),
    skyLight:mix(old?.skyLight??1,.99,hand)*smooth(867,762,t)}
}
export type CentreView=ReturnType<typeof centreView>

// The craft always remains in the same physical rig, even as the
// astronomical lens changes from light-years to gravitational radii.
const chase:Track=[
  [-60,-.197,.091,59,-5,11480,-3],[-52,-.16,.094,64,3,11494,3],[-45,-.184,.098,73,7,11509,6],
  [-40,-.128,.077,264,8,11524,5],[-36,-.038,.134,1440,6,11535,1],[-30,-.02,.137,1902,1,11549,-4],
  [-22,.026,.144,1488,-3,11565,-7],[-17,-.086,.046,460,-4,11574,-4],[-10,-.184,.118,97,-2,11589,0],
  [0,-.236,.14,81,2,11602,4],[19,-.241,.176,101,6,11619,6],[38,-.22,.132,69,6,11642,5],
  [60,-.158,.108,57,-3,11662,-1],[77,-.074,.09,79,-7,11681,-6],[94,-.083,.035,137,-4,11702,-9],
  [113,-.212,.095,83,3,11723,-4],[132,-.268,.14,93,7,11743,4],[151,-.237,.176,91,4,11766,7],
  [166,-.118,.115,64,-2,11784,3],[190,-.238,.117,82,-4,11809,-3],[209,-.26,.172,143,1,11831,-6],
  [225,-.212,.141,66,6,11850,-4],[244,-.234,.103,83,3,11871,2],[260,-.286,.167,128,-2,11888,6],
  [279,-.307,.29,159,-5,11909,3],[293,.051,.285,145,0,11925,-2],[308,.257,.158,105,4,11947,-6],
  [329,.211,.212,81,7,11968,-4],[344,-.073,.229,97,2,11983,2],[362,-.236,.105,74,-4,12004,6],
  [380,-.199,.112,94,-6,12026,6],[398,-.233,.136,142,-1,12043,2],[420,-.291,.185,128,4,12068,-4],
  [442,-.23,.172,87,6,12092,-5],[466,-.173,.085,65,1,12117,-3],[484,-.148,.121,97,-5,12138,2],
  [507,-.244,.146,91,-5,12163,7],[526,-.201,.094,65,2,12188,5],[546,-.148,.119,79,7,12212,1],
  [568,-.208,.175,114,4,12237,-5],[583,-.265,.123,84,-2,12256,-5],[601,-.213,.111,62,-6,12276,0],
  [621,-.172,.068,77,-3,12301,6],[639,-.222,.106,112,4,12323,5],[654,-.26,.143,81,6,12341,-1],
  [676,-.262,.186,92,1,12361,-5],[698,-.295,.246,137,-4,12385,-3],[722,-.302,.281,167,-5,12410,2],
  [741,-.294,.213,119,2,12429,6],[761,-.302,.287,173,5,12453,4],[784,-.257,.194,106,1,12478,-3],
  [804,-.189,.134,66,-6,12501,-6],[826,-.148,.146,58,-4,12526,-3],[842,-.216,.157,79,1,12546,2],
  [860,-.26,.173,112,6,12564,6],[884,-.305,.19,139,5,12587,3],[907,-.29,.248,107,-1,12614,-2],
  [932,-.316,.256,161,-6,12641,-5],[950,-.276,.238,137,-5,12659,-2],[972,-.252,.16,92,2,12681,5],
  [995,-.292,.239,117,6,12706,4],[1018,-.321,.284,165,2,12732,0],[1038,-.309,.215,145,-3,12751,-4],
  [1058,-.255,.161,101,-6,12772,-4],[1080,-.285,.18,136,0,12793,3],[1099,-.312,.16,112,3,12812,6],
  [1117,-.26,.061,73,5,12832,2],[1133,-.203,.126,46,0,12846,-4],[1140,-.188,.153,43,-2,12849,-5]
]
export function centreFraming(sec:number,ar:number,height=860){
  const t=sec-centreStops.galactic,[x,y,z,rx,ry,rz]=track(t,chase)
  const tall=smooth(1.16,.53,ar),low=smooth(831,382,height)
  const open=1-smooth(1094,1119,t),wide=centreWide(sec)
  const hero=pulse(243,263,301,329,t)+smooth(655,691,t)*open
  // Keep the arrays above the stellar limb and the fast star. In portrait
  // the final pullback passes to the left of the entire emission ring.
  const secondPass=pulse(782,795,807,821,t)
  const lift=(.052-(.018+.01*low)*tall)*pulse(275,282,288,296,t)+.035*tall*pulse(732,747,758,779,t)
    -(.066+.047*low*(1-tall))*secondPass
  const flank=smooth(1.44,.6,ar)*(.097*pulse(247,269,282,291,t)+.121*smooth(804,819,t)+.025*smooth(1086,1111,t))
  const rig={x:x*(1-.16*tall)-flank+.038*secondPass,y:y+lift+open*(low*.128+tall*.098)*(1-1.83*y)+tall*.039*hero,
    z:z*(1+tall*(.94+.62*hero-.84*wide)),rx:rx*rad,ry:ry*rad,rz:rz*rad}
  if(sec<depart+7){
    const last=archesFraming(depart,ar,height),w=smooth(depart,depart+7,sec)
    for(const key of Object.keys(rig) as (keyof typeof rig)[])rig[key]=mix(last[key],rig[key],w)
  }
  if(t>1105){
    const out=outboundFraming(t,ar,height),w=smooth(1105,1114,t)
    for(const key of Object.keys(rig) as (keyof typeof rig)[])rig[key]=mix(rig[key],out[key],w)
  }
  return rig
}
