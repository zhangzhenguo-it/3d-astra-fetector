import {stellarKeyTime} from './stellarClock.ts'
// Positions in the same inertial frame as the Sirius approach. The camera
// swings away from the unresolved pair, coasts, then orbits the giant.
import {Quaternion,type Vector3} from 'three'
import {exitPosition,giantDiameter,giantPace,giantRadius,giantKeys as s} from './arcturus.ts'
import {bendCourse,orionTurn,redKeys} from './betelgeuse.ts'
import {betelgeuseLegLY,betelgeusePosition,lightYear,skyPositions} from './astrometry.ts'
import {discAtRange,stellarTransit} from './centauri.ts'
import type {View} from './centauriView.ts'
import {halfH,horizonY,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {siriusKeys,siriusStops} from './sirius.ts'
import {projected,siriusAxes,siriusFraming,siriusViews} from './siriusView.ts'

const turn=siriusKeys.arcturusFlight
const forward=V(0,0,-1),up=V(0,1,0)
export function giantAxes(ar:number){
  const previous=siriusAxes(ar)
  const target=skyPositions.arcturus.clone().applyQuaternion(previous.toSky)
  const origin=exitPosition.clone().applyQuaternion(previous.toSky)
  const path=target.clone().sub(origin).normalize()
  const dustStart=origin.distanceTo(previous.start)*9.3
  const start=siriusViews(siriusStops.arcturusFlight,ar,previous).q
  const heading=start.clone().multiply(new Quaternion().setFromAxisAngle(up,-Math.PI))
  heading.premultiply(new Quaternion().setFromUnitVectors(forward.clone().applyQuaternion(heading),path))
  // A sloping orbital plane presents both a polar and an equatorial view.
  const axis=V(.343,.886,-.31).normalize().applyQuaternion(heading)
  const outbound=betelgeusePosition.clone().applyQuaternion(previous.toSky).sub(target).normalize()
  return {previous,target,path,heading,axis,dustStart,toSky:previous.toSky,outbound}
}
type Axes=ReturnType<typeof giantAxes>

// Follow the existing outward dolly before the long still hold. During
// acquisition bank past the dish and turn the solar wings edge-on to the star.
const chase:Track=[
  [1778,.021,.087,345,1,-1770,5],[1785,-.036,.065,886,7,-1705,15],
  [1793,-.069,.041,1137,8,-1641,7],[1806,-.047,.031,1190,4,-1622,1],
  [1815,-.074,.025,966,1,-1615,-6],[1821,-.137,.036,439,-9,-1628,-17],
  [1827,-.183,.074,92,-17,-1669,-24],[1832,-.207,.076,31,-8,-1721,-8],
  [1836,-.204,.027,21,8,-1760,18],[1841,-.174,.012,31,14,-1791,27],
  [1846,-.178,.069,49,5,-1770,7],[1850,-.207,.103,51,-6,-1748,-18],
  [1856,-.23,.156,87,-16,-1716,-30],[1863,-.17,.213,174,-5,-1681,-13],
  [1869,-.076,.239,233,11,-1649,12],[1875,.038,.199,179,18,-1619,22],
  [1882,.143,.131,101,7,-1582,11],[1888,.173,.086,59,-9,-1541,-18],
  [1894,.204,.149,74,-16,-1507,-29],[1900,.145,.233,133,-6,-1479,-12],
  [1906,.036,.263,201,7,-1450,19],[1912,-.092,.18,123,17,-1423,29],
  [1919,-.216,.089,57,8,-1374,7],[1926,-.22,.054,32,-7,-1331,-18],
  [1931,-.178,.095,22,-15,-1292,-24],[1936,-.117,.134,41,-8,-1256,-8],
  [1942,.005,.111,156,7,-1216,12],[1950,.072,.06,699,12,-1181,18]
]
const tall=(ar:number)=>smooth(1.08,.72,ar)
const short=(height:number)=>smooth(866,395,height)
export const giantPullback=(cue:number)=>smooth(1937,1949,cue)
export const giantWide=(sec:number)=>pulse(turn,1787,1816,1828,stellarKeyTime(sec))
export function giantFraming(sec:number,ar:number,height=860){
  const t=stellarKeyTime(sec)
  const [x,y,z,rx,ry,rz]=track(t,chase)
  const narrow=smooth(1.38,.46,ar),small=tall(ar),low=short(height)
  const coast=pulse(turn,1791,1843,1850,t)
  const acquire=pulse(1820,1832,1844,1855,t)
  const survey=pulse(1843,1850,1908,1916,t)
  const departure=pulse(1920,1927,1937,1945,t)
  const lift=survey*mix(.191*low,.027+.065*smooth(977,555,height),small)
  const rig={
    x:x*(1-.22*narrow)+narrow*(.029*coast-.106*acquire),
    y:mix(y,.172+lift*.37,survey*mix(low,1,small)*.67)+lift*.64+
      coast*(.143*low*(1-small)-.059*small)+departure*(low*.125-.031*small),
    z:z*(1+narrow*(.66-.53*giantWide(sec)+.96*acquire+.43*departure)),
    rx:rx*rad,ry:ry*rad,rz:rz*rad
  }
  if(t<1785){
    const old=siriusFraming(sec,ar,height),f=smooth(turn,1785,t)
    for(const k of Object.keys(rig) as (keyof typeof rig)[])rig[k]=mix(old[k],rig[k],f)
  }
  return rig
}

// One angular diameter track for the complete flyby. At the grazing
// pass the optical centre lies far below the frame. Compose by the true
// tangent instead of moving a flat disc down by half its apparent size.
const pass:Track=[
  [1850,giantDiameter],[1855,.492],[1860,.895],[1866,1.55],[1872,2.41],
  [1879,3.83],[1886,5.42],[1891,5.08],[1897,3.43],[1903,2.14],
  [1909,1.32],[1915,.869],[1921,.567],[1926,.37]
]
const away:Track=[
  [1926,.37],[1931,.146],[1936,.024],[1941,.00116],[1946,.000038],[1950,.000002]
].map(([t,d])=>[t,Math.log(d)])
function angularSize(t:number){
  if(t>s.toBetelgeuse)return Math.exp(track(t,away,{start:[giantPace.leave/.37]})[0])
  return track(t,pass,{start:[giantPace.enter],end:[giantPace.leave]})[0]
}
// Offset of centre, height of exposed limb, roll, orbit and sky exposure.
const look:Track=[
  [1778,.182,.051,.32,-15,0,1.5],[1794,.126,.071,.32,-6,0,1.56],
  [1804,.124,.068,.32,-5.76,0,1.61],[1816,.12,.061,.32,-6,0,1.48],
  [1826,.158,.063,.32,-11,0,1.28],[1835,.186,.047,.32,-16,0,1.03],
  [1843,.163,.082,.32,-9,0,.875],[1850,.156,.065,.31,2,0,.615],
  [1857,.167,.028,.35,11,6,.433],[1864,.142,-.012,.39,18,22,.204],
  [1871,.061,-.082,.306,23,42,.119],[1877,-.019,-.147,.174,17,66,.081],
  [1883,-.041,-.153,.036,4,94,.053],[1888,-.031,-.158,-.036,-9,115,.043],
  [1894,.033,-.14,.025,-18,137,.106],[1900,.107,-.112,.112,-19,155,.164],
  [1906,.148,-.084,.26,-12,169,.212],[1912,.169,-.064,.331,-1,179,.303],
  [1919,.165,.013,.348,9,190,.463],[1926,.156,.072,.332,14,198,.677],
  [1933,.171,.099,.32,11,206,.968],[1941,.219,.106,.32,2,212,1.287],
  [1950,.233,.083,.32,-3,214,1.54]
]
// Choose the sense of the pan explicitly. On either side of 180° the
// shortest quaternion arc can change sign during a resize or a seek.
function slew(a:Quaternion,b:Quaternion,f:number){
  const delta=a.clone().invert().multiply(b)
  const sign=delta.y>0?-1:1
  const axis=V(delta.x,delta.y,delta.z).normalize()
  return a.multiply(delta.setFromAxisAngle(axis,2*sign*f*Math.acos(sign*delta.w)))
}
function project(p:Vector3,ar:number,zoom:number){
  const factor=-zoom/(p.z*2*halfH)
  return {x:p.x*factor/ar,y:p.y*factor}
}
export type GiantView=View<'arcturus'>&{km:number}
export function giantViews(sec:number,ar:number,axes=giantAxes(ar),height=860){
  const t=stellarKeyTime(sec)
  const [u,v,top,roll,orbit,light]=track(t,look)
  const {previous,target,path,heading,axis}=axes
  const transit=t<s.arcturus?stellarTransit(sec)!:null
  const km=transit?transit.toKm:giantRadius*Math.hypot(1,1/(halfH*angularSize(t)))
  const d=discAtRange('arcturus',km)
  const hand=smooth(turn,1794,t)
  const passage=smooth(.73,1.94,d)
  const portrait=tall(ar),low=short(height)
  const scale=Math.min(1,ar/1.14)
  const zoom=mix(scale,1,smooth(.294,1.52,d))
  const x=u*(1-.29*portrait)
  const inset=pulse(1778,1793,1842,1849,t)
  const lift=pulse(1843,1850,1860,1867,t)*mix(.163*low,.084+.09*low,portrait)
  const y=mix(v+lift+inset*(.132*low*(1-portrait)-.066*portrait),horizonY(d,top),passage)
  const ray=screen(x/zoom,y/zoom,1,ar).normalize()
  const q=new Quaternion().setFromAxisAngle(axis,orbit*rad).multiply(heading)
    .multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(ray,forward))
  const offset=path.clone().applyAxisAngle(axis,orbit*rad).multiplyScalar(km/lightYear)
  let skyLight=light
  if(hand<1){
    const old=siriusViews(sec,ar,previous,null,height)
    q.copy(slew(old.q,q,hand))
    skyLight=mix(old.light,light,hand)
    // Keep the transverse velocity of the outgoing arc while steering.
    // Reproject onto the measured range so the chart stays in sync.
    if(t<1785)offset.lerp(target.clone().sub(old.sky),smooth(1785,turn,t)).setLength(km/lightYear)
  }
  if(t>redKeys.betelgeuseFlight-8){
    const turn=bendCourse(offset.clone().negate(),axes.outbound,betelgeuseLegLY,orionTurn,t-redKeys.betelgeuseFlight)
    q.premultiply(turn)
    offset.applyQuaternion(turn)
  }
  const inverse=q.clone().invert()
  const sky=target.clone().sub(offset)
  const sight=offset.normalize().applyQuaternion(inverse)
  const blue=previous.end.clone().sub(sky).multiplyScalar(lightYear).applyQuaternion(inverse)
  const sirius=projected('siriusA',blue,ar,zoom)
  const p=project(sight,ar,zoom)
  const logD=Math.log2(d*zoom)
  const flux=.62+.393*smooth(-23,-14,logD)+.296*smooth(-14,-7,logD)
  const star:GiantView|null=sight.z<0&&Math.abs(p.x)<.83+d/ar&&Math.abs(p.y)<.88+d?
    {id:'arcturus',...p,d:d*zoom,km,depth:6530+9380*smooth(.09,.0001,d),flux}:null
  const sun=sky.clone().negate().applyQuaternion(inverse)
  const solar=project(sun,ar,zoom)
  const home=sun.z<0&&Math.abs(solar.x)<.75&&Math.abs(solar.y)<.75?
    {...solar,d:0,depth:17500,flux:.596*Math.min(1,skyLight)/Math.sqrt(sun.length())}:null
  return {star,sirius,home,blue,sight,sky,q,zoom,hand,skyLight,km,transit}
}
