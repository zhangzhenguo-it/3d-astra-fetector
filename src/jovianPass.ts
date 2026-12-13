import { Euler } from 'three'
import { V, halfH, rad, screen, track, smooth, pulse, mix, clamp, type Track } from './math.ts'
import { redSpot } from './jovianWind.ts'
import { lightDir, type ephemeris } from './orbits.ts'

type Pose=ReturnType<typeof ephemeris>
export const flattening=.936,registration=.132
const axis=V(0,1,0)

// A planetocentric observation on Three's oblate sphere. The same point
// stays at the focus of the lens as the camera comes around the limb.
export function cloudPoint(pose:Pose,dx=0,dy=0){
  const phi=rad*(redSpot.lon+dx*redSpot.a-360*registration)
  const lat=Math.atan(Math.tan(rad*(redSpot.lat+dy*redSpot.b))/flattening)
  return V(-Math.cos(phi)*Math.cos(lat),flattening*Math.sin(lat),Math.sin(phi)*Math.cos(lat))
    .applyAxisAngle(axis,pose.spin*rad)
    .applyEuler(new Euler(pose.tilt*rad,0,pose.roll*rad,'ZXY'))
}

// Framing, range to the cloud tops in equatorial radii, attitude, Sun.
// Approach from the west, bank to follow the collar, regain the outbound
// range before the navigation clock takes over on the transfer to Io.
const pass:Track=[
  [232,-.126,-.098,3.13,-43,-6,-1,-55,14],
  [234.7,-.072,.009,1.96,-33,-11,-5,-50,18],
  [236.65,-.047,.064,1.04,-21,-15,-9,-47,20],
  [238.3,-.036,.09,.613,-11,-18,-12,-46,19],
  [239.95,-.06,.088,.422,-3,-19,-13,-47,15],
  [241.55,-.056,.07,.366,6,-23,-10,-48,12],
  [242.99,-.031,.071,.41,13,-26,-6,-49,9],
  [244.15,.014,.099,.565,19,-24,-5,-47,8],
  [245.47,.092,.121,.942,21,-20,-11,-41,11],
  [246.6,.174,.121,1.13,18,-17,-15,-45,13],
  [248.2,.264,.079,1.49,21,-13,-17,-59,18],
  [250,.28,.025,2,27,-9,-18,-74,21]
]

export function stormPass(base:Pose,cue:number,ar:number,height:number){
  const follow=pulse(232,237.3,244.97,249.8,cue)
  if(!follow)return base
  const width=ar*height
  const stacked=width<=690&&ar<=1||width<=560&&height>=445
  const narrow=smooth(1.44,.85,ar)
  const tight=stacked?0:smooth(1220,715,width)
  const [fx,fy,range,spin,tilt,roll,az,el]=track(cue,pass)
  const close=pulse(234.2,238.45,243.51,246.49,cue)
  const pose={
    ...base,spin:mix(base.spin,spin,follow),tilt:mix(base.tilt,tilt,follow),
    roll:mix(base.roll,roll,follow),light:base.light.clone().lerp(lightDir(az,el),follow).normalize()
  }
  const originalRange=Math.hypot(1,1/(halfH*base.diameter))
  const original=screen(base.x,base.y,1,ar).setLength(originalRange).add(cloudPoint(base))
  const top=72,bottom=height-Math.max(100,.136*height)-clamp(.53*width,183,217)-80
  const open=Math.max(108,bottom-top)
  const portraitY=.5-(top+bottom)/height*.5
  const targetX=stacked?fx*.39:fx-tight*.073
  const targetY=stacked?portraitY+(fy-.075)*.53:fy+.083*narrow+.043*tight
  const x=mix(original.x/(-original.z*2*halfH*ar),targetX,follow)
  const y=mix(original.y/(-original.z*2*halfH),targetY,follow)
  const fit=stacked?Math.max(1,1.09/ar,.68*height/open):Math.max(1,(1.38+tight*.25)/ar,1+.24*tight)
  const pivot=cloudPoint(pose)
  const ray=screen(x,y,1,ar)
  // Solve intersection with the desired orbital radius. This keeps the
  // trajectory continuous, including on narrow screens at both joins.
  const a=ray.lengthSq(),b=ray.dot(pivot)
  const z0=(b+Math.sqrt(b*b+a*(originalRange**2-pivot.lengthSq())))/a
  const z=Math.exp(mix(Math.log(z0),Math.log(range*fit),close))
  const centre=ray.multiplyScalar(z).sub(pivot)
  pose.x=centre.x/(-centre.z*2*ar*halfH)
  pose.y=centre.y/(-centre.z*2*halfH)
  pose.diameter=1/(halfH*Math.sqrt(centre.lengthSq()-1))
  return pose
}

const escort:Track=[
  [234,-.238,.051],[236.7,-.338,.161],[238.4,-.379,.195],
  [241.2,-.365,.134],[243.2,-.335,-.012],[244.7,-.256,-.102],
  [246.1,-.099,-.133],[248,.114,-.104],[250,.211,-.13]
]
// Track the probe past the western wake. In portrait it crosses below
// the storm, in the gap above the telemetry.
export function probePass(cue:number,ar:number,rig:{x:number,y:number,z:number}){
  const u=pulse(234.25,237.85,246.85,249.84,cue)
  if(!u)return
  const portrait=smooth(1.36,.74,ar)
  const [x,y]=track(cue,escort)
  rig.x=mix(rig.x,x*(1-.35*portrait),u)
  rig.y=mix(rig.y,mix(y,-.03+.04*smooth(237,246.3,cue),portrait),u)
  rig.z*=1+u*(.48*portrait+.21*smooth(245.3,248,cue))
}

const transit:Track=[
  [234.47,-.54,.291],[236.75,-.343,.287],[238.55,-.216,.326],
  [240.84,-.077,.355],[242.55,.036,.348],[244.7,.139,.298],
  [246.85,.167,.228],[248.28,.184,.15],[250.05,.201,.094],[252.4,.232,.027]
]
export function ioPass(base:Pose,cue:number,ar:number){
  const s=pulse(234.47,237.65,248.44,252.38,cue)
  if(!s)return base
  const portrait=smooth(1.4,.84,ar)
  const [x,y]=track(cue,transit)
  return {...base,x:mix(base.x,x,s),y:mix(base.y,y+.024*portrait*smooth(247,244,cue),s),
    light:base.light.clone().lerp(lightDir(-47,14),s).normalize()}
}
