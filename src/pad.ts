import * as T from 'three'
import { Kit, emit, metal, type Point } from './workshop'
import { rng, smooth, TAU } from './math'
import type { Finish } from './finishes'

const steel=metal(0x535863,.76,.48)
const coal=metal(0x202833,.43,.57)
const yellow=metal(0xe0a134,.44,.41)
const red=metal(0xb34229,.27,.51)
const concrete=metal(0x7b7974,.05,.82)
const sodium=emit(5.3,2.6,.84)
const beacon=emit(4.9,.076,.009)
const tube=emit(2.28,2.6,2.96)

function tower(m:Finish){
  const k=new Kit(),random=rng(343)
  const W=3.46,Z=3.24,H=4.47
  k.box(coal,[1.45,29,-1.7],[2.84,72,2.94])
  k.box(steel,[1.475,28,-1.68],[2.68,71.99,3.16])
  for(const s of [-1,1]){
    for(const b of [-1,1]){
      k.box(steel,[s*W,28.82,b*Z],[.485,77.106,.44])
      k.box(coal,[s*W,28.82,b*Z+.282],[.584,77.106,.107])
      k.box(red,[s*W,65.12,b*Z],[.61,4.6,.49])
      k.orb(beacon,[s*W,67.759,b*Z],.182)
    }
  }
  for(let j=0;j<16;j++){
    const y=-4.42+j*H,dir=j%2===0?1:-1
    k.box(steel,[0,y,0],[7.234,.289,6.75])
    k.box(coal,[0,y-.223,0],[7.532,.21,6.974])
    k.box(yellow,[0,y+.136,3.412],[7.325,.086,.074])
    if(j%3!==0)k.box(sodium,[1.416,y-.421,1.598],[2.294,.112,.12])
    for(const side of [-1,1]){
      const a:Point=[side*W,y,-dir*Z],b:Point=[side*W,y+H,dir*Z]
      k.pipe(steel,a,b,.159)
      k.pipe(steel,[dir*W,y,side*Z],[-dir*W,y+H,side*Z],.145)
      k.pipe(coal,[side*W,y,dir*Z],[side*W,y+H,-dir*Z],.108)
      for(const hand of [.649,1.156]){
        k.box(steel,[0,y+hand,side*Z],[W*2,.047,.055])
        k.box(steel,[side*W,y+hand,0],[.047,.049,2*Z])
      }
      for(let i=0;i<7;i++){
        k.box(steel,[-W+i,y+.596,side*Z],[.045,1.19,.051])
        k.box(steel,[side*W,y+.596,-Z+i],[.051,1.19,.045])
      }
    }
    k.box(steel,[1.1,y+H*.5,1.28],[.933,H+.882,.113],[Math.PI*.231*dir,0,0])
    for(let i=0;i<12;i++)k.box(coal,[1.09,y+i*H/12,1.24+dir*(i-6)*.273],[1.115,.094,.466])
    if(j%4===0){
      k.box(steel,[-1.925,y+1.46,1.121],[1.86,2.728,2.724])
      k.box(tube,[-1.96,y+2.048,2.518],[1.431,.372,.078])
    }
    if(random()>.37){
      k.box(coal,[3.85,y+.89,3.406],[.83,.439,.257])
      k.box(sodium,[3.85,y+.89,3.559],[.61,.282,.089])
    }
  }
  for(let i=0;i<7;i++){
    const r=i%2?.21:.114,x=-2.976+i*.487
    k.cyl(i<4?m.frame:steel,[x,28.34,-1.854],r,74.1,r,12)
    k.wire(m.alloy,[[x,-4,-1.854],[x,-6,-1.854],[x+2,-7,-1.854],[21,-7,-1.854]],r,20)
    for(let j=0;j<7;j++)k.cyl(m.dark,[x,3.74+8.93*j,-1.854],r+.042,.315,r+.042,12)
  }
  // Hoist, warning mast and access ladder.
  k.box(steel,[0,67.129,0],[7.69,.658,7.103])
  k.cyl(coal,[.87,68.022,0],1.439,1.82)
  k.box(yellow,[-2.47,69.22,0],[11.77,.614,.75])
  k.box(yellow,[-2.47,70.71,0],[11.77,.192,.47])
  for(let i=0;i<11;i++)k.pipe(yellow,[i-7.945,69.37,0],[i-6.944,70.742,0],.103)
  k.box(steel,[2.73,69.283,0],[2.108,2.914,2.394])
  k.cyl(grayMetal,[3.028,73.434,2.82],.048,12.558,.284,12)
  k.orb(beacon,[3.028,79.882,2.82],.22)
  return k.build()
}
const grayMetal=metal(0x868584,.68,.32)
function serviceArm(m:Finish,len:number){
  const k=new Kit()
  for(const s of [-1,1]){
    for(const h of [-.5,.99])k.box(steel,[-len*.5,h,s*.86],[len,.171,.153])
    k.box(coal,[-len*.5,-.34,s*.86],[len,.184,.172])
    k.box(yellow,[-len*.5,1.578,s*.86],[len,.071,.053])
    for(let i=0;i<6;i++){
      k.pipe(steel,[-len*i/6,-.43,s*.86],[-len*(i+1)/6,1.068,s*.86],.061)
      k.box(steel,[-len*i/6,.47,s*.86],[.073,2.21,.073])
    }
    const y=s*.35
    k.pipe(m.frame,[0,y,.3],[-len,y,.3],.166,14)
    k.cyl(m.alloy,[0,.32,s*.78],.237,2.061)
  }
  k.box(coal,[-len*.5,-.456,0],[len,.117,1.824])
  k.box(m.thermal,[-len+.139,.117,0],[.455,1.422,1.865])
  k.box(sodium,[-len*.832,.66,.96],[.61,.143,.058])
  k.wire(m.black,[[0,-.55,.681],[-len*.55,-1.379,.72],[-len,-.657,.768]],.092)
  return k.build()
}

