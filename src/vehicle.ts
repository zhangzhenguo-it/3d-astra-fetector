import * as T from 'three'
import type { Finish } from './finishes'
import { Kit, badge, metal, spin, type Point } from './workshop'
import { canvasMap } from './files'
import { TAU, rad, smooth } from './math'
import { boosterTime, fairingTime, releaseTime, stageTime } from './ascent'

const paint=metal(0xf4f3ea,.136,.45,{side:T.DoubleSide})
const trim=metal(0x171b22,.4,.35)
const hot=metal(0xd78531,.39,.4)
const gray=metal(0xb8babe,.36,.45)

function decals(){
  const marking=canvasMap(512,2048,c=>{
    c.fillStyle='#f1f2f1'
    c.fillRect(0,0,512,2048)
    c.translate(256,74)
    c.fillStyle='#151e29'
    c.beginPath()
    c.moveTo(-178,352);c.lineTo(0,0);c.lineTo(178,352);c.lineTo(106,352);c.lineTo(0,132);c.lineTo(-106,352);c.fill()
    c.fillStyle='#df8331';c.beginPath();c.moveTo(-221,341);c.lineTo(227,118);c.lineTo(29,262);c.fill()
    c.font='bold 252px Arial';c.textAlign='center';c.fillStyle='#111923'
    for(let j=0;j<5;j++)c.fillText('ASTRA'[j],0,719+298*j)
  })
  return metal(0xffffff,.14,.47,{map:marking})
}

function tank(k:Kit,m:Finish,R:number,lo:number,hi:number,side=false){
  const H=hi-lo
  k.cyl(paint,[0,(hi+lo)/2,0],R,H,R,96)
  for(const y of [lo+.12,lo+.36,lo+H*.22,lo+H*.5,lo+H*.72,hi-.154]){
    k.cyl(gray,[0,y,0],R+.009,.023,R+.009,80)
    k.ring(paint,[0,y+.039,0],R+.003,.018,true,80)
  }
  for(let j=0;j<(side?4:6);j++){
    const a=j*TAU/(side?4:6)+.829
    const r=R+.041
    const p=spin(r,a,(lo+hi)*.5)
    k.box(j%3!==1?gray:paint,p,[.163,H*.98,.1],[0,a,0])
    for(let f=0;f<8;f++)k.box(gray,spin(r+.039,a,lo+.54+(H-1)*f/7),[.238,.12,.096],[0,a,0])
    if(j%2)k.pipe(m.alloy,spin(R+.109,a+.09,lo+.24),spin(R+.109,a+.09,hi-.57),.043,10)
  }
  for(let j=0;j<16;j++){
    const a=j*TAU/16+.017
    k.box(j%2?gray:m.dark,spin(R+.006,a,hi-.47),[.087,.134,.03],[0,a,0])
    k.box(m.alloy,spin(R+.01,a,lo+.416),[.061,.14,.024],[0,a,0])
  }
}

function collar(k:Kit,m:Finish,r:number,y:number,h:number,c:T.Material){
  k.cyl(c,[0,y,0],r,h,r,72)
  for(const s of [-1,1]){
    k.ring(m.alloy,[0,y+s*(h*.5-.018),0],r,.037,true,72)
    k.cyl(trim,[0,y+s*h*.32,0],r+.01,.022,r+.01,72)
  }
  const n=r>2?72:48
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    k.box(i%12===0?m.dark:c,spin(r+.018,a,y),[.032,h*.82,.045],[0,a,0])
    if(i%4===0)k.box(gray,spin(r+.028,a,y+h*.332),[.052,.048,.051],[0,a,0])
  }
}

// Exteriors are a fictional launch vehicle designed for this shot.
function nozzle(k:Kit,m:Finish,x:number,h:number,z:number,size:number){
  const p=(y:number):Point=>[x,h+y*size,z]
  k.cyl(m.dark,p(.473),.264*size,.94*size,.59*size,36)
  k.cyl(m.black,p(.018),.54*size,.058*size,.54*size,36)
  k.cyl(m.thermal,p(1.098),.39*size,.32*size,.249*size,32)
  k.cyl(m.alloy,p(1.42),.423*size,.34*size,.423*size,20)
  for(let f=0;f<8;f++){
    const y=.115*f+.017
    k.ring(f%3===0?m.copper:m.alloy,p(y),(.59-y*.337)*size,.0135*size,true,32)
  }
  for(let f=0;f<4;f++){
    const a=f*TAU/4
    const off=(r:number,y:number):Point=>[x+size*r*Math.cos(a),h+y*size,z+size*r*Math.sin(a)]
    k.pipe(m.alloy,off(.56,1.61),off(.384,.75),.034*size)
    k.wire(m.copper,[off(.299,.77),off(.41,.955),off(.47,1.22),off(.33,1.421)],.027*size,8)
  }
}

