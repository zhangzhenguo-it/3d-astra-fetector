// An illustrative population in the dense head of Pillar 2. These are
// local offsets from the star we just visited, in the same STScI frame.
// They are independent of the camera and of the M16 survey headcount.
import {CatmullRomCurve3,type Vector3} from 'three'
import {modelAU,proto} from './eagle.ts'
import {V,rad,rng,TAU} from './math.ts'

// Three interlaced strands and the smaller tendrils which feed them.
// Author them in a frame tilted along the crown, then return world points.
const az=118*rad,el=15*rad
const depth=V(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az))
const right=V(Math.cos(az),0,-Math.sin(az)),up=depth.clone().cross(right)
const position=(x:number,y:number,z:number)=>right.clone().multiplyScalar(x)
  .addScaledVector(up,y).addScaledVector(depth,z)
function filament(width:number,...knots:number[][]){
  return {width,curve:new CatmullRomCurve3(knots.map(([x,y,z])=>position(x,y,z)))}
}
export const filaments=[
  filament(.112,[-1.95,-.67,.47],[-1.06,-.28,.23],[-.66,-.35,.1],[-.35,-.19,.06],
    [0,0,0],[.28,.09,-.17],[.59,.36,-.21],[.92,.34,-.09],[1.46,.77,.09]),
  filament(.084,[-1.76,.89,-.16],[-1.12,.64,-.38],[-.64,.39,-.54],[-.23,.26,-.78],
    [.36,-.14,-.47],[.78,-.26,-.13],[1.24,-.63,.35],[1.91,-.58,.62]),
  filament(.091,[-.92,-1.16,-.46],[-.68,-.72,-.66],[-.26,-.52,-.31],[.16,-.36,.13],
    [.54,-.15,.43],[.83,.25,.58],[1.24,.37,.98]),
  filament(.061,[-1.51,.46,.93],[-.8,.17,.71],[-.46,.18,.36],[-.28,-.02,.19],[-.21,-.2,.04]),
  filament(.043,[-.36,-.28,.12],[-.67,-.17,.38],[-1.27,-.18,.66],[-1.63,-.42,.83]),
  filament(.057,[-1.34,.87,.39],[-.69,.46,.21],[-.4,.35,.13],[-.13,.42,-.16],[.47,1.13,-.54]),
  filament(.044,[.07,-1.16,.28],[.04,-.81,.37],[.2,-.42,.07],[.26,-.26,-.07],[.35,-.16,-.48]),
  filament(.053,[.44,.25,-.18],[.73,.13,.03],[1.01,-.12,.18],[1.27,-.16,.37],[1.7,-.37,.53]),
  filament(.037,[.15,.87,.29],[.18,.53,.33],[.42,.24,.17],[.57,.35,-.12]),
  filament(.042,[.55,-.22,.27],[.42,-.48,.59],[.44,-.71,.77],[.92,-1.32,.95])
]

export type Embryo={
  offset:Vector3,root:Vector3,pole:Vector3,radius:number,phase:number,
  spin:number,power:number,burial:number,jet:number
}

export function protostars(density:Uint8Array){
  const random=rng(195612),sources:Embryo[]=[]
  const spread=()=>random()+random()+random()-1.5
  const toCell=(a:number,low:number)=>Math.floor(4*(a-low))
  // The mesh is sampled at quarter-unit intervals. Keep a guard band
  // between even the outer rim of each disk and the exposed surface.
  function interior(local:Vector3){
    const {x,y,z}=local.clone().add(proto)
    const i=toCell(x,-26)+208*(toCell(y,-31)+320*toCell(z,-30))
    return density[2*i]<99
  }
  // An opening around the centre lets us follow the same hot core
  // through the whole retreat. Keep the nearest layer out of the exit.
  function clear(p:Vector3,r:number){
    const h=p.dot(depth)
    const offAxis=Math.sqrt(Math.max(0,p.lengthSq()-h*h))
    if(offAxis<.104+1.74*r+.46*Math.max(0,h))return false
    if(Math.abs(h)>1.18||p.length()>1.69||!interior(p))return false
    return sources.every(a=>a.offset.distanceTo(p)>.047+1.64*(a.radius+r))
  }
  // A few wide, independently tilted disks anchor the busy foreground.
  // More distant, veiled objects break the filaments into smaller knots.
  for(const [count,min,width] of [[16,134,68],[46,71,69],[104,24,53]]){
    for(let done=0,n=0;done<count&&n<1800;n++){
      const {curve}=filaments[n%filaments.length]
      const u=.03+.94*random()
      const root=curve.getPoint(u)
      const scale=.041+.18*random()
      const offset=root.clone().addScaledVector(V(spread(),spread(),spread()),scale)
      const radius=(min+width*random())/modelAU
      if(!clear(offset,radius))continue
      const angle=TAU*random()
      const cos=done%6===2?.035+.12*random():.24+.73*random()
      const sin=Math.sqrt(1-cos*cos)
      const pole=position(Math.cos(angle)*sin,Math.sin(angle)*sin,cos)
      const burial=done%7===3?.85+.15*random():.08+.69*random()**1.54
      const jet=done%5===2&&min>40?.62+.38*random():0
      const power=(.48+.77*random())*(min>100?1.29:min>50?.94:.71)
      sources.push({offset,root,pole,radius,phase:random()*TAU,
        spin:(random()<.5?-1:1)*(.047+.112*random()),power,burial,jet})
      done++
    }
  }
  return sources
}

