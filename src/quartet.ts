import {stellarKeyTime} from './stellarClock.ts'
// One inclined plane in perspective for the last survey shot. The outer
// planet sets the unit of length and the duration of the time lapse.
import {barnardPlanets,barnardPosition,barnardStops,type BarnardTarget,type BarnardWorld} from './barnard.ts'
import {AU} from './astrometry.ts'
import {halfH,pulse,smooth,track,V,type Track} from './math.ts'

const outer=barnardPlanets.barnardE
const pull:Track=[
  // Seconds, framing x/y, scale, roll and inclination from face-on.
  [0,.16,.043,1.37,-.445,.82],[6,.087,.078,1.091,-.306,.94],
  [11,.024,.076,.937,-.193,.832],[17,-.032,.03,.959,-.062,.975],
  [23,-.027,-.018,1.014,.081,.973],[28,.021,-.017,1.008,.181,.921],
  [31,.054,-.024,.966,.233,.906],[35,.11,-.036,.614,.305,.887],
  [40,.134,.024,.131,.388,.83],[46,.162,.084,.008,.46,.81],
  [51,.194,.138,.00013,.484,.802],[56,.197,.14,.00001,.488,.8]
]
// Integrate the smooth acceleration analytically. Once the camera has
// cleared the outer world, all angular velocities have a constant ratio.
export function quartetDay(age:number){
  const ramp=smoothRamp(age-3,7)
  return outer.days*(ramp-smoothRamp(age-35,10))/(31-6.5)
}
function smoothRamp(x:number,span:number){
  if(x<=0)return 0
  if(x>=span)return x-span*.5
  const u=x/span
  return span*u*u*u*(1-.5*u)
}
export function quartet(t:number,ar:number){
  const age=stellarKeyTime(t)-barnardStops.quartet
  const [cx,cy,zoom,roll,tilt]=track(age,pull)
  const day=quartetDay(age)
  const portrait=smooth(1.23,.61,ar)
  const focus=7600,unit=focus*2*halfH
  const width=Math.min(.511,ar*.388)
  const lift=.027*(1-portrait)*pulse(15,23,31,38,age)
  const centre=V(cx*width,cy+.058*portrait+lift,-1/(2*halfH)).multiplyScalar(unit)
  const axis=width*unit*zoom
  const X=V(Math.cos(roll),Math.sin(roll),0)
  const Y=V(-X.y*Math.cos(tilt),X.x*Math.cos(tilt),-Math.sin(tilt))
  const at=(id:BarnardWorld,angle:number)=>{
    const r=barnardPlanets[id].axis/outer.axis*axis
    return centre.clone().addScaledVector(X,r*Math.cos(angle)).addScaledVector(Y,r*Math.sin(angle))
  }
  const body=(id:BarnardTarget)=>{
    const offset=barnardPosition(id,day).multiplyScalar(axis/(outer.axis*AU))
    const p=centre.clone().addScaledVector(X,offset.x).addScaledVector(Y,offset.y)
    // Enlarge the stellar and planetary radii separately. Preserve the
    // radii ratios between the four illustrative planetary models.
    const radius=axis*(id==='barnard'?.143:.031*barnardPlanets[id].modelRadius/4500)
    return {id,position:p,x:-p.x/(p.z*2*halfH*ar),y:-p.y/(p.z*2*halfH),
      d:radius/(halfH*Math.sqrt(p.lengthSq()-radius*radius)),depth:p.length(),
      light:centre.clone().sub(p).normalize(),flux:1-smooth(id==='barnard'?48:38,id==='barnard'?55:44,age)}
  }
  return {body,at,day,zoom,centre,axis,X,Y,entrance:smooth(0,8.6,age),
    lines:pulse(4.4,10.2,32.3,38.6,age)}
}
