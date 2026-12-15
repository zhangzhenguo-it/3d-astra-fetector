import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {AU,archesFrontLY,archesNorth,archesPosition,archesWest,lightYear} from './astrometry.ts'
import {archesExit,archesDeparture,archesKeys,archesStops,f2At,f2Inclination,radiusA,radiusB} from './arches.ts'
import {f2Centre} from './archesCatalogue.ts'
import {project} from './cassiopeiaView.ts'
import {stellarTransit} from './centauri.ts'
import {halfH,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {stellarKeyTime} from './stellarClock.ts'
import {wrStops} from './wr104.ts'
import {wrAxes,wrFraming,wrViews} from './wr104View.ts'

const au=lightYear/AU
const first=wrStops.toArches
const clock=(sec:number)=>stellarKeyTime(sec)-archesKeys.arches
const begin=clock(first),inbound=clock(archesStops.archesFlight)
const pole=V(0,1,0),forward=V(0,0,-1)
export const binaryFrame=new Quaternion().setFromAxisAngle(V(1),f2Inclination)
const toBinary=binaryFrame.clone().invert()
export function archesAxes(ar:number){
  const previous=wrAxes(ar),{toSky}=previous.previous
  const target=archesPosition.clone().applyQuaternion(toSky)
  const frame=toSky.clone().multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(
    archesWest,archesNorth,archesPosition.clone().normalize().negate())))
  const heading=target.clone().sub(previous.target).normalize()
  const local=heading.clone().negate().applyQuaternion(frame.clone().invert())
  const last=wrViews(first,ar,previous),start=last.sky.clone().sub(previous.target)
  const velocity=last.sky.clone().sub(wrViews(first-.001,ar,previous).sky).multiplyScalar(1000)
  const unit=start.clone().normalize(),speed=velocity.dot(unit)
  const drift=velocity.clone().addScaledVector(unit,-speed).divideScalar(start.length())
  const radii:Track=[[0,start.length()],[3,.91],[6,1.62],[9,3.35],[12,9.12],[15,27],[18,archesDeparture.advance]]
  return {previous,target,heading,frame,local,unit,drift,speed,radii}
}
export type ArchesAxes=ReturnType<typeof archesAxes>

function leave(dt:number,a:ArchesAxes){
  const [r]=track(dt,a.radii,{start:[a.speed],end:[archesDeparture.speed]})
  const dir=a.unit.clone().addScaledVector(a.drift,dt*smooth(5,0,dt)).normalize()
  const turn=new Quaternion().setFromUnitVectors(dir,a.heading)
  dir.applyQuaternion(new Quaternion().slerp(turn,smooth(2,18,dt)))
  return a.previous.target.clone().addScaledVector(dir,r)
}