// A local field for both the obscuring column and the light scattered
// from the dust. The fragment and vertex programs sample the same medium.
export const fieldSize=112
export async function cloudField(sources:Embryo[],preload:boolean){
  let start=performance.now()
  const n=fieldSize,data=new Uint8Array(n*n*n*4)
  const k=n/4
  function deposit(p:Vector3,r:number,mass:number,amber:number,blue:number,veil:number){
    const a=(p.x+2)*k-.5,b=(p.y+2)*k-.5,c=(p.z+2)*k-.5
    const span=r*k,scale=1/(span*span)
    const xl=Math.max(0,Math.ceil(a-span)),xh=Math.min(n-1,a+span)
    const yl=Math.max(0,Math.ceil(b-span)),yh=Math.min(n-1,b+span)
    const zl=Math.max(0,Math.ceil(c-span)),zh=Math.min(n-1,c+span)
    for(let z=zl;z<=zh;z++)for(let y=yl;y<=yh;y++){
      const d=(y-b)**2+(z-c)**2
      let i=4*(xl+n*(y+n*z))
      for(let x=xl;x<=xh;x++,i+=4){
        const q=1-scale*(d+(x-a)**2)
        if(q<=0)continue
        const w=q*q*q
        data[i]=Math.min(255,data[i]+Math.round(w*mass))
        data[i+1]=Math.min(255,data[i+1]+Math.round(w*amber))
        data[i+2]=Math.min(255,data[i+2]+Math.round(w*blue))
        data[i+3]=Math.min(255,data[i+3]+Math.round(w*veil))
      }
    }
  }
  const point=V()
  for(const [i,{curve,width}] of filaments.entries()){
    const slices=Math.ceil(curve.getLength()/.029)
    for(let j=0;j<=slices;j++){
      const u=j/slices
      if(preload&&j%12===0&&performance.now()-start>2){
        await new Promise(requestAnimationFrame)
        start=performance.now()
      }
      curve.getPointAt(u,point)
      const widthAt=width*(1+.17*Math.sin(u*14+i)+.18*Math.sin(u*33+i*3))
      deposit(point,.086+widthAt*1.6,27,0,1,32)
      deposit(point,.27+widthAt*2.2,4,1,2.3,0)
    }
  }
  for(const a of sources){
    if(preload&&performance.now()-start>2){
      await new Promise(requestAnimationFrame)
      start=performance.now()
    }
    const {offset,root,burial,power,radius,pole}=a
    const r=radius*3.9+.052
    const steps=Math.ceil(root.distanceTo(offset)/.028)
    for(let j=0;j<steps;j++)deposit(point.lerpVectors(root,offset,j/steps),.092,34,6,0,23)
    deposit(offset,r,131*burial,156*power,11,107*burial)
    deposit(offset,r*2.34,0,39*power,12,0)
    for(const s of [-1,1]){
      point.copy(offset).addScaledVector(pole,r*.76*s)
      deposit(point,1.05*r,0,4,72*power*(1-burial),0)
    }
  }
  deposit(V(),.45,0,154,46,0)
  return data
}