function core(m:Finish,word:T.Material){
  const k=new Kit()
  tank(k,m,2.32,2.38,35.09)
  k.put(word,new T.CylinderGeometry(2.352,2.352,8.6,72,1,true,-.57,1.046),[0,27.1,0])
  k.put(word,new T.CylinderGeometry(2.352,2.352,8.6,72,1,true,Math.PI-.57,1.046),[0,27.1,0])
  collar(k,m,2.349,2.32,1.536,trim)
  collar(k,m,2.351,35.774,1.556,trim)
  k.cyl(trim,[0,37.87,0],2.348,2.68,2.348,80,undefined,true)
  k.cyl(m.graphite,[0,37.87,0],2.32,2.68,2.32,80,[Math.PI,0,0],true)
  k.ring(m.alloy,[0,39.2,0],2.334,.044,true)
  k.cyl(hot,[0,34.49,0],2.341,.305,2.341,72)
  k.cyl(trim,[0,34.2,0],2.339,.062,2.339,72)
  k.cyl(m.graphite,[0,40.67,0],2.31,2.86,2.31,96,undefined,true)
  k.cyl(trim,[0,40.67,0],2.281,2.86,2.281,96,[Math.PI,0,0],true)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    k.box(gray,spin(2.343,a,37.25),[.20,1.35,.073],[0,a,0])
    k.box(m.black,spin(2.37,a,37.195),[.087,1.21,.037],[0,a,0])
    k.box(gray,spin(2.355,a,38.99),[.145,.401,.05],[0,a,0])
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    nozzle(k,m,Math.sin(a)*1.576,.0,Math.cos(a)*1.576,.998)
  }
  nozzle(k,m,0,0,0,1.19)
  for(const a of [-.64,.64,Math.PI-.64,Math.PI+.64]){
    k.pipe(m.alloy,spin(2.41,a,3),spin(2.41,a,18),.115,14)
    k.box(m.frame,spin(2.42,a,4.22),[.42,1.4,.25],[0,a,0])
    k.box(trim,spin(2.55,a,4.41),[.15,1.163,.053],[0,a,0])
  }
  return k.build()
}

function booster(m:Finish,s:number){
  const k=new Kit()
  const R=1.49
  tank(k,m,R,2.178,25.55,true)
  k.cyl(trim,[0,2.81,0],R+.009,1.705,R+.009,64)
  collar(k,m,R+.034,2.03,.772,trim)
  collar(k,m,R+.015,23.71,.774,gray)
  collar(k,m,R+.036,25.422,.291,trim)
  k.lathe(paint,[[1.492,25.5],[1.47,26.37],[1.32,27.21],[1.12,28.037],[.773,28.961],[.413,29.621],[.172,29.923],[.004,30.072]],72)
  k.cyl(hot,[0,25.18,0],R+.031,.252,R+.031,64)
  for(const y of [7.32,7.02,21.94,21.65])k.cyl(trim,[0,y,0],R+.021,.114,R+.021,64)
  for(let j=0;j<3;j++){
    const a=TAU*j/3
    nozzle(k,m,.775*Math.cos(a),.022,.775*Math.sin(a),1.05)
  }
  for(const y of [4.89,22.1]){
    k.pipe(trim,[-s*1.353,y,0],[-s*2.0,y,0],.204,12)
    k.pipe(m.alloy,[-s*1.392,y-.693,0],[-s*1.988,y,0],.09,12)
  }
  for(const a of [.02,Math.PI]){
    k.box(trim,spin(R,a,18.56),[.15,4.4,.016],[0,a,0])
    k.box(hot,spin(R+.017,a,16.05),[.15,.42,.029],[0,a,0])
  }
  return k.build()
}

function upper(m:Finish){
  const k=new Kit()
  nozzle(k,m,0,39.178,0,2.11)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    k.pipe(m.alloy,spin(.944,a,41.08),spin(2,a+.19,42.582),.066)
    k.pipe(m.copper,spin(1,a,41.714),spin(1.73,a-.16,42.52),.046)
  }
  k.orb(m.thermal,[0,42.92,0],2.09,.403,48)
  collar(k,m,2.334,42.38,.84,trim)
  tank(k,m,2.32,42.74,54.3)
  k.cyl(hot,[0,43.33,0],2.329,.268,2.329,80)
  const logo=metal(0xeeeeee,.17,.35,{map:badge('ASTRA',true),transparent:true,alphaTest:.36})
  k.put(logo,new T.CylinderGeometry(2.358,2.358,1.013,80,1,true,-1.13,1.86),[0,49.16,0])
  collar(k,m,2.331,53.865,.773,trim)
  k.cyl(m.dark,[0,54.455,0],2.438,.417,2.327,80)
  k.cyl(m.thermal,[0,55.474,0],1.178,1.826,2.202,64)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    k.pipe(m.frame,spin(2.19,a,54.598),spin(1.188,a,56.392),.057)
    k.pipe(m.gold,spin(2.175,a+.39,54.578),spin(1.21,a,56.36),.029)
  }
  k.cyl(m.black,[0,56.911,0],1.024,1.274,1.22,56)
  for(const y of [56.42,57.23,57.41])k.ring(m.gold,[0,y,0],1.13,.063,true)
  return k.build()
}

