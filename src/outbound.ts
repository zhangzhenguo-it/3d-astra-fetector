import {Matrix4,Quaternion} from 'three'
import {centreLY} from './astrometry.ts'
import {auPerLy,farewell,periapsis,rgAU} from './galactic.ts'
import {clamp,mix,rad,smooth,track,V,type Track} from './math.ts'

// Patched conics, in the same local axes as the last S-star orbit.
// A tangential impulse at the common apsis opens the outbound branch.
// The shape is illustrative. The time coordinate is film time, never
// a claim about the actual velocity of a probe in the strong field.
export const periRG=13.6
const bound=.93,free=1.10
const tangent=V(.039,-.674,.738).normalize()
const radial=V(-1,.014,0)
radial.addScaledVector(tangent,-radial.dot(tangent)).normalize()
function position(nu:number){
  return radial.clone().multiplyScalar(Math.cos(nu)).addScaledVector(tangent,Math.sin(nu))
}
const sweep:Track=[
  [1103,-102],[1114,-90],[1124,-68],[1133,-38],[periapsis,0],
  [1149,48],[1156,89],[1161,111],[1165,124]
]
const conic=(f:number,e:number)=>periRG*(1+e)/(1+e*Math.cos(f))
const edge=124*rad,first=conic(edge,free)
const edgeRate=free*Math.sin(edge)/(1+free*Math.cos(edge))*2.9*rad
const ly=rgAU/auPerLy
// Resolve the escape in log distance. Match d(log r)/dt and hence
// the angular rate at the last anomaly knot. All subsequent distances
// are in light-years, including the eye used for the external view.
const departure:Track=[
  [1165,first*ly],[1170,191*ly],[1175,619*ly],
  [1183,224/auPerLy],[1192,3750/auPerLy],[1202,1.26],[1210,10.5],
  [1220,105],[1230,811],[1240,4320],[1249,11650],
  [1262,29000],[1275,62500],[1282,97900],[1292,157000],[1304,204000],
  [1316,274000],[1333,478000],[1345,553000]
].map(([t,r])=>[t,Math.log(r)])
export function outboundOrbit(t:number){
  if(t<=1165){
    const f=track(t,sweep,{end:[2.9]})[0]*rad
    return {radius:conic(f,t<periapsis?bound:free)*ly,axis:position(f)}
  }
  const radius=Math.exp(track(t,departure,{start:[edgeRate]})[0])
  const f=Math.acos(clamp(((1+free)*periRG*ly/radius-1)/free,-1,1))
  return {radius,axis:position(f)}
}

// Align the large disk with the measured-looking local model's midplane
// (see diskFrame in centreNucleus). The longitude of the exit is a choice
// of route. +X points from the Sun to the center, +Z to Galactic north.
const pole=V(-.158,1,.054).normalize()
const exit=position(Math.acos(-1/free))
const azimuth=-104*rad
const x=exit.clone().addScaledVector(pole,-exit.dot(pole)).normalize().applyAxisAngle(pole,-azimuth)
const y=pole.clone().cross(x)
export const diskToCentre=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,pole))
export const centreToDisk=diskToCentre.clone().invert()
function ray(l:number,b:number){
  return V(Math.cos(l)*Math.cos(b),Math.sin(l)*Math.cos(b),Math.sin(b))
}
export const diskRadius=50000
export const andromedaLY=2500000
export const andromeda=ray(121.174322*rad,-21.573311*rad).multiplyScalar(andromedaLY).sub(V(centreLY,0,0))
const bearing:Track=[
  [1198,-104,Math.asin(exit.dot(pole))/rad],[1226,-103,-14],[1244,-100,-17],
  [1258,-93,-22],[1272,-87,-33],[1284,-80,-53],[1294,-74,-66],
  [1304,-68,-71],[1317,-64,-64],[1333,-65,-56.4],[1345,-64.6,-56.5]
]
export function outboundEye(t:number){
  const {axis,radius}=outboundOrbit(t)
  if(t>1198){
    const [a,b]=track(t,bearing)
    axis.lerp(ray(a*rad,b*rad).applyQuaternion(diskToCentre),smooth(1198,1213,t)).normalize()
  }
  return axis.multiplyScalar(radius)
}
export function outboundRange(t:number,incomingAU:number){
  const u=smooth(1105,1114,t)
  return u>0?mix(incomingAU,outboundOrbit(t).radius*auPerLy,u):incomingAU
}

// Same optical envelope for the solid body, exhaust and its sub-pixel
// image. The camera has already stopped following when the light dies.
export function lastLight(t:number){
  return smooth(farewell.gone,farewell.gone-5,t)
}
