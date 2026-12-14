import {stellarKeyTime} from './stellarClock.ts'
// Three physical baselines: the incoming stellar flight, the binary chord,
// and the outgoing sightline through B. The film compresses time, never
// interpolates the two discs independently across the same stretch of sky.
import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {AU,lightYear,skyPositions} from './astrometry.ts'
import {barnardAxes,barnardSky} from './barnardView.ts'
import {discAtRange,logRangeRate,stellarTransit,type StellarTransit} from './centauri.ts'
import type {View} from './centauriView.ts'
import {halfH,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {lensScales,siriusExit,siriusGap,siriusOffset,siriusPace,siriusRadius,siriusKeys as s,siriusStops,type SiriusId} from './sirius.ts'

const pi=Math.PI
// Position of the tracking camera relative to Astra. The first point joins
// the red dwarf pullback. A long, almost static hold between two close passes
// lets the foreground dust and the changing stellar parallax carry motion.
const chase:Track=[
  [1475,.004,.056,508,1,-1984,8],[1480,-.047,.032,219,7,-1964,19],
  [1485,-.174,-.027,50,16,-1913,11],[1489,-.202,.023,20,5,-1879,-14],
  [1493,-.167,.076,44,-12,-1916,-26],[1499,-.084,.036,234,-6,-1967,-12],
  [1505,-.039,-.021,681,4,-1978,8],[1512,-.007,-.039,945,9,-1986,14],
  [1522,.026,-.013,1015,6,-1995,19],[1530,.012,.018,918,1,-2006,17],
  [1537,-.049,.037,530,-12,-2012,7],[1543,-.129,.033,155,-8,-1984,-12],
  [1548,-.185,-.008,47,10,-1957,-25],[1552,-.196,-.041,23,15,-1903,-21],
  [1556,-.163,-.031,37,4,-1873,4],[1562,-.147,.021,58,-11,-1914,19],
  [1569,-.193,.078,38,-7,-1969,13],[1575,-.218,.084,49,7,-2005,-6],
  // A. A rim-lit pass in front of the bright limb. Roll over the radiative
  // surface, then climb above the blue horizon and come back alongside.
  [1581,-.228,.142,84,16,-2044,-23],[1587,-.115,.237,126,6,-2097,-12],
  [1593,.076,.278,155,-9,-2151,12],[1599,.21,.213,98,-15,-2197,26],
  [1604,.238,.082,59,-4,-2242,18],[1610,.187,-.029,27,14,-2290,-11],
  [1617,.162,.061,46,8,-2344,-31],
  // The two stars are in opposite directions all the way along this chord.
  [1623,.218,.154,73,-6,-2386,-16],[1629,.124,.115,108,-17,-2423,8],
  [1635,-.047,.024,74,-7,-2472,28],[1640,-.176,-.077,32,8,-2529,22],
  [1646,-.207,.014,42,14,-2579,-7],[1651,-.154,.138,82,1,-2611,-21],
  [1658,-.159,.076,47,-13,-2577,-15],[1665,-.214,.014,33,-8,-2527,7],
  // B. A roll in silhouette, followed by a grazing sweep along the limb.
  [1671,-.231,.099,63,10,-2479,24],[1676,-.157,.22,104,18,-2436,16],
  [1682,-.016,.276,134,8,-2389,-7],[1688,.172,.201,85,-8,-2344,-27],
  [1693,.23,.097,54,-17,-2297,-21],[1699,.192,-.021,26,-7,-2251,4],
  [1705,.158,.071,39,8,-2203,21],
  // The observatory takes the line of sight past the high-gain antenna.
  // Zoom pushes the ship through the edge of the gate, then brings it back.
  [1710,.227,.134,66,17,-2156,18],[1715,.302,.209,85,9,-2111,-4],
  [1723,.314,.165,108,-7,-2060,-19],[1737,.235,.186,131,-12,-2024,-8],
  [1749,.293,.085,108,9,-1980,21],[1755,.242,.022,56,15,-1936,14],
  [1761,.202,.073,26,7,-1884,-7],[1767,.174,.143,39,-8,-1842,-25],
  [1773,.085,.119,125,-12,-1802,-14],[1779,.013,.084,387,3,-1764,7],
  [1785,-.018,.072,865,6,-1744,15]
]
export const deepSirius=(sec:number)=>pulse(1496,1506,1534,1545,stellarKeyTime(sec))
const framingWindows=(t:number)=>pulse(1565,1575,1617,1625,t)+pulse(1655,1665,1717,1723,t)
const acquisition=(t:number)=>pulse(1565,1575,1579,1587,t)+pulse(1655,1665,1669,1676,t)
// Preserve the sightlines when the readouts are hidden, the window is
// resized or adaptive quality changes. Only CSS dimensions affect the rig.
const shortGate=(height:number)=>smooth(915,418,height)
const narrowGate=(ar:number,height:number)=>smooth(1.023,.819,ar)*smooth(955,554,height)
const crossing=(t:number)=>pulse(1475,1485,1560,1571,t)+pulse(1630,1637,1652,1661,t)
const departure=(t:number,height:number)=>pulse(1751,1757,1765,1772,t)*smooth(474,303,height)
export function siriusFraming(sec:number,ar:number,height=860){
  const t=stellarKeyTime(sec)
  const [x,y,z,rx,ry,rz]=track(t,chase)
  const n=smooth(1.39,.464,ar)
  const survey=pulse(1574,1582,1609,1617,t)+pulse(1665,1672,1697,1705,t)
  const narrow=pulse(1481,1489,1494,1504,t)+pulse(1541,1552,1559,1567,t)
  const lift=pulse(1710,1717,1752,1759,t)
  // Leave the lower part of the gate clear for the two stacked rows of
  // text. Use CSS height so automatic render resolution never moves Astra.
  const small=smooth(1.09,.71,ar)
  const low=shortGate(height)*(1-small)
  const close=acquisition(t)*small
  const base=y+n*(-.074-.049*narrow+.118*survey+.084*lift)
  const rise=small*mix(.099,.23,smooth(904,546,height))+low*.264
  const over=framingWindows(t)
  // The long boom rolls through the lower right on both exits.
  const bank=(pulse(1601,1607,1612,1621,t)+pulse(1690,1696,1701,1709,t))*(1-small)
  const coast=mix(.211*smooth(777,324,height),.147*smooth(816,490,height),small)
  const wing=small*(.69*narrow+.58*pulse(1633,1640,1645,1654,t))
  const dip=pulse(1564,1571,1573.5,1578,t)+pulse(1612,1618,1622,1628,t)
  const yShip=base+over*(rise-(low+small)*base*.62)+.101*departure(t,height)+coast*crossing(t)-
    .121*narrowGate(ar,height)*dip
  return {x:x*(1-.289*n)-.049*close-.033*bank,
    y:yShip+bank*mix(.050+.052*smooth(1.71,1.24,ar),.362-yShip,low),
    z:z*(1+n*(.68-.51*deepSirius(sec))+.72*close+wing),rx:rx*rad,ry:ry*rad,rz:rz*rad}
}

// A right-handed frame with its Z along the line of sight. X fixes the
// position angle in the sky plane. Reuse the previous scene's orientation
// of the Sun–Centauri–Barnard triangle instead of resetting the star field.
function basis(z:Vector3,reference:Vector3){
  const normal=z.clone().normalize(),y=V().crossVectors(normal,reference).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(V().crossVectors(y,normal),y,normal))
}
const fixed=basis(skyPositions.alpha,skyPositions.barnard)
const sight=(v:Vector3,phi:number)=>basis(v,V(Math.cos(phi),Math.sin(phi),0)).invert()
// On a tall gate the turn from GJ 699 passes through 180°. Choosing the
// shortest arc afresh every frame would reverse the slew in mid-flight.
// Keep the same pitch direction through the half turn, even after a seek.
function acquire(start:Quaternion,end:Quaternion,amount:number){
  if(amount>=1)return end
  const delta=start.clone().invert().multiply(end)
  const sign=(Math.abs(delta.w)<.2?delta.x:delta.w)<0?-1:1
  const axis=V(delta.x,delta.y,delta.z).normalize()
  const angle=2*Math.acos(sign*delta.w)
  return start.clone().multiply(delta.setFromAxisAngle(axis,sign*amount*angle))
}
const up=V(0,1,0)
export function siriusAxes(ar:number){
  const previous=barnardAxes(ar)
  const [yaw,pitch,roll,skyLight]=barnardSky(siriusStops.siriusFlight,ar,previous.axis)
  const orientation=new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))
  const toSky=basis(previous.start,previous.axis).multiply(fixed.clone().invert())
  const start=skyPositions.barnard.clone().applyQuaternion(toSky)
  const end=skyPositions.sirius.clone().applyQuaternion(toSky)
  const path=end.clone().sub(start).normalize()
  const chord=siriusOffset.clone().normalize().applyQuaternion(toSky)
  const pole=V().crossVectors(path,chord).normalize()
  const first=basis(path,chord)
  const turn=path.angleTo(chord)-pi
  const last=first.clone().premultiply(new Quaternion().setFromAxisAngle(pole,turn))
  return {start,end,path,chord,pole,first,last,turn,orientation,skyLight,toSky}
}
export type SiriusAxes=ReturnType<typeof siriusAxes>