function shell(m:Finish,s:number){
  const k=new Kit()
  const start=s>0?0:Math.PI
  const outline=[[2.397,0],[3.061,1.54],[3.128,1.849],[3.128,8.778],[3.089,9.531],[2.959,10.441],[2.731,11.31],[2.374,12.275],[1.966,13.15],[1.54,13.889],[1.04,14.588],[.627,15.016],[.342,15.223],[.044,15.296],[.002,15.301]]
  k.lathe(paint,outline,64,start,Math.PI)
  k.lathe(m.graphite,outline.map(([a,y])=>[Math.max(.003,a-.11),y]).reverse(),64,start,Math.PI)
  const strip=(r:number,y:number,h:number,mat:T.Material)=>k.lathe(mat,[[r,y-h*.5],[r,y+h*.5]],64,start,Math.PI)
  strip(3.142,2.051,.208,gray)
  strip(3.145,2.287,.141,hot)
  strip(3.136,8.548,.051,gray)
  for(const y of [2.,3.35,5.59,7.834,8.722]){
    k.lathe(m.alloy,[[3.055,y-.073],[2.93,y-.052],[2.93,y+.048],[3.055,y+.062]].reverse(),48,start,Math.PI)
  }
  for(let i=0;i<14;i++){
    const a=start+.067+i*(Math.PI-.128)/13
    k.pipe(m.thermal,spin(2.991,a,2.064),spin(2.991,a,8.75),.058)
    k.box(gray,spin(3.132,a,2.671),[.085,.137,.023],[0,a,0])
    if(i%3===0)k.box(m.black,spin(3.132,a,7.82),[.119,.113,.027],[0,a,0])
  }
  for(const side of [-1,1]){
    const a=side===1?s*.014:Math.PI-s*.014
    for(let f=1;f<outline.length;f++){
      k.pipe(gray,spin(outline[f-1][0],a,outline[f-1][1]),spin(outline[f][0],a,outline[f][1]),.043)
    }
    for(let f=0;f<14;f++)k.box(m.dark,[s*.086,2.36+f*.47,side*3.125],[.082,.14,.043])
  }
  return k.build()
}

export class Rocket {
  readonly frame=new T.Group()
  readonly stack=new T.Group()
  readonly main:T.Group
  readonly second:T.Group
  readonly boosters:T.Group[]=[]
  readonly halves:T.Group[]=[]
  constructor(m:Finish){
    this.frame.add(this.stack)
    this.main=core(m,decals())
    this.second=upper(m)
    this.stack.add(this.main,this.second)
    for(const s of [-1,1]){
      const side=booster(m,s),fairing=shell(m,s)
      this.boosters.push(side);this.halves.push(fairing)
      this.stack.add(side,fairing)
    }
  }
  animate(t:number){
    for(let i=0;i<2;i++){
      const sign=i?1:-1,side=this.boosters[i],half=this.halves[i]
      const dt=Math.max(0,t-boosterTime),f=Math.max(0,t-fairingTime)
      side.visible=dt<11
      side.position.set(sign*(4.26+dt*(3.128+.395*dt)),-dt*(1.177+dt*.775),sign*dt*.522)
      side.rotation.set(sign*.035*dt,.099*sign*dt,-sign*dt*.062)
      half.visible=f<9
      half.position.set(sign*(f*2.55+.377*f*f),54.66-f*(.225+f*.489),sign*f*1.079)
      half.rotation.set(sign*.065*f,sign*.148*f,-sign*(.206*f+.454*smooth(0,2.8,f)))
    }
    const u=Math.max(0,t-stageTime)
    this.main.visible=u<11
    this.main.rotation.set(u*.012,-u*.044,u*-.016)
    this.main.position.set(-u*.61,-u*(1.977+u*.68),u*.55)
    const v=Math.max(0,t-releaseTime)
    this.second.position.set(.083*v,-v*(.688+.117*v),-.037*v)
    this.second.rotation.set(-v*.004,v*.009,-v*.004)
  }
}
