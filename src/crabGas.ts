import * as T from 'three'
import {jetSections} from './crabData'
import {compact} from './files'
import {mix,rng,TAU,track} from './math'
import {strip} from './nebula'

function attributes(g:T.InstancedBufferGeometry,fields:Record<string,number[]>){
  for(const [key,data] of Object.entries(fields))g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
  g.instanceCount=Object.values(fields)[0].length/4
  return g
}

// Broken, correlated arcs. The first family is anchored to the variable
// inner shock. Outer families are born there and propagate independently.
export function wisps(){
  const random=rng(53121)
  const strands={arc:[] as number[],seed:[] as number[]}
  const glow={arc:[] as number[],seed:[] as number[]}
  const layers=compact?7:13
  for(let i=-1;i<7;i++){
    const inner=i===-1
    const sections=inner?29:16
    for(let j=0;j<sections;j++){
      const theta=(j+random()*.47)/sections*TAU+2.39996*i
      const extent=(.62+.89*random())*TAU/sections
      const width=inner?.009+random()*.029:.029+random()*.056
      const strength=(.35+.85*random())*(inner?1.44:1)*(random()<.16?.35:1)
      const seed0=random()*TAU
      for(let k=0;k<layers;k++){
        // Generate once in the original order. Keep the core and all
        // strands at full resolution. Only the broad halo is separate.
        const {arc,seed}=k===0?glow:strands
        arc.push(theta+extent*random()*.29,extent*(k<2?1.32:.37+random()*.74),i,seed0)
        const offset=k<2?0:random()-.5
        const size=width*(k===0?3.7:k===1?1.17:.058+.295*random())
        seed.push(size,offset*width*1.73,k===0?.116:strength*(k===1?.38:1.09/layers*2.95),random())
      }
    }
  }
  return [strands,glow].map(fields=>attributes(strip(compact?34:56),fields))
}

// Cross sections come from NASA's X-ray print. Give the two poles
// independent corkscrews, an unstable spine and a diffuse outer sheath.
export function jet(sign:number){
  const g=strip(compact?144:252),seed=[],random=rng(861+sign)
  const pos=g.getAttribute('position'),row=[]
  const samples=jetSections[sign>0?1:0].map(([y,x,z,w])=>[Math.abs(y),x,z,w])
  const length=samples.at(-1)![0]
  for(let i=0;i<pos.count;i++){
    const y=(pos.getY(i)*.5+.5)*length
    const [x,z,w]=track(y,samples)
    row.push(x,sign*y,z,w)
  }
  g.setAttribute('centre',new T.Float32BufferAttribute(row,4))
  const n=compact?54:106
  seed.push(0,0,0,0,0,0,0,1)
  for(let i=0;i<n;i++)seed.push(random()*TAU,random()**.71,(random()-.54)*2.74,2+random())
  return attributes(g,{seed})
}

// The field lines have two footpoints on a rotating sphere. A faint
// minority opens out into the two radiation funnels at the polar caps.
export function magneticLoops(){
  const g=strip(compact?64:104),seed=[],random=rng(196811)
  const count=compact?67:129
  for(let i=0;i<count;i++){
    const a=random()*TAU,r=1.19+12.8*random()**2.35
    const width=.0037+.016*random()
    const jmax=2+Math.floor(4*random())
    for(let j=0;j<jmax;j++){
      seed.push(a+(random()-.5)*.071,r*(1+.09*random()),width*(.28+random()*.96),random())
    }
  }
  return attributes(g,{seed})
}

// Cross sections of each beam swept through its recent longitudes. The
// broad ribbons overlap, with finer strands embedded in the same funnel.
export function polarArcs(){
  const seed=[],random=rng(5371),layers=compact?12:19
  for(const sign of [-1,1]){
    for(let i=0;i<layers;i++){
      const r=1.12*Math.exp(2.09*(i+.5)/layers)
      seed.push(sign*r,(random()-.5)*.038,2.9/layers,random())
    }
    for(let i=0;i<layers*2;i++){
      const r=1.17*Math.exp(random()*1.93)
      seed.push(sign*r,(random()-.5)*.124,.004+random()*.017,random())
    }
  }
  return attributes(strip(compact?50:82),{seed})
}

// Plasma in the far wind travels away from the star in narrow packets.
// A correlated birth phase gathers individual particles into wavelets.
export function stream(){
  const g=strip(1),random=rng(1954),seed=[],group=[]
  const n=compact?670:1210
  for(let i=0;i<n;i++){
    const theta=TAU*random(),latitude=mix(.075,.32,random())*(random()-.5)
    const age=random(),speed=.63+random()*.37
    for(let j=0;j<15;j++){
      group.push(theta+(random()-.5)*.225,latitude+(random()-.5)*.12,age+.021*random(),speed)
      seed.push(.00081+.0014*random(),.0025+random()*.012,random(),random())
    }
  }
  return attributes(g,{seed,group})
}
