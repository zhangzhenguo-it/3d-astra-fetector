// Spatial pull-back for the end of the survey. Keep the eccentricity and
// opposing barycentric motion. Radii, the AB scale and the outer scale are
// deliberately independent to make a 12,200 AU hierarchy visible at once.
import {binary,eccentricAnomaly,stars,centauriKeys,type StarId} from './centauri.ts'
import {clamp,halfH,mix,pulse,smooth,track,V,type Track} from './math.ts'

const initial=eccentricAnomaly(binary.phase,binary.e)
const phase0=Math.atan2(Math.sqrt(1-binary.e**2)*Math.sin(initial),Math.cos(initial)-binary.e)
const radius0=1-binary.e*Math.cos(initial)
const fraction=stars.toliman.mass/(stars.rigil.mass+stars.toliman.mass)
const pull:Track=[
  // seconds into the reveal, barycentre x/y, lens magnification, roll, orbital time
  [0,-.015,.018,1.51,-.43,-.078],
  [7,-.032,.054,1.25,-.285,-.061],
  [13,.082,.081,1.047,-.068,-.018],
  [20,.119,.076,1,.186,.025],
  [26,.114,.05,.955,.36,.053],
  [31,.054,.026,.791,.475,.087],
  [34,.017,.012,.432,.507,.099],
  [38,-.036,.016,.094,.515,.104],
  [43,-.068,.026,.012,.536,.107],
  [50,-.097,.035,.0008,.54,.109],
  [63,-.15,.057,.000035,.54,.111]
]
export function trinity(t:number,aspect:number){
  const age=t-centauriKeys.triad
  const [cx,cy,zoom,roll,elapsed]=track(age,pull)
  const portrait=smooth(1.28,.69,aspect)
  const width=Math.min(aspect,1.95)
  const E=eccentricAnomaly(binary.phase+elapsed,binary.e)
  const a=width*.379/radius0
  const size=Math.min(1,aspect/1.06)
  const centreX=(cx-.108*portrait)*width
  // Ease the orbital plane below Astra as it banks across the field,
  // then return to the departure axis for the interstellar dolly.
  const centreY=cy+portrait*.089-.09*pulse(6,16.8,31,39,age)
  const cos=Math.cos(roll),sin=Math.sin(roll)
  const separation=(anomaly:number)=>{
    const x=a*(Math.cos(anomaly)-binary.e)
    const y=a*Math.sqrt(1-binary.e**2)*Math.sin(anomaly)
    const u=x*Math.cos(phase0)+y*Math.sin(phase0)
    const v=y*Math.cos(phase0)-x*Math.sin(phase0)
    return V(cos*u-.48*sin*v,sin*u+.48*cos*v,.877*v)
  }
  // The orbit lines and the photospheres use one world coordinate system,
  // including their depth. The lens recedes on an optical axis through AB.
  const focus=7400
  const project=(x:number,y:number,z:number)=>{
    const depth=focus*(1-.53*z*zoom)
    return V((centreX+x*zoom)*2*halfH*focus,(centreY+y*zoom)*2*halfH*focus,-depth)
  }
  const at=(id:StarId,anomaly=E)=>{
    if(id==='proxima'){
      const theta=roll*.74+.12
      const h=mix(.451,.19,portrait)
      return project(-width*h*Math.cos(theta),mix(-.146,-.353,portrait)-.078*Math.sin(theta),.21*Math.sin(theta+.46))
    }
    const axis=separation(anomaly).multiplyScalar(id==='rigil'?-fraction:1-fraction)
    return project(axis.x,axis.y,axis.z)
  }
  const star=(id:StarId)=>{
    const p=at(id)
    const d=(id==='proxima'?.142:.344*stars[id].radius/stars.rigil.radius)*zoom*size
    const r=d*halfH*focus
    return {x:p.x/(-p.z*2*halfH*aspect),y:p.y/(-p.z*2*halfH),
      d:r/(halfH*Math.sqrt(Math.max(1,p.lengthSq()-r*r))),depth:p.length(),position:p}
  }
  return {rigil:star('rigil'),toliman:star('toliman'),proxima:star('proxima'),at,
    lines:pulse(5,11,29,35,age),zoom,entrance:smooth(0,8,age),
    third:smooth(5.7,16.8,age),fade:clamp(1-smooth(45,58,age),0,1)}
}
