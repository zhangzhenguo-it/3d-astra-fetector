import {stellarKeyTime} from './stellarClock.ts'
import {Euler,Matrix4,Quaternion,type Vector3} from 'three'
import {barnardIds,barnardPace,barnardPosition,barnardKeys,barnardStops,type BarnardTarget,type BarnardWorld} from './barnard.ts'
import {barnardLegLY,barnardTurn,binaryLY} from './astrometry.ts'
import {discAtRange,logRangeRate,radii,stellarLegs,stellarTransit,type StellarTransit} from './centauri.ts'
import {centauriAxis,type View} from './centauriView.ts'
import {halfH,mix,pulse,rad,screen,smooth,TAU,track,V,type Track} from './math.ts'
import {quartet} from './quartet.ts'

// Camera relative to Astra. Yaw stays unwrapped through the hand-off from
// the last Centauri dolly. All poses below use the original camera clock.
const flight:Track=[
  [1125,.005,.039,247,7,-1978,10],[1130,.066,.115,144,-2,-1954,4],
  [1134,.015,.116,55,-16,-1909,-14],[1139,-.201,.069,22,4,-1882,-25],
  [1142,-.203,.025,34,15,-1913,-22],[1146,-.135,-.01,119,11,-1964,-7],
  [1150,-.064,-.042,388,3,-1985,4],[1155,-.009,-.044,648,-6,-1997,11],
  [1162,.023,-.014,716,-9,-2004,18],[1167,.013,.002,619,-6,-1992,19],
  [1172,-.034,.036,378,1,-1975,11],[1177,-.128,.099,101,12,-1961,2],
  [1182,-.191,.058,39,10,-1987,-9],[1187,-.167,.003,25,-8,-2038,-26],
  [1192,-.132,-.022,43,-14,-2059,-17],[1199,-.221,.082,58,3,-2022,16],
  [1205,-.233,.122,75,10,-1978,27],[1210,-.12,.221,117,5,-1926,12],
  [1215,.119,.251,94,-11,-1883,-8],[1220,.252,.131,71,-14,-1841,-20],
  [1226,.208,.008,31,4,-1786,-7],[1231,.147,.076,37,16,-1732,17],
  // Stagger the lateral turn, rise and closest range. Astra should
  // already be climbing when the camera swings over the impact basin.
  [1237,.042,.179,68,-2,-1671,36],[1243,-.153,.008,54,-17,-1629,24],
  [1250,-.214,.078,35,-6,-1598,-4],[1256,-.245,.153,62,15,-1556,-18],
  [1262,-.128,.263,109,5,-1512,-31],[1268,.09,.27,90,-9,-1451,-22],
  [1272,.246,.17,53,-17,-1403,9],[1277,.198,.024,28,2,-1364,24],
  // A low reverse bank over b, then roll away as the caldera falls behind.
  [1282,.083,.036,52,13,-1317,29],[1287,-.067,-.039,72,1,-1277,12],
  [1292,-.189,.128,41,-14,-1264,-12],[1297,-.241,.089,46,-8,-1299,-21],
  [1303,-.168,.19,77,8,-1351,-3],[1308,-.037,.248,107,15,-1398,26],
  [1313,.167,.248,87,7,-1461,31],[1318,.241,.102,39,-9,-1515,8],
  [1322,.167,.006,26,-16,-1548,-15],
  // Skim c along the valley before crossing to the faint outer planet.
  [1328,.066,-.038,63,-5,-1608,-29],[1334,-.098,.129,52,13,-1643,-4],
  [1340,-.212,.011,32,17,-1611,21],[1346,-.234,.124,62,3,-1562,18],
  [1353,-.126,.207,113,-17,-1507,-7],[1359,.079,.268,92,-7,-1451,-28],
  [1365,.229,.121,48,12,-1384,-21],[1370,.186,.045,25,14,-1323,5],
  [1375,.062,.08,43,-2,-1276,22],[1381,-.082,-.039,71,-13,-1239,26],
  [1386,-.199,.147,47,-9,-1259,-3],[1391,-.234,.091,32,6,-1306,-24],
  [1397,-.189,.022,66,17,-1362,-16],[1403,-.137,.256,106,4,-1421,8],
  [1408,.109,.298,124,-11,-1478,27],[1414,.239,.127,55,-13,-1540,18],
  [1419,.226,-.063,50,6,-1587,-5],
  // Rise above the orbital plane, follow the spacecraft out of the system.
  [1424,-.029,.334,92,18,-1635,-21],[1430,-.051,.349,109,11,-1676,-12],
  [1436,-.135,.354,96,-3,-1717,12],[1443,.035,.346,88,-12,-1760,27],
  [1450,.185,.362,74,-2,-1808,9],[1454,-.094,.25,49,13,-1857,-16],
  [1459,-.205,.066,24,9,-1902,-29],[1463,-.12,-.003,43,-9,-1945,-9],
  [1468,-.041,.019,113,-7,-1976,13],[1475,.004,.056,508,1,-1984,8]
]
export const deepHold=(t:number)=>pulse(1143,1153,1169,1178,t)
export function barnardFraming(sec:number,ar:number){
  const t=stellarKeyTime(sec)
  const [x,y,z,rx,ry,rz]=track(t,flight)
  const narrow=smooth(1.39,.464,ar)
  const wide=pulse(1420,1426,1452,1458,t)
  const survey=pulse(1195,1203,1417,1420,t)
  const dip=.104*pulse(1134,1138,1141,1147,t)+.065*pulse(1181,1185,1188,1193,t)
  const height=mix(y,y-.042*narrow,wide)-dip*narrow
  const lift=portraitLift(ar)*barnardIds.reduce((amount,id)=>amount+overPass(id,t),0)
  const clear=narrow*.068*pulse(1419,1421.3,1421.68,1422.75,t)
  return {x:x*(1-.289*narrow)+clear,y:height+lift*.89-narrow*(1-wide)*(.074+.024*survey),
    z:z*(1+(.68-.49*deepHold(t))*narrow),rx:rx*rad,ry:ry*rad,rz:rz*rad}
}