// The primary and the distant Sun share the same inertial sky. After
// acquisition only a slow roll remains during the most distant hold.
const aim:Track=[
  [1475,.319,.13,124,1.44],[1486,.173,.051,138,1.12],
  [1495,.145,.045,147,1.06],[1508,.121,.079,154,1.428],
  [1519,.117,.085,155,1.54],[1530,.12,.084,154.3,1.51],
  [1540,.139,.061,151,1.29],[1549,.159,.068,137,1.075],
  [1556,.177,.097,118,.927],[1565,.154,.074,110,.768],
  [1575,.15,.046,120,.623],
  [1583,.176,.015,133,.433],[1589,.219,-.165,151,.253],
  [1595,.096,-.622,164,.125],[1599,-.024,-1.154,165,.106],
  [1601,-.086,-1.281,161,.117],[1604,-.171,-.878,152,.17],
  [1607,-.215,-.355,142,.255],[1611,-.226,-.022,133,.38],
  [1617,-.176,.038,126,.586],
  [1626,-.218,.081,114,.96],[1637,-.052,.195,132,1.256],
  [1642,.036,.226,144,1.208],[1648,.136,.094,154,1.14],[1657,.158,.058,147,.914],
  [1665,.153,.054,134,.703],
  [1672,.17,.019,123,.453],[1678,.207,-.136,125,.255],
  [1683,.293,-.527,140,.161],[1686,.272,-.875,151,.114],
  [1689,.106,-1.048,166,.099],[1692,-.132,-.628,176,.171],
  [1698,-.209,-.081,193,.403],
  [1705,-.163,.053,209,.621],
  [1711,-.109,.067,219,.794],[1717,-.065,.054,227,.662],
  [1724,.004,.054,234,.2],[1737,0,.038,251,.032],
  [1746,-.04,.043,262,.112],[1755,-.105,.042,274,.779],
  [1762,-.162,.087,289,1.103],[1772,-.193,.119,311,1.377],
  [1785,-.131,.131,321,1.51]
]
const passes:Record<SiriusId,Track>={
  siriusA:[[1575,.272],[1580,.594],[1585,1.038],[1590,1.595],[1596,2.394],
    [1601,3.04],[1605,2.37],[1611,1.201],[1617,.56]],
  siriusB:[[1665,.236],[1670,.482],[1675,.913],[1680,1.398],[1685,2.163],
    [1688.6,2.718],[1692,2.194],[1698,1.189],[1705,.494]]
}
function flybyRange(t:number,id:SiriusId){
  const {enter,leave}=siriusPace[id]
  const [d]=track(t,passes[id],{start:[enter],end:[leave]})
  return siriusRadius[id]*Math.hypot(1,1/(d*halfH))
}
const orbitB:Track=[
  // Angular displacement from exact A–B alignment in radians. The middle
  // keys are tiny: the distant source subtends just over half an arcminute.
  [1665,pi],[1671,2.863],[1678,2.272],[1686,1.469],[1694,.814],
  [1701,.381],[1705,.212],[1710,.082],[1715,.018],[1720,.0038],
  [1725,.00125],[1729,.000688],[1733,.000267],[1737,0],
  [1741,-.000265],[1745,-.000758],[1749,-.0034],[1752,-.017],
  [1755,-.064],[1760,-.169],[1766,-.274],[1773,-.406],[s.arcturusFlight,siriusExit.angle],[1785,-.517]
]
const back:Track=[
  [1705,flybyRange(s.siriusPair,'siriusB')/AU],[1709,.00106],[1714,.016],[1719,.075],
  [1725,.122],[1737,.19],[1746,.246],[1752,.381],[1755,.906],
  [1760,5.51],[1767,86.4],[1774,1270],[s.arcturusFlight,siriusExit.distanceAU],[1785,38700]
].map(([t,d])=>[t,Math.log(d)])
const backRate=logRangeRate(passes.siriusB.at(-1)![1],siriusPace.siriusB.leave)
const outgoingRange=(t:number)=>AU*Math.exp(track(t,back,{start:[backRate]})[0])
const zoomTrack:Track=[
  [1713,0],[1717,.14],[1721,.425],[1726,.77],[1731,.965],
  [1737,1],[1742,.984],[1746,.84],[1750,.49],[1753,.126],[1756,0]
]