// Inward path in light-years. Use two independent curves for the camera
// and its gaze. The foreground crosses the line of sight on alternate
// sides as the camera threads the asymmetric central group.
const approach:Track=[
  [0,0,0,10],[12,.04,.037,9.69],[26,.21,.14,8.41],[46,.51,.32,6.27],
  [63,.37,.24,4.26],[80,-.08,.32,2.67],[94,-.51,.49,1.72],
  [107,-.39,.69,1.12],[118,-.21,.78,.73],[131,-.063,.696,.408],
  [143,.096,.578,.234],[157,.28,.417,.165],[174,.59,.372,.117]
]
const gaze:Track=[
  [-110,0,0,0],[-30,0,.18,0],[0,0,.47,0],[26,.06,.51,.05],
  [46,-.18,.55,-.18],[73,-.12,.55,-.05],[94,.08,.54,.04],
  [109,.02,.58,-.31],[122,.09,.66,-.152],[134,.51,.50,-.208],
  [150,f2Centre.x,f2Centre.y,f2Centre.z]
]
// The close orbit is evaluated in AU about F2, never as the difference
// of two GPU positions 25,000 light-years from the origin. Azimuth and
// elevation define the bearing from the current subject to the camera.
const path:Track=[
  [131,1.56*au,-68,18],[144,1.277*au,-62,16],[156,1.086*au,-59,12],
  [162,.915*au,-57,10],[171,.34*au,-54,6],[182,2380,-47,-5],
  [194,185,-36,-20],[205,18,-24,-34],[215,4.43,-12,-42],[224,2.11,-2,-46],
  [232,1.52,4,-48],[239,.92,9,-50],[248,.598,16,-51],[255,.55,23,-52],
  [263,.611,30,-51],[272,1.09,30,-49],[282,1.94,19,-48],
  [291,1.45,4,-50],[300,.873,-7,-53],[309,.674,-17,-56],[316,.688,-25,-53],
  [324,.98,-26,-39],[333,1.56,-14,-17],[344,1.72,0,0],[416,1.72,0,0],
  [424,1.56,3,-12],[434,.898,4,-37],[443,.487,1,-57],[450,.356,-4,-66],
  [457,.399,-11,-69],[464,.845,-13,-64],[470,1.91,-9,-56],
  [480,6.96,3,-49],[491,52,32,-37],[503,787,65,-25],
  [517,9740,95,-17],[532,.67*au,122,-11],[545,1.82*au,128,-6],
  [556,2.91*au,133,-3],[574,5.07*au,147,4],[590,8.82*au,161,8],
  [608,14.6*au,178,13],[625,22.4*au,198,14],[644,26.1*au,214,12],
  [656,22.3*au,222,9],[668,19.8*au,229,5],[680,24.7*au,235,3],
  [692,37*au,241,1],[706,archesExit.r*au,archesExit.az,archesExit.el],[718,201*au,249,1],[730,735*au,251,2]
].map(([t,r,a,b])=>[t,Math.log(r),a,b])
// Optical magnification, off-axis framing and roll. Let the pair itself
// move across the screen for one orbit with no tracking or lens changes.
const lens:Track=[
  [begin,1,.15,.05,5],[inbound,1,.136,.044,3],[-305,1,.131,.048,1.4],
  [-278,1.01,.121,.047,.4],[-155,1.012,.115,.044,0],[-97,1.037,.11,.04,-1],
  [-64,1.12,.102,.041,-2],[-39,.938,.09,.045,-1],[-23,.605,.076,.047,0],
  [-10,.482,.068,.046,0],[0,.558,.064,.046,0],[19,.91,.058,.04,1],[34,1.094,.06,.052,2],
  [46,1.017,.079,.056,2],[64,.929,.098,.059,0],[80,.789,.091,.053,-2],
  [100,.638,.059,.04,-3],[116,.571,.059,.041,-1],[132,.551,.042,.048,2.2],
  [149,.733,.104,.072,1.34],[162,.945,.108,.071,.5],[181,1.19,.093,.058,0],
  [205,1.14,.073,.05,-1],[224,1.085,.068,.061,0],[235,1,.063,.063,.7],
  [253,.967,.06,.04,1],[269,1.024,.056,.056,0],[282,1.12,.051,.058,-.5],
  [300,1.031,.067,.054,-1],[311,.973,.063,.046,-1],[324,1.014,.06,.053,0],
  [344,1.049,.046,.046,0],[416,1.049,.046,.046,0],[437,1.019,.042,.049,-1],
  [453,.919,.039,.045,-1.8],[470,1.033,.047,.057,0],[497,.904,.065,.064,1],
  [519,.765,.073,.046,1],[532,.686,.09,.049,-.1],[549,.63,.082,.035,-2],
  [572,.849,.074,.045,-.8],[590,.824,.062,.054,0],[607,.635,.035,.04,1],
  [626,.76,-.136,.028,2],[644,1.22,-.07,.051,1.7],[659,1.586,.037,.041,.6],
  [677,1.662,.068,.047,0],[693,1.431,.094,.066,-.7],[706,1.006,.118,.059,-1],
  [730,.93,.046,.022,0]
]
export function archesWide(sec:number){
  const t=clock(sec)
  return pulse(-329,-278,-155,-80,t)+smooth(707,728,t)
}