// A fixed line of flight in the synthetic stellar field. The apex angle
// is the angle between Sun → AB and AB → GJ 699 in the catalogue triangle.
export function barnardAxes(ar:number){
  const from=centauriAxis(ar),across=V(0,1,0).cross(from).normalize()
  const axis=from.clone().multiplyScalar(Math.cos(barnardTurn)).addScaledVector(across,-Math.sin(barnardTurn))
  return {start:from.multiplyScalar(binaryLY),axis}
}
export function barnardDistance(t:number,f:StellarTransit|null){
  if(t>=barnardStops.barnard)return barnardLegLY
  if(f?.leg.from!=='centauri')return 0
  return barnardLegLY*(f.f-f.leg.first)/(f.leg.last-f.leg.first)
}
const bearing:Track=[
  [1125,.321,.014,.35,1.33],[1142,.209,.081,-.216,1.053],
  [1150,.156,.058,-.304,1.377],[1157,.149,.067,-.328,1.46],
  [1166,.152,.073,-.321,1.42],[1171,.153,.072,-.31,1.39],
  [1179,.183,.091,-.138,1.16],[1188,.207,.124,.268,.931],
  [1195,.148,.047,.341,.794],[1200,.143,.038,.244,.64]
]
// Passes are keyed in fractions of the gate and angular diameters in
// frame heights. The endpoints double as the sightlines of each transit.
const windows:Record<BarnardTarget,Track>={
  barnard:[
    [1200,.143,.038,.28],[1204,.152,.032,.601],[1209,.23,-.083,1.125],
    [1214.6,.093,-.391,1.762],[1218,-.129,-.532,1.962],[1223,-.274,-.119,1.375],
    [1227,-.219,.048,.972],[1231,-.178,.037,.57]
  ],
  barnardD:[
    [1250,.141,.038,.246],[1255,.167,.044,.652],[1260,.236,-.09,1.13],
    [1264.5,.13,-.364,1.683],[1268,.008,-.488,1.961],[1271,-.154,-.291,1.529],
    [1274,-.229,-.027,.937],[1277,-.175,.041,.48]
  ],
  barnardB:[
    [1295,.156,.059,.265],[1300,.169,.021,.688],[1304,.211,-.087,1.112],
    [1308,.096,-.387,1.7],[1312,-.054,-.498,2.072],[1315,-.189,-.347,1.733],
    [1318,-.224,-.111,1.154],[1322,-.164,.035,.51]
  ],
  barnardC:[
    [1342,.152,.032,.26],[1347,.133,.041,.71],[1352,.199,-.141,1.201],
    [1356,.131,-.447,1.789],[1360,.004,-.537,2.023],[1363,-.189,-.283,1.643],
    [1367,-.246,-.018,.989],[1370,-.162,.049,.52]
  ],
  barnardE:[
    [1390,.166,.05,.248],[1395,.142,.042,.637],[1400,.21,-.157,1.197],
    [1404,.102,-.386,1.672],[1408,-.012,-.453,1.864],[1411.5,-.148,-.307,1.55],
    [1415,-.236,-.056,.972],[1419,-.167,.043,.505]
  ]
}
// On a phone, titles and readings stack at the bottom. Raise both the
// terrain landmark and the spacecraft for the duration of the flyover.
// Zero at every boundary so the actual transfer rays remain unchanged.
export const portraitLift=(ar:number)=>.152*smooth(.929,.568,ar)
function overPass(id:BarnardTarget,t:number){
  const start=barnardKeys[id],end=windows[id].at(-1)![0]
  return pulse(start,start+5,end-5,end,t)*(id==='barnard'?.175:1)
}
const lens=(d:number,ar:number)=>mix(Math.min(1,ar/1.14),1,.72*smooth(.61,1.49,d))
export function closeView(id:BarnardTarget,t:number,ar:number){
  const pace=barnardPace[id]
  const [u,v,diameter]=track(t,windows[id],{start:[0,0,pace.enter],end:[0,0,pace.leave]})
  const narrow=smooth(1.24,.47,ar),close=smooth(.64,1.36,diameter)
  const x=u*(1-narrow*(.31-.28*close))
  const y=v+narrow*(.066-.119*close)+portraitLift(ar)*overPass(id,t)
  const d=diameter*lens(diameter,ar)
  return {id,x,y,d,diameter,depth:0,flux:1}
}