const randUnit=(_:number)=>Math.sin(_*233.42)*.5+.5
function deck(m:Finish){
  const k=new Kit()
  for(const s of [-1,1]){
    k.box(coal,[s*11.34,-3.58,0],[10.6,5.878,16.14])
    k.box(steel,[s*11.49,-.74,0],[11.048,.357,16.782])
    k.box(concrete,[s*12.68,-8.87,0],[13.322,5.34,32.83])
    k.box(steel,[0,-4.601,s*6.52],[33.358,3.934,3.401])
    for(let j=0;j<17;j++){
      const x=j*2-16
      k.box(coal,[x,-4.205,s*8.293],[.196,4.511,.194])
      k.box(steel,[x,-2.076,s*8.281],[.061,1.154,.061])
      if(j%4===0)k.box(sodium,[x,-2.747,s*8.441],[.62,.189,.08])
      if(j<16)k.pipe(steel,[x,-2.82,s*8.283],[x+2,-6.394,s*8.283],.085)
    }
    k.box(yellow,[0,-1.476,s*8.29],[32,.075,.069])
    k.box(coal,[0,-1.905,s*8.29],[32,.076,.062])
    for(let i=0;i<4;i++){
      const y=-5.836+i*.52
      k.pipe(i%2?m.alloy:m.dark,[-16,y,s*8.634],[16,y,s*8.634],.197)
    }
    k.box(m.dark,[s*6.428,.036,0],[1.274,1.655,6.93])
    k.pipe(steel,[s*6.14,-1.831,2.05],[s*4.411,1.523,.825],.27)
    k.pipe(steel,[s*6.14,-1.831,-2.05],[s*4.411,1.523,-.825],.27)
    for(const z of [-1,1]){
      k.box(steel,[s*4.1,-1.36,z*3.078],[9.62,1.3,1.5])
      k.pipe(red,[s*3.644,-1.305,z*3],[s*1.3,1.759,z*1.69],.244)
      k.box(steel,[s*1.25,1.426,z*1.748],[.88,.721,.582])
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      k.cyl(steel,[s*(14.765+Math.cos(a)*.754),.9,4.166+Math.sin(a)*.754],.175,3.3)
    }
  }
  for(let j=0;j<42;j++){
    const x=randUnit(j)*32-16,z=randUnit(j+44)*4.6+2.4
    if(Math.abs(x)>8.75){
      k.cyl(steel,[x,.17,z],.092,1.47,.105,8)
      k.box(sodium,[x,.86,z],[.126,.12,.11])
    }
  }
  for(const s of [-1,1]){
    for(let a=0;a<13;a++) {
      const x=s*(1.87+a*1.21)
      k.box(coal,[x,-5.138,7.712],[.81,1.433,1.92])
      k.box(m.alloy,[x,-6.592,7.392],[1.079,.081,2.069])
      k.pipe(coal,[x,-7,14],[x+s*1.672,-11.78,16],.176)
    }
    k.box(coal,[s*11,-10.392,0],[16,5,29])
    k.box(steel,[s*14.56,-1.18,1.902],[2.261,1.45,13.92])
    for(let j=0;j<5;j++){
      k.pipe(steel,[s*(13-.35*j),-.4,-3],[s*(13-.35*j),-.4,6],.16,8)
    }
  }
  for(const z of [-20,26]){
    k.box(concrete,[0,-13.291,z],[47,12.2,17.84])
    k.box(coal,[0,-7.02,z],[47,.26,1.78])
  }
  return k.build()
}

function distantStructures(m:Finish){
  const k=new Kit(),rand=rng(7132)
  for(const [x,z,H] of [[-44,-66,95],[53,-83,99],[-92,-110,74],[136,-146,66]]){
    const y=-83
    for(const s of [-1,1]){
      k.pipe(steel,[x+s*2.61,y,z],[x+s*.32,H-5,z],.353,10,.157)
      for(let j=0;j<30;j++){
        const h=y+(H-y-7)*j/30
        k.pipe(steel,[x+s*(2.57-j*.075),h,z],[x-s*(2.49-j*.075),h+(H-y-7)/30,z],.117,5)
      }
      k.pipe(coal,[x,H-7,z],[x+s*26,y,z-23],.049)
    }
    k.cyl(m.alloy,[x,H-3,z],.148,9.504,.258)
    k.orb(beacon,[x,H+1.9,z],.283)
  }
  k.wire(steel,[[-44,88,-66],[4,80,-72],[53,92,-83]],.074,40)
  k.wire(steel,[[-92,68,-110],[-63,71,-89],[-44,88,-66]],.067,40)
  return k.build(undefined,false)
}

export class Pad{
  readonly root=new T.Group()
  readonly arms:T.Group[]=[]
  constructor(m:Finish){
    const support=tower(m)
    support.position.set(12,0,-3.8)
    this.root.add(support,deck(m),distantStructures(m))
    for(const y of [11.83,32.53,44.84,52.09,59.042]){
      const reach=y<19?3.38:y>55?5.82:6.71
      const arm=serviceArm(m,reach)
      arm.position.set(8.886,y,-.94)
      this.arms.push(arm)
      this.root.add(arm)
    }
  }
  animate(t:number){
    this.arms.forEach((arm,i)=>arm.rotation.y=.105-1.33*smooth(3.28-i*.19,5.83-i*.2,t))
  }
}