export function archesViews(sec:number,ar:number,a=archesAxes(ar),height=860){
  const t=clock(sec),hand=smooth(begin,inbound,t)
  const previous=t<inbound?wrViews(sec,ar,a.previous,height):null
  const travel=t<=0&&!previous?stellarTransit(sec):null
  const stars=f2At(t)
  const eye=V(),aim=V(...track(t,gaze)),camera=new Quaternion()
  const sky=previous?leave(t-begin,a):a.target.clone()
  if(previous)eye.copy(sky).sub(a.target).applyQuaternion(a.frame.clone().invert())
  else if(travel)eye.copy(a.local).multiplyScalar(archesFrontLY+travel.toKm/lightYear)
  else{
    const [x,y,z]=track(t,approach)
    eye.set(x,y,z).lerp(a.local.clone().multiplyScalar(archesFrontLY+1/au),smooth(12,0,t))
  }
  const look=new Matrix4().lookAt(eye,aim,pole)
  camera.setFromRotationMatrix(look)
  let observer=eye.clone().sub(f2Centre).multiplyScalar(au).applyQuaternion(toBinary)
  if(t>131){
    const [logR,az,el]=track(t,path)
    const orientation=new Quaternion().setFromEuler(new Euler(-el*rad,az*rad,0,'YXZ'))
    const focus=stars.b.clone().multiplyScalar(pulse(224,236,268,281,t))
      .addScaledVector(stars.a,pulse(282,295,320,338,t))
      .addScaledVector(stars.shock,pulse(416,433,462,478,t))
    const offset=V(0,0,Math.exp(logR)).applyQuaternion(orientation).applyQuaternion(toBinary).add(focus)
    const centre=f2Centre.clone().lerp(V(0,archesExit.north,0),smooth(517,560,t))
    const local=offset.clone().applyQuaternion(binaryFrame).divideScalar(au).add(centre)
    const weight=smooth(131,156,t)
    eye.lerp(local,weight)
    aim.lerp(focus.applyQuaternion(binaryFrame).divideScalar(au).add(centre),weight)
    camera.slerp(orientation,weight)
    observer=weight<1||t>517?eye.clone().sub(f2Centre).multiplyScalar(au).applyQuaternion(toBinary):offset
  }
  if(!previous)sky.add(eye.clone().applyQuaternion(a.frame))
  const [glass,x,y,roll]=track(t,lens)
  const tall=smooth(1.23,.55,ar),low=smooth(802,375,height)
  const pair=pulse(209,219,230,240,t)+pulse(267,279,284,296,t)+pulse(321,338,424,438,t)
  const face=pulse(235,246,262,272,t)+pulse(294,303,319,329,t)
  const scope=pulse(-34,-7,44,96,t)+pulse(577,605,693,714,t)
  const ratio=ar/(.67+.36*pair+.52*face+.31*scope)
  const fit=ratio<.9?ratio:1-2.5*Math.max(0,1.1-ratio)**2
  let zoom=glass*mix(1,fit,1-.31*(1-pair)*(1-face)*(1-scope))*(1-.10*low)
  const rise=(.128*low+.085*tall)*(1-.67*face-.6*pair)
  const sx=x*(1-.59*tall),sy=y+mix(rise,mix(.119*low,-.044,tall),smooth(-9,-36,t))
  camera.multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(screen(sx/zoom,sy/zoom,1,ar).normalize(),forward))
  const q=a.frame.clone().multiply(camera)
  const near=pulse(202,221,478,501,t)
  const starA=observer.distanceTo(stars.a)/radiusA,starB=observer.distanceTo(stars.b)/radiusB
  const close=smooth(16,2.85,Math.min(starA,starB))
  let skyLight=1.54-1.18*smooth(-112,-26,t)+1.11*smooth(686,730,t)-near*.26
  if(previous){
    q.slerpQuaternions(previous.q,q.clone(),hand)
    camera.copy(a.frame).invert().multiply(q)
    zoom=mix(previous.zoom,zoom,hand)
    skyLight=mix(previous.skyLight,skyLight,hand)
  }
  const inverse=camera.clone().invert(),pairCamera=toBinary.clone().multiply(camera)
  const onSky=(p:Vector3)=>project(p.clone().sub(eye).applyQuaternion(inverse),ar,zoom)
  const pairInverse=pairCamera.clone().invert()
  const image=(p:Vector3)=>project(p.clone().sub(observer).applyQuaternion(pairInverse),ar,zoom)
  const core=onSky(V(0,.57,0))
  return {t,hand,previous,stars,eye,aim,q,sky,camera,zoom,skyLight,core,observer,pairCamera,near,close,
    primary:image(stars.a),secondary:image(stars.b),shock:image(stars.shock),pair:onSky(f2Centre),
    dA:starA,dB:starB,ambient:smooth(-161,-37,t)*smooth(730,701,t),
    xray:pulse(416,435,570,590,t),gas:pulse(491,526,571,590,t)}
}
export type ArchesView=ReturnType<typeof archesViews>