// Choose the sky attitude that puts a fixed world-space star on this pixel.
// This also makes the changing view reproducible after a direct seek.
function centered(axis:Vector3,x:number,y:number,ar:number,roll:number){
  const ray=screen(x,y,1,ar).normalize().applyAxisAngle(V(0,0,1),roll)
  const pitch=Math.asin(axis.y/Math.hypot(ray.y,ray.z))-Math.atan2(ray.y,-ray.z)
  ray.applyAxisAngle(V(1,0,0),pitch)
  const yaw=Math.atan2(-axis.x,-axis.z)+TAU-Math.atan2(-ray.x,-ray.z)
  return {yaw,pitch}
}
// Carry the inbound roll through acquisition. While the camera starts to
// orbit, keep the roll pivot on the incoming ray rather than the screen centre.
const arrivalRate=[0,0,-.023,-.032]
function approach(t:number,ar:number,axis:Vector3,pivotRoll=0){
  const [u,v,roll,l]=track(t,bearing,{end:arrivalRate})
  const narrow=smooth(1.24,.47,ar)
  const x=u*(1-.31*narrow),y=v+.066*narrow
  const {yaw,pitch}=centered(axis,x,y,ar,roll+pivotRoll)
  return [yaw,pitch,roll,l]
}
const after:Track=[
  [1200,0,0,0,.64],[1213,-.41,.153,-.366,.283],[1222,-.78,.26,-.49,.266],
  [1231,-1.22,.13,-.215,.616],[1241,-1.398,.019,.023,.823],[1250,-1.542,.155,-.174,.624],
  [1266,-2.096,.391,-.439,.355],[1277,-2.59,.122,.041,.713],
  [1286,-2.752,.262,-.205,.856],
  [1295,-2.59,.122,.041,.713],[1313,-1.78,-.128,.215,.376],
  [1322,-1.29,-.045,.089,.685],[1333,-1.115,-.218,.286,.893],[1342,-1.32,-.032,.052,.685],
  [1356,-1.84,.313,-.419,.51],[1370,-2.53,.209,-.268,.724],
  [1380,-2.74,.354,-.491,.826],
  [1390,-2.53,.209,-.268,.724],[1406,-1.89,.028,.151,.486],
  [1419,-1.27,.082,.221,.699],[1434,-.89,.177,.069,.778],
  [1450,-.67,.211,-.064,.74],[1460,-.164,.181,.063,.921],
  [1468,.142,.089,.318,1.19],[1475,.204,.037,.341,1.44]
]
// Texture loading follows player time. Camera arcs and surface rotations
// use the corresponding keyframe times on the same leg.
export const localLegs=stellarLegs.filter(l=>l.to.startsWith('barnard')&&l.to!=='barnard').map(l=>({
  ...l,keyEnd:l.keyStart+l.seconds,from:l.from as BarnardTarget,to:l.to as BarnardWorld
}))
type LocalLeg=typeof localLegs[number]
// Keep a small part of the chord rotation for the final approach. The
// independent sky bank above continues through both ends of every turn.
const pan=(u:number)=>mix(smooth(.024,.724,u),smooth(0,1,u),.17)
function sightlines(l:LocalLeg,ar:number){
  const a=closeView(l.from,l.keyStart,ar),b=closeView(l.to,l.keyEnd,ar)
  const start=screen(a.x,a.y,1,ar).normalize().negate()
  const end=screen(b.x,b.y,1,ar).normalize()
  return {start,end,angle:start.angleTo(end)}
}
export function barnardSky(sec:number,ar:number,axis:Vector3){
  const t=stellarKeyTime(sec)
  if(t<=barnardKeys.barnard)return approach(t,ar,axis)
  const [yaw,pitch,roll,light]=track(t,after,{start:arrivalRate})
  const [a,b,c]=approach(barnardKeys.barnard,ar,axis,roll*smooth(1207,barnardKeys.barnard,t))
  let turn=0
  for(const l of localLegs){
    if(t<=l.keyStart)break
    turn+=pan((t-l.keyStart)/l.seconds)*sightlines(l,ar).angle
  }
  return [a+yaw-turn,b+pitch,c+roll,light]
}

