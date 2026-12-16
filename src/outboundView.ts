import {Matrix4,Quaternion,type Vector3} from 'three'
import {farewell,periapsis} from './galactic.ts'
import {clamp,mix,pulse,rad,screen,smooth,track,V,type Track} from './math.ts'
import {andromeda,diskToCentre,lastLight,outboundEye} from './outbound.ts'

const up=V(0,1,0),forward=V(0,0,-1)
const next=andromeda.clone().applyQuaternion(diskToCentre)
const optics:Track=[
  // Focal length, offset of the center on the sensor and bank.
  [1105,1.11,.11,.044,-1],[1116,1.04,.13,.017,-6],[1127,.917,.089,.005,-11],
  [1136,.797,.046,.002,-8],[periapsis,.788,.023,.007,2],[1149,.842,-.012,.017,13],
  [1158,.974,-.103,.046,18],[1169,1.17,-.14,.106,8],[1183,1.091,-.119,.117,-4],
  [1197,.88,.003,.061,-11],[1208,.73,.098,.026,-6],[1220,.83,.132,.039,1],
  [1231,.791,.172,.102,9],[1245,.73,.196,.147,15],[1259,.782,.112,.084,12],
  [1275,.906,.051,-.029,10],[1282,1.035,.047,-.075,8],[1292,1.183,.042,-.061,-2],
  [1304,1.431,.045,-.031,-15],[1316,1.42,.079,.047,-25],[farewell.turn,.928,.148,.098,-19],
  [1337,.809,0,.058,-9],[farewell.aligned,1.39,.14,.109,0],
  [1348,1.952,.161,.126,0],[1356,2.03,.161,.126,0]
]
function aim(eye:Vector3,target:Vector3,roll:number,x:number,y:number,ar:number,zoom:number){
  const ray=screen(x/zoom,y/zoom,1,ar).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye,target,up))
    .multiply(new Quaternion().setFromAxisAngle(forward,roll*rad))
    .multiply(new Quaternion().setFromUnitVectors(ray,forward))
}
export function outboundView(t:number,ar:number,height:number){
  const eye=outboundEye(t)
  const [glass,x,y,bank]=track(t,optics)
  const portrait=smooth(1.35,.55,ar),low=smooth(790,375,height)
  const fit=Math.min(1,ar/mix(1.12,1.66,pulse(1200,1265,1276,1296,t)))
  const turn=smooth(farewell.turn,farewell.aligned,t)
  const room=1-.17*low*pulse(1105,1119,1136,1158,t)
  const zoom=glass*mix(fit,1-.43*portrait,turn)*(1-.07*low)*room
  const lift=pulse(1162,1184,1291,1315,t)*(1-.67*smooth(.78,1.12,ar)*smooth(1276,1291,t))
  const rise=(portrait*clamp(117/height,.09,.18)+.061*low)*
    (.84*pulse(1102,1114,1127,1139,t)+lift+.75*pulse(1330,1339,1346,1351,t))
  // Centre the whole disk between the side edges of a portrait frame.
  const vista=smooth(1.39,1.12,ar)*pulse(1275,1290,1304,1319,t)
  const sx=x*(1-.33*portrait*(1-turn))*(1-.86*low*pulse(1102,1110,1127,1136,t))*(1-.93*vista)
  const camera=aim(eye,V(),bank,sx,y,ar,zoom)
  if(turn>0)camera.slerp(aim(eye,next,bank,sx,y,ar,zoom),turn)
  return {eye,camera,zoom,rise}
}

// +Z is the antenna, -Z the nozzle. The camera follows the tangent
// through the burn, ends up ahead of the craft looking back and finally
// lets it pass outside the disk. Distance, not mesh scale, sets its size.
const rig:Track=[
  [1105,-.319,.149,114,3,211,6],[1115,-.248,.112,64,7,175,11],
  [1123,-.184,.069,31,12,144,2],[1130,-.133,.045,24,11,119,-17],
  [1136,-.078,.018,39,6,106,-29],[periapsis,.014,-.006,66,3,90,-39],
  [1147,.117,-.048,77,-5,68,-34],[1154,.221,.018,51,-10,44,-18],
  [1164,.198,.103,32,-9,18,-3],[1175,.246,.149,58,-5,8,8],
  [1186,.29,.168,114,8,-12,12],[1196,.219,.124,177,13,-32,3],
  [1208,-.127,.087,136,4,-37,-9],[1219,-.261,.162,88,-5,-12,-13],
  [1231,-.272,.14,54,-8,16,-2],[1246,-.217,.099,38,3,29,9],
  [1260,-.268,.142,67,9,12,14],[1274,-.307,.21,128,8,-9,7],
  [1288,-.351,.242,233,-1,-22,-4],[1303,-.326,.173,269,-8,-17,-9],
  [1315,-.216,.043,141,-12,6,-6],[1325,-.176,-.02,52,-7,38,4],
  [farewell.turn,-.183,-.024,28,-3,59,11],[1337,-.122,.053,22,1,105,17],
  [1340,-.128,.087,26,6,145,12],[farewell.aligned,-.183,.044,33,8,162,6],
  [farewell.burn,-.18,.027,35,7,164,3],[1345.3,-.134,.016,71,6,166,2],
  [1347,-.07,.021,224,6,168,1],[1349,-.021,.039,838,6,169,0],
  [1351,.016,.053,2490,5,170,0],[1353,.049,.066,7910,5,171,0],
  [farewell.gone,.091,.088,33000,5,172,0],[1360,.125,.104,89000,5,172,0]
].map(([t,x,y,z,...angles])=>[t,x,y,Math.log(z),...angles])

export function outboundFraming(t:number,ar:number,height:number){
  const [x,y,d,pitch,yaw,bank]=track(t,rig)
  const portrait=smooth(1.26,.5,ar),low=smooth(820,388,height)
  const hero=pulse(1104,1117,1130,1141,t)+pulse(1163,1175,1294,1314,t)+pulse(1328,1337,1345,1350,t)
  const lift=(.142*portrait+.107*low)*hero+.124*low*(1-portrait)*pulse(1102,1113,1126,1138,t)
  const scale=1+.24*low*pulse(1104,1116,1127,1139,t)+portrait*(1.03+.39*hero-1.39*pulse(1271,1289,1309,1321,t))
  return {x:x*(1-.19*portrait)-.098*portrait*pulse(1262,1284,1312,1322,t),y:y+lift*(1-1.87*y),z:Math.exp(d)*scale,
    rx:pitch*rad,ry:(yaw+12600)*rad,rz:bank*rad}
}
export function propulsion(t:number){
  const burn=pulse(periapsis-5,periapsis-1,periapsis+3,periapsis+10,t)
  const departure=pulse(farewell.burn-1.4,farewell.burn+.36,1347,1354,t)
  const thrust=.27*pulse(1107,1117,1123,1133,t)+1.36*burn+
    .24*pulse(1150,1166,1182,1207,t)+.11*pulse(1217,1234,1256,1270,t)+1.21*departure
  const coast=pulse(1135,1146,1168,1192,t)+.53*pulse(1192,1208,1232,1263,t)
  const beacon=smooth(1345.9,1349.6,t)*lastLight(t)
  return {thrust,burn,departure,coast,beacon}
}