// Position in screen heights, distance from the spacecraft in metres,
// and the three body angles. The wings clear both eclipse chords.
const chase:Track=[
  [begin,-.182,.068,59,-5,10544,-5],[-345,-.15,.079,64,-2,10557,0],
  [inbound,-.195,.112,49,2,10574,5],[-324,-.179,.086,73,6,10593,7],
  [-303,-.097,.046,358,7,10614,4],[-278,-.019,.014,1460,5,10631,1],
  [-217,.006,.001,1900,2,10651,-4],[-155,.026,-.003,1470,-4,10672,-2],
  [-110,-.043,.031,680,-3,10689,3],[-72,-.156,.075,194,3,10702,6],
  [-32,-.222,.107,87,6,10731,3],[-10,-.252,.143,79,2,10752,-3],
  [0,-.247,.15,84,-2,10761,-5],[21,-.254,.176,114,-5,10779,-5],
  [38,-.277,.192,135,-7,10797,-2],[52,-.263,.152,106,-4,10811,4],
  [71,-.237,.116,75,1,10832,7],[89,-.209,.105,65,4,10853,5],
  [107,-.218,.142,79,7,10876,0],[124,-.177,.165,104,5,10897,-5],
  [141,-.213,.135,71,0,10917,-7],[162,-.245,.122,82,-4,10939,-3],
  [187,-.228,.108,69,-6,10962,3],[208,-.255,.161,90,-3,10982,6],
  [225,-.275,.218,128,1,10996,4],[243,-.297,.248,152,4,11013,-2],
  [262,-.306,.229,163,7,11031,-6],[282,-.251,.226,123,6,11052,-3],
  [301,-.297,.255,156,3,11067,1],[318,-.317,.226,165,0,11086,4],
  [340,-.276,.267,146,-4,11108,5],[379,-.255,.298,117,-6,11141,1],
  [414,-.282,.263,134,-2,11177,-4],[431,-.256,.191,112,3,11197,-6],
  [451,-.284,.161,143,5,11218,-3],[471,-.255,.127,85,6,11235,3],
  [494,-.229,.113,72,3,11259,6],[515,-.239,.122,86,-1,11281,2],
  [537,-.264,.148,111,-5,11304,-4],[560,-.28,.172,122,-6,11322,-5],
  [579,-.236,.176,99,-4,11344,-2],[600,-.083,.274,142,1,11365,3],
  [620,.216,.177,108,4,11388,7],[644,.264,.151,95,6,11415,4],
  [660,.114,.281,148,3,11432,-1],[678,-.157,.243,142,-2,11450,-6],
  [694,-.241,.136,79,-6,11468,-5],[706,-.197,.091,59,-5,11480,-3],
  [720,-.109,.035,126,2,11495,1],[730,.002,.003,1880,5,11509,4]
]
export function archesFraming(sec:number,ar:number,height=860){
  const t=clock(sec),[x,y,z,pitch,yaw,bank]=track(t,chase)
  const tall=smooth(1.18,.55,ar),low=smooth(818,378,height),wide=archesWide(sec)
  const faces=pulse(224,239,269,281,t)+pulse(283,296,324,337,t)
  const pair=pulse(205,224,470,484,t)
  const rise=(.139*low+.092*tall)*(1-2.47*y)
  // On squarer screens the outgoing primary sweeps close to the
  // port array before we settle beside B. Also clear the eclipse chord.
  const narrow=pulse(.49,.92,1.15,1.52,ar)
  const split=narrow*pulse(204,224,232,245,t)
  const eclipse=narrow*pulse(319,340,416,435,t)
  const rig={x:x*(1-.09*tall)-.066*split-.038*eclipse,
    y:y+.043*split+.038*eclipse+mix(rise,mix(.131*low,-.056,tall),smooth(-9,-34,t))+
      tall*(.062*faces+.021*pair),
    z:z*(1+tall*(.96+.67*pair-.83*wide)),rx:pitch*rad,ry:yaw*rad,rz:bank*rad}
  if(t<begin+7){
    const old=wrFraming(sec,ar,height),f=smooth(begin,begin+7,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}