const basis=(x:Vector3,y:Vector3)=>new Quaternion().setFromRotationMatrix(
  new Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
const rotation=(vector:Vector3,x:Vector3,y:Vector3)=>{
  const a=vector.clone().normalize()
  return basis(x.clone().multiplyScalar(a.x).addScaledVector(y,-a.y),
    x.clone().multiplyScalar(a.y).addScaledVector(y,a.x))
}

// A single rotation of the common orbital plane. The outgoing and
// incoming bodies are on opposite rays of the same chord, so the lens
// has to turn to acquire the next planet. The star crosses in between.
function turn(l:LocalLeg,u:number,ar:number){
  const {start,end,angle}=sightlines(l,ar)
  const pole=V().crossVectors(start,end).normalize()
  const along=start.applyAxisAngle(pole,angle*pan(u))
  const bank=l.to==='barnardC'?.287:.153
  const across=V().crossVectors(pole,along).applyAxisAngle(along,bank)
  return rotation(barnardPosition(l.to).sub(barnardPosition(l.from)),along,across)
}

export const features={
  barnardD:{time:1268,centre:V(-.055,.067,1).normalize(),roll:-17,spin:-.072,grazing:.169,sun:V(-1,.23,0)},
  barnardB:{time:1312,centre:V(.082,-.023,1).normalize(),roll:27,spin:.089,grazing:.032,sun:V(.83,.57,0)},
  barnardC:{time:1360,centre:V(0,0,1),roll:9,spin:-.081,grazing:.353,sun:V(-.44,.83,0)},
  barnardE:{time:1408,centre:V(0,.89,.456).normalize(),roll:-14,spin:.058,grazing:-.43,sun:V(1,.14,0)}
}
// Solve the front intersection of the desired camera ray with the sphere.
// This keeps the physical landmark and its cast shadows together in a
// banking shot, including on a portrait lens.
function landmark(id:BarnardWorld,ar:number){
  const {x,y,d}=closeView(id,features[id].time,ar)
  const centre=screen(x,y,1,ar).normalize()
  const r=d*halfH/Math.hypot(1,d*halfH)
  const ray=screen(id==='barnardB'?-.045:0,.011+portraitLift(ar),1,ar).normalize()
  const z=centre.dot(ray)-Math.sqrt(Math.max(0,r*r-V().crossVectors(centre,ray).lengthSq()))
  return ray.multiplyScalar(z).sub(centre).normalize()
}
export function surfacePose(id:BarnardWorld,t:number,ar:number){
  const {centre,roll,time,spin}=features[id],pole=landmark(id,ar)
  const age=t-time
  const fixed=new Quaternion().setFromUnitVectors(centre,pole)
  const tilt=new Quaternion().setFromAxisAngle(pole,roll*rad)
  const drift=new Euler(.117*Math.sin(age*.134),spin*age,.147*Math.sin(age*.173),'ZXY')
  return fixed.premultiply(tilt).premultiply(new Quaternion().setFromEuler(drift))
}
function outward(ar:number){
  const {X,Y}=quartet(barnardKeys.quartet,ar)
  const q=basis(X,Y)
  const inward=barnardPosition('barnardE').negate().normalize().applyQuaternion(q)
  return q.premultiply(new Quaternion().setFromUnitVectors(inward,screen(.332,.261,1,ar).normalize()))
}
function flyby(id:BarnardTarget,t:number,ar:number){
  if(id==='barnard'){
    const q=turn(localLegs[0],0,ar)
    return q.premultiply(new Quaternion().setFromAxisAngle(V(0,1,0),1.16*smooth(1231,1200,t)))
  }
  const arc=features[id],index=localLegs.findIndex(l=>l.to===id)
  const before=localLegs[index],after=localLegs[index+1]
  const from=turn(before,1,ar),to=after?turn(after,0,ar):outward(ar)
  const n=landmark(id,ar)
  const light=arc.sun.clone().projectOnPlane(n).setLength(Math.sqrt(1-arc.grazing**2)).addScaledVector(n,arc.grazing)
  const tangent=V(.19,.94,-.283).projectOnPlane(light).normalize()
  const apex=rotation(barnardPosition(id).negate(),light,tangent)
  return t<arc.time?from.slerp(apex,smooth(before.keyEnd,arc.time,t)):
    apex.slerp(to,smooth(arc.time,after?.keyStart??barnardKeys.quartet,t))
}

type BarnardView=View<BarnardTarget>&{light:Vector3}
type Survey=ReturnType<typeof quartet>
const projected=(p:Vector3)=>2*halfH*-p.z
const direction=(id:BarnardTarget,q:Quaternion)=>barnardPosition(id).negate().normalize().applyQuaternion(q)
function onscreen(v:BarnardView,ar:number){
  const margin=v.d*(v.id==='barnard'?1.33:.72)
  return Math.abs(v.x)<.74+margin/ar&&Math.abs(v.y)<.74+margin
}

const depthAt=(km:number)=>2450+8100*km/(5e6+km)
function reveal(t:number,ar:number,system:Survey){
  const k=system.entrance
  if(k===1)return barnardIds.map(system.body)
  // Pull away from the SAME point over e. Interpolate distances in log
  // space so the illustrated planet radii can grow to diagram scale
  // without a momentary increase in their apparent diameters.
  const q=outward(ar)
  const edge=closeView('barnardE',barnardKeys.quartet,ar)
  const end=system.body('barnardE')
  const offset=barnardPosition('barnardE')
  const scale=system.axis/offset.length()
  const zoom=(a:number,b:number)=>a*(b/a)**k
  const initial=scale*radii.barnardE*Math.hypot(1,1/(halfH*edge.diameter))
  const first=screen(edge.x,edge.y,1,ar).setLength(initial).addScaledVector(offset.applyQuaternion(q),-scale)
  // Two sightlines and the known orbital radius determine the triangle.
  // Keep the star in frame as e shrinks, then rotate the orbital plane
  // around the solved radius vector until it meets the wide camera.
  const host=system.body('barnard')
  const starRay=screen(mix(first.x/(projected(first)*ar),host.x,k*k),mix(first.y/projected(first),host.y,k),1,ar).normalize()
  // The orbit diagram eases in from rest, but the camera is already
  // receding from e. Fade that incoming log-range tangent into the pullback.
  const age=t-barnardKeys.quartet
  const coast=logRangeRate(edge.diameter,barnardPace.barnardE.leave)*age*Math.max(0,1-age/4)**2
  const planet=screen(mix(edge.x,end.x,k),mix(edge.y,end.y,k),1,ar).setLength(zoom(initial,end.depth)*Math.exp(coast))
  const along=planet.dot(starRay)
  const centre=starRay.multiplyScalar(along+Math.sqrt(Math.max(0,system.axis**2-planet.lengthSq()+along**2)))
  q.slerp(basis(system.X,system.Y),k)
  const expected=barnardPosition('barnardE',system.day).normalize().applyQuaternion(q)
  q.premultiply(new Quaternion().setFromUnitVectors(expected,planet.clone().sub(centre).normalize()))
  const list:BarnardView[]=[]
  for(const id of barnardIds){
    const p=centre.clone().addScaledVector(barnardPosition(id,system.day).applyQuaternion(q),scale)
    if(p.z>=0)continue
    const wide=system.body(id)
    const km=p.length()/scale
    const d=discAtRange(id,km)
    const initial=d*lens(d,ar)*halfH
    const r=zoom(p.length()*initial/Math.hypot(1,initial),wide.d*halfH*wide.depth/Math.hypot(1,wide.d*halfH))
    list.push({id,x:p.x/(projected(p)*ar),y:p.y/projected(p),light:centre.clone().sub(p).normalize(),
      d:r/(halfH*Math.sqrt(p.lengthSq()-r*r)),depth:mix(depthAt(km),p.length(),k),
      flux:id==='barnard'?1:mix(smooth(.000018,.00124,d),1,k)})
  }
  return list
}
export function barnardViews(sec:number,ar:number,f:StellarTransit|null=stellarTransit(sec),
    axes=barnardAxes(ar),sky=barnardSky(sec,ar,axes.axis)){
  const t=stellarKeyTime(sec)
  const list:BarnardView[]=[]
  let system:Survey|null=null
  if(t>=barnardKeys.quartet){
    system=quartet(t,ar)
    for(const v of reveal(t,ar,system))if(onscreen(v,ar))list.push(v)
  }else{
    let centre:Vector3,q:Quaternion
    if(t<barnardKeys.barnard){
      // During the initial slew the target begins *behind* the camera.
      const [yaw,pitch,bank]=sky
      centre=axes.axis.clone().applyQuaternion(new Quaternion().setFromEuler(new Euler(pitch,yaw,bank,'YXZ')).invert())
        .multiplyScalar(f!.toKm)
      q=flyby('barnard',barnardKeys.barnard,ar)
    }else if(f&&f.leg.from!=='centauri'){
      const leg=localLegs.find(l=>l.to===f.leg.to)!
      q=turn(leg,f.u,ar)
      centre=barnardPosition(leg.from).lerp(barnardPosition(leg.to),f.f).negate().applyQuaternion(q)
    }else{
      const id=localLegs.find(l=>t<l.keyStart)?.from??'barnardE'
      const {x,y,diameter}=closeView(id,t,ar)
      const range=radii[id]*Math.hypot(1,1/(diameter*halfH))
      q=flyby(id,t,ar)
      centre=screen(x,y,1,ar).setLength(range).sub(barnardPosition(id).applyQuaternion(q))
    }
    for(const id of barnardIds){
      const p=centre.clone().add(barnardPosition(id).applyQuaternion(q))
      if(p.z>=0)continue
      const km=p.length(),d=discAtRange(id,km)
      const v={id,x:p.x/(projected(p)*ar),y:p.y/projected(p),d:d*lens(d,ar),
        depth:depthAt(km),flux:id==='barnard'?1:smooth(.000018,.00124,d),light:direction(id,q)}
      if(v.flux>0&&onscreen(v,ar))list.push(v)
    }
  }
  return {list,system}
}