// Projection of a physical centre and angular radius through the current
// lens. A change of focal length applies equally to the sky, both stars
// and the telescope's foreground. Only depth sent to the GPU is compressed.
const project=(v:Vector3,ar:number,zoom:number)=>{
  const k=zoom/(-v.z*2*halfH)
  return {x:k*v.x/ar,y:k*v.y}
}
export type HotView=View<SiriusId>&{km:number}
export function projected(id:SiriusId,p:Vector3,ar:number,zoom:number):HotView|null{
  if(p.z>=0)return null
  const km=p.length(),d=discAtRange(id,km)*zoom
  const {x,y}=project(p,ar,zoom)
  if(Math.abs(x)>.75+(d+.14)/ar||Math.abs(y)>.75+d+.14)return null
  const depth=3210+14300*km/(km+6.4e7)
  const logD=Math.log2(Math.max(1.e-12,d))
  // A shoulder in log angular diameter, including a low-level B exposure
  // once it can be separated from the diffraction pattern of A.
  const flux=id==='siriusA'?.562+.481*smooth(-25,-16,logD)+.28*smooth(-16,-9,logD):
    .314+.547*smooth(-19,-13,logD)+.298*smooth(-13,-8,logD)
  return {id,x,y,d,km,depth,flux}
}
export function siriusViews(sec:number,ar:number,axes=siriusAxes(ar),f:StellarTransit|null=stellarTransit(sec),height=860){
  const t=stellarKeyTime(sec)
  const [u,v,degrees,light]=track(t,aim)
  // On a portrait screen the first inset sits at the upper left.
  // Roll the optical axis so B clears it as the two stars separate.
  const phi=(degrees-32*smooth(1,.74,ar)*pulse(1536,1551,1558,1575,t))*rad
  const n=smooth(1.27,.46,ar)
  const close=pulse(1579,1590,1607,1615,t)+pulse(1670,1680,1696,1703,t)
  const low=shortGate(height),tall=smooth(1.09,.71,ar)
  const photo=pulse(1718,1729,1745,1754,t)
  const opening=acquisition(t)
  const rise=mix(low*.136+(.113-.042*low)*opening,.031+.181*smooth(1006,500,height),tall)
  // On a narrow gate the lower arc sweeps past the caption as the
  // alignment ends. Track it, then let the pair recede above the title.
  const sweep=pulse(1734,1741,1746,1752,t)*smooth(1.42,.93,ar)*smooth(1024,683,height)
  const x=u*(1-n*(.355-.29*close))+.061*tall*pulse(1475,1490,1562,1573,t)+opening*(.108*n-.142*low*smooth(1.06,1.67,ar))+
    .104*low*(1-tall)*photo
  const glide=pulse(1475,1489,1565,1575,t)+pulse(1617,1625,1655,1665,t)
  const board=low*(1-tall)*(.22*pulse(1618,1625,1629,1636,t)+.195*pulse(1634,1640,1644,1652,t))-
    .1*smooth(1,.71,ar)*glide+.122*tall*smooth(825,558,height)*pulse(1635,1641,1644,1648.2,t)-
    .219*narrowGate(ar,height)*pulse(1655,1662.5,1663.55,1666.9,t)
  const y=v+n*(.079+.061*close-.18*pulse(1633,1639,1643,1649,t))+
    framingWindows(t)*(1-close)*rise+.044*photo+.078*sweep+.166*departure(t,height)+board
  const hand=smooth(s.siriusFlight,1490,t)
  const leaving=t>=s.siriusPair
  const telescope=track(t,zoomTrack)[0]
  const distance=leaving?outgoingRange(t):0
  const optic=leaving?lensScales(distance):null
  const framing=mix(1,Math.min(1,ar/1.14),hand*(1-.75*close))
  const size=Math.min(.205,ar*.313)
  const zoom=optic&&telescope>0?framing*((size*2*halfH/optic.einstein)/framing)**telescope:framing
  const ray=screen(x/zoom,y/zoom,1,ar).normalize()
  const q=new Quaternion(),a=V(),b=V()
  if(t<s.siriusA){
    q.copy(acquire(axes.orientation,axes.first.clone().multiply(sight(ray,phi)),hand))
    a.copy(axes.path).multiplyScalar(f!.toKm).applyQuaternion(q.clone().invert())
    b.copy(a).addScaledVector(axes.chord.clone().applyQuaternion(q.clone().invert()),siriusGap)
  }else{
    if(t<s.toDwarf){
      const arc=axes.turn*smooth(s.siriusA,s.toDwarf,t)
      q.setFromAxisAngle(axes.pole,arc).multiply(axes.first).multiply(sight(ray,phi))
      a.copy(ray).multiplyScalar(flybyRange(t,'siriusA'))
      b.copy(a).addScaledVector(axes.chord.clone().applyQuaternion(q.clone().invert()),siriusGap)
    }else{
      const turn=smooth(s.toDwarf+2,1647,t)
      const base=V(ray.x,ray.y*Math.cos(turn*pi),ray.z).normalize()
      q.copy(axes.last).multiply(sight(base,phi)).multiply(new Quaternion().setFromAxisAngle(up,pi*turn))
      if(t<s.siriusB){
        const direction=axes.chord.clone().applyQuaternion(q.clone().invert())
        a.copy(direction).multiplyScalar(-f!.fromKm)
        b.copy(direction).multiplyScalar(f!.toKm)
      }else{
        const [angle]=track(t,orbitB)
        q.premultiply(new Quaternion().setFromAxisAngle(axes.pole,pi-angle))
        b.copy(ray).multiplyScalar(leaving?distance:flybyRange(t,'siriusB'))
        a.copy(b).addScaledVector(axes.chord.clone().applyQuaternion(q.clone().invert()),-siriusGap)
      }
    }
  }
  const primary=projected('siriusA',a,ar,zoom)
  const dwarf=projected('siriusB',b,ar,zoom)
  const pixels=ar*2*halfH
  if(primary&&dwarf){
    const split=Math.hypot((primary.x-dwarf.x)*ar,primary.y-dwarf.y)
    // At large distances the two points form a single luminous image.
    dwarf.flux*=smooth(.006,.032,split)
  }
  // Inertial position of the camera, including the long final pullback.
  // Fade out the initial survey offset as the new crossing takes over.
  const sky=axes.end.clone().addScaledVector(a.clone().applyQuaternion(q),-1/lightYear)
  if(hand<1)sky.addScaledVector(axes.path,-(1-hand)*f!.leg.first*f!.leg.length/lightYear)
  const sun=sky.clone().negate().applyQuaternion(q.clone().invert())
  const solar=sun.z<0?project(sun,ar,zoom):null
  const home=solar&&Math.abs(solar.x)<.82&&Math.abs(solar.y)<.82?
    {...solar,d:0,depth:17500,flux:hand*.596*Math.min(1,light)/Math.sqrt(sun.length())}:null
  const ring=optic&&dwarf&&t>=1713&&t<=1756?{
    x:dwarf.x,y:dwarf.y,radius:optic.einstein*zoom/(2*halfH),
    source:optic.sourceRadius,opaque:optic.lensRadius,
    dx:(project(a,ar,zoom).x-dwarf.x)*pixels/(optic.einstein*zoom),
    dy:(project(a,ar,zoom).y-dwarf.y)*2*halfH/(optic.einstein*zoom)
  }:null
  return {primary,dwarf,home,ring,zoom,telescope,light:mix(axes.skyLight,light,hand),
    q,sky,a,b,x,y,hand}
}
