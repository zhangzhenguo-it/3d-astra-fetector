import * as T from 'three'
import type { Finish } from './finishes'
import { Kit,metal,spin,type Point } from './workshop'
import { TAU,rad,rng,V } from './math'

// Voyager's frame here is right handed: the dish opens along +Y, the
// scan platform is on +X, and the golden record faces +Z. All lengths
// are in metres. Dimensions and reference plates: docs/assets.md.
export function voyagerFinishes(m:Finish){
  const creases=m.graphite.normalMap
  return {...m,
    cloth:metal(0x242326,.14,.79,{normalMap:creases,normalScale:new T.Vector2(.19,.19)}),
    insulation:metal(0x54483a,.64,.44,{normalMap:creases,normalScale:new T.Vector2(.7,.7)}),
    titanium:metal(0x969798,.72,.4),
    ceramic:metal(0xe4e2d6,.21,.47),
    enamel:metal(0x484c57,.44,.47),
    braid:metal(0xaf9472,.67,.52),
    sink:metal(0x272733,.51,.52),
    bevel:metal(0xffda89,.81,.23),
    aperture:metal(0x030408,.04,.96),
    optic:metal(0x283650,.63,.142,{emissive:0x030814})
  }
}
type Paint=ReturnType<typeof voyagerFinishes>
const both=[-1,1]
const cap=TAU/20
const ringPoint=(r:number,a:number,z:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,z]

// Wrinkles radiate from the sewn borders and from the four corner
// restraints. The record's mounting area is pulled flat under the seal.
function blanket(seed:number){
  const g=new T.PlaneGeometry(.572,.456,60,48),p=g.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    const dx=.286-Math.abs(x),dy=.228-Math.abs(y)
    const u=Math.atan2(dx+.01,dy+.01)
    const drape=.0072*Math.sin(u*16+seed+1.2*Math.sin(dy*35))*Math.exp(-4.2*(dx+dy))
    const tuck=.0029*Math.sin(x*117+y*43+seed)*Math.exp(-23*dy)
    const folds=.0016*Math.cos(49*x+8*Math.sin(y*7.1+seed))+.0012*Math.sin(y*53.-x*31+seed)
    p.setZ(i,drape+tuck+folds)
  }
  g.computeVertexNormals()
  return g
}
function fastener(k:Kit,m:Paint,x:number,y:number,z:number,r=.006){
  k.disc(m.dark,[x,y,z],1.42*r,.002,1.45*r,16)
  k.disc(m.titanium,[x,y,z+.00155],1.22*r,.0014,1.28*r,16)
  k.disc(m.frame,[x,y,z+.0037],.83*r,.003,.97*r,6)
  k.disc(m.aperture,[x,y,z+.00534],.37*r,.0005,.41*r,6)
}
function louvers(k:Kit,m:Paint){
  k.box(m.dark,[0,0,.916],[.525,.401,.04])
  k.box(m.aperture,[0,0,.938],[.486,.372,.014])
  for(const side of both){
    for(let n=0;n<8;n++){
      const x=(n-3.5)*.059
      k.box(m.ceramic,[x,.092*side,.96],[.056,.166,.003],[0,-.39,0])
      k.box(m.titanium,[x-.027,.092*side,.949],[.003,.17,.009])
      k.box(m.black,[x,.063*side,.9615],[.056,.022,.002],[0,-.39,0])
      k.box(m.alloy,[x,.162*side,.964],[.031,.017,.006],[0,-.39,0])
    }
    k.box(m.alloy,[side*.248,0,.955],[.014,.394,.025])
    k.box(m.ceramic,[0,side*.185,.962],[.506,.013,.012])
    for(let n=-3;n<=3;n++)k.disc(m.dark,[n*.075,side*.184,.969],.0038,.002,.0038,6)
  }
  k.box(m.ceramic,[0,0,.962],[.509,.019,.022])
}
function recordBay(k:Kit,m:Paint){
  const r=rng(50977)
  for(const s of both){
    for(const y of [-.191,-.094,.074,.193])fastener(k,m,.253*s,y,.91,.0051)
    for(const y of [-.167,.166]){
      const x=.197*s
      k.disc(m.black,[x,y,.911],.0157,.009,.018,18)
      k.disc(m.alloy,[x,y,.917],.011,.008,.0147,24)
      fastener(k,m,x,y,.922,.008)
    }
    // Stitched black blanket, narrow fabric binding and foil under the seam.
    k.box(m.graphite,[.278*s,0,.908],[.012,.45,.005])
    k.box(m.insulation,[0,.224*s,.907],[.554,.008,.007])
    for(let i=-21;i<=21;i++){
      const x=.0125*i
      k.box(m.enamel,[x,.215*s,.91],[.007,.0009,.0014],[0,0,r()*.2-.1])
    }
    for(let j=0;j<2;j++){
      const y=s*(.202+j*.0052)
      k.wire(j?m.sink:m.dark,[[-.275,y,.913],[-.208,y,.912],[-.086,y+.002*s,.91],[.152,y-.004*s,.911],[.276,y,.917]],.0024)
    }
    for(let j=-1;j<=1;j++)k.box(m.braid,[.105+j*.018,.198*s,.914],[.004,.013,.003])
  }
  // Small covered connector below the mounting bay.
  k.box(m.black,[0,-.262,.87],[.243,.093,.153],[.08,0,0])
  k.box(m.cloth,[0,-.261,.947],[.24,.091,.014],[.08,0,0])
  for(const s of both){
    k.box(m.titanium,[.119*s,-.261,.951],[.002,.089,.009],[.08,0,0])
    fastener(k,m,.073*s,-.257,.963,.01)
  }
}

export function bus(root:T.Group,m:Paint){
  const k=new Kit()
  const R=.89/Math.cos(cap)
  k.cyl(m.black,[0,0,0],R,.458,R,10,[0,cap,0])
  for(const s of both){
    k.cyl(m.graphite,[0,s*.231,0],R+.009,.022,R+.009,10,[0,cap,0])
    k.cyl(m.titanium,[0,s*.24,0],R+.01,.004,R+.01,10,[0,cap,0])
  }
  for(let i=0;i<10;i++){
    const bay=new Kit()
    bay.put(m.cloth,blanket(i*2.8),[0,0,.901])
    for(const s of both){
      bay.box(m.dark,[.284*s,0,.904],[.008,.465,.014])
      bay.box(m.graphite,[0,.228*s,.904],[.571,.008,.012])
      for(let j=-2;j<=2;j++)bay.disc(m.titanium,[s*.278,j*.103,.912],.004,.002,.004,8)
    }
    if(i===0)recordBay(bay,m)
    else if([1,4,6,9].includes(i))louvers(bay,m)
    else{
      for(const s of both)for(const y of [-.146,.14]){
        bay.disc(m.braid,[s*.207,y,.91],.012,.012,.014,12)
        bay.disc(m.black,[s*.207,y,.92],.006,.01,.008,6)
      }
      for(let j=0;j<3;j++){
        const d=.011*j
        bay.wire(j===1?m.insulation:m.graphite,[[-.26,.18-d,.917],[-.135,.15-d,.932],[.068,-.04-d,.934],[.123,-.069-d,.93],[.26,-.072-d,.914]],.005)
      }
    }
    const side=bay.build()
    const turn=i*TAU/10
    // Bake bay rotations into the shared material batches.
    for(const item of side.children){
      const part=item as T.Mesh<T.BufferGeometry,T.Material>
      k.put(part.material,part.geometry.rotateY(turn))
    }
  }
  // Spacecraft adapter and triangular braces under the electronics bays.
  k.orb(m.black,[0,-.225,0],.465,.87,36)
  for(const [y,r] of [[-.32,.44],[-.49,.374],[-.575,.259]])k.ring(m.alloy,[0,y,0],r,.013,true,64)
  k.cyl(m.sink,[0,-.62,0],.193,.199,.153,28)
  for(let j=0;j<3;j++){
    const a=TAU*j/3+.09
    const foot=spin(.618,a,-1.36)
    for(const s of both){
      const point=spin(.773,a+s*.685,-.227)
      k.pipe(m.sink,point,foot,.058,12,.039)
      k.pipe(m.titanium,point,V(...point).lerp(V(...foot),.11).toArray(),.061,12,.05)
      k.pipe(m.black,spin(.37,a+s*.52,-.391),foot,.018)
    }
    k.cyl(m.graphite,foot,.091,.11,.084,12)
    k.cyl(m.frame,spin(.618,a,-1.42),.1,.018,.1,16)
    k.pipe(m.dark,foot,spin(.618,a+TAU/3,-1.36),.035)
    const panel=spin(.937,a+1.07,-.231)
    k.box(m.sink,panel,[.192,.097,.104],[0,a+1.07,0])
    for(const s of both){
      const b=a+1.07+s*.056
      k.pipe(m.dark,spin(.97,b,-.243),spin(1.015,b,-.345),.019,14,.042)
      k.pipe(m.aperture,spin(1.015,b,-.346),spin(1.017,b,-.35),.036,14)
    }
  }
  k.box(m.graphite,[.64,-.731,.351],[.262,.549,.063],[-.43,.23,.08])
  k.box(m.white,[.651,-.716,.38],[.242,.532,.012],[-.43,.23,.08])
  k.build(root).name='Decagonal bus • thermal control and adapter'
}

// High-gain antenna. Parabolic skins, a rolled perimeter, radial ribs on
// the back and a six-strut support carrying the small secondary reflector.
export function highGain(root:T.Group,m:Paint){
  const k=new Kit()
  const dish=(r:number)=>.746+.19*r*r
  const curve=Array.from({length:37},(_,i)=>.091+(1.85-.091)*i/36)
  const face=curve.map(r=>[r,dish(r)])
  const back=curve.map(r=>[r,dish(r)-.056+.013*r])
  k.lathe(m.mirror,face.reverse(),160)
  k.lathe(m.ceramic,back,160)
  k.cyl(m.white,[0,1.38,0],1.85,.035,1.85,160,undefined,true)
  k.ring(m.frame,[0,dish(1.85),0],1.849,.009,true,168)
  k.ring(m.alloy,[0,dish(1.85)-.032,0],1.846,.007,true,168)
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    const rim=spin(1.83,a,dish(1.83)-.039)
    k.box(m.titanium,rim,[.04,.04,.021],[0,a,0])
    k.cyl(m.graphite,spin(1.807,a,dish(1.807)+.0015),.005,.004,.005,8)
    // Narrow joins between segments. The surface itself is continuous.
    const rib=(side:number)=>[.24,.44,.76,1.,1.24,1.54,1.83].map(r=>spin(r,a,dish(r)+side))
    k.wire(m.ceramic,rib(.0003),.00128,24)
    k.wire(m.white,rib(-.042),.011,17)
    if(i%2===0){
      const tooth=spin(.863,a,.56)
      k.box(m.titanium,tooth,[.067,.083,.09],[0,a,0])
      k.pipe(m.enamel,spin(.876,a,.575),spin(1.328,a,.992),.015)
    }
  }
  // The support is hollow above the vertex of the parabola.
  k.cyl(m.dark,[0,.598,0],.883,.106,.883,80)
  k.cyl(m.enamel,[0,.75,0],.932,.247,.915,80,undefined,true)
  for(const h of [.548,.641,.832])k.ring(m.titanium,[0,h,0],h>.6?.926:.88,.009,true,88)
  for(let j=0;j<10;j++){
    const a=TAU*j/10
    k.box(m.titanium,spin(.852,a,.239),[.124,.057,.098],[0,a,0])
    for(const s of both)k.pipe(m.braid,spin(.926,a+s*.08,.721),spin(.938,a+s*.08,.721),.009,8)
    for(const s of both){
      const p=spin(.845,a,.24),q=spin(.869,a+s*cap,.605)
      k.pipe(m.dark,p,q,.025)
      k.pipe(m.alloy,p,V(...p).lerp(V(...q),.14).toArray(),.031)
    }
  }
  // Central feed, encircled by a gold flange and an insulated collar.
  k.cyl(m.titanium,[0,.914,0],.083,.364,.122,36)
  k.cyl(m.dark,[0,.798,0],.124,.103,.162,36)
  for(let j=0;j<6;j++)k.ring(m.alloy,[0,.854+.031*j,0],.096-.002*j,.005,true,42)
  k.cyl(m.ceramic,[0,1.108,0],.117,.246,.071,42)
  k.cyl(m.gold,[0,1.24,0],.127,.03,.127,48)
  k.cyl(m.aperture,[0,1.258,0],.108,.009,.116,48)
  for(let i=0;i<3;i++){
    const a=TAU*i/3+.12
    for(const s of both){
      const lo=spin(.954,a+s*.036,dish(.954))
      const hi=spin(.298,a+s*.931,1.961)
      k.pipe(m.alloy,lo,hi,.0114,9)
      k.pipe(m.ceramic,lo,V(...lo).lerp(V(...hi),.13).toArray(),.0143,9)
      k.orb(m.titanium,lo,.028)
      k.orb(m.braid,hi,.021)
      if(i===0&&s===1){
        const cable=V(...hi)
        k.wire(m.dark,[lo,V(...lo).lerp(cable,.63).add(V(.024,0,0)).toArray(),hi,[.1,2.055,.033],[0,2.225,0]],.006,21)
      }
    }
    for(const s of both)k.pipe(m.titanium,spin(.304,a,1.974),spin(.093,a+s*.2,2.079),.011)
  }
  k.lathe(m.mirror,[[.002,1.809],[.092,1.821],[.201,1.868],[.289,1.939],[.308,1.969],[.303,1.982],[.002,1.997]],72)
  k.ring(m.gold,[0,1.973,0],.307,.008,true,80)
  k.cyl(m.enamel,[0,2,0],.21,.028,.289,58)
  k.cyl(m.gold,[0,2.14,0],.055,.269,.118,40)
  k.cyl(m.ceramic,[0,2.274,0],.061,.066,.067,36)
  k.cyl(m.braid,[0,2.32,0],.087,.024,.087,40)
  k.cyl(m.frame,[0,2.343,0],.039,.025,.059,32)
  k.build(root).name='3.7 m high-gain antenna • feed and subreflector'
}

// Shorten only the long extensions for the two-spacecraft composition.
// Use fewer full truss bays, preserving the section, mounts and sensors.
const extensionScale=.60
const mast=13*extensionScale,whip=10*extensionScale
const bays=Math.round(34*extensionScale)
export function booms(root:T.Group,m:Paint){
  const k=new Kit()
  const base=V(-1.35,.33,0),dir=V(-.798,.603,0).normalize()
  const norm=V(dir.y,-dir.x,0)
  const at=(l:number,u=0,v=0):Point=>base.clone().addScaledVector(dir,l).addScaledVector(norm,u).add(V(0,0,v)).toArray()
  const corner=(l:number,i:number,r=.114)=>at(l,r*Math.cos(i*TAU/3),r*Math.sin(i*TAU/3))
  k.pipe(m.graphite,at(-.49),at(.19),.177,24,.152)
  for(const l of [-.46,-.39,.012,.15])k.pipe(m.titanium,at(l),at(l+.026),.177,26)
  for(let j=0;j<3;j++){
    k.pipe(m.frame,corner(-.38,j,.174),corner(.37,j),.012)
    k.pipe(m.braid,corner(.07,j),corner(mast,j),.007,7)
    k.pipe(m.alloy,corner(.13,j,.134),corner(mast,j,.134),.0035,6)
  }
  for(let i=0;i<bays;i++){
    const a=mast*i/bays,b=mast*(i+1)/bays
    for(let j=0;j<3;j++){
      const x=corner(a,j)
      k.pipe(m.titanium,x,corner(a,j+1),.0046,6)
      k.pipe(m.braid,x,corner(b,j+1),.0055,6)
      k.pipe(m.sink,x,corner(b,j-1),.0038,5)
      k.pipe(m.alloy,x,corner(a+.024,j),.013,7)
    }
  }
  // The inboard low-field magnetometer sits 57% of the way to the tip.
  for(const l of [.57*mast,mast]){
    k.pipe(m.dark,at(l-.097),at(l+.062),.149,12)
    k.pipe(m.titanium,at(l+.058),at(l+.073),.147,12)
    k.pipe(m.graphite,at(l+.07),at(l+.22),.081,8,.073)
    k.pipe(m.thermal,at(l+.217),at(l+.246),.077,8)
    for(let j=0;j<3;j++)k.pipe(m.frame,corner(l-.144,j),corner(l+.18,j,.079),.009)
  }
  // Mutually perpendicular radio astronomy / plasma wave antennas.
  for(const s of both){
    const a=V(-.646,-.185,s*.584)
    const axis=V(-.35,-.61441,s/Math.SQRT2).normalize()
    const along=(v:number):Point=>a.clone().addScaledVector(axis,v).toArray()
    k.pipe(m.graphite,along(-.073),along(.21),.071,14,.054)
    k.pipe(m.titanium,along(.21),along(.34),.046,12,.018)
    k.pipe(m.braid,along(.31),along(whip),.0082,8,.005)
    k.pipe(m.gold,along(whip-.1),along(whip),.009,8)
  }
  k.build(root).name='MAG • lattice boom and twin PWS antennas'
}

export function generators(root:T.Group,m:Paint){
  const k=new Kit()
  const axis=(x:number,y=0,z=0):Point=>[-x,y-.056,z]
  const truss=(x:number,a:number,r=.226)=>axis(x,-r*Math.cos(a),r*Math.sin(a))
  for(let j=0;j<3;j++){
    const a=TAU*j/3
    const p=truss(.86,a),q=truss(1.64,a,.177),u=truss(2.62,a,.191)
    k.pipe(m.frame,p,q,.019)
    k.pipe(m.frame,q,u,.018)
    k.pipe(m.titanium,q,truss(1.64,a+TAU/3,.177),.012)
    k.pipe(m.frame,p,truss(1.64,a+TAU/3,.177),.013)
    k.pipe(m.titanium,q,truss(2.62,a+TAU/3,.191),.014)
    k.pipe(m.alloy,truss(1.27,a,.209),truss(2.18,a-TAU/3,.195),.01)
    k.orb(m.alloy,q,.034)
  }
  k.wire(m.braid,[axis(.89,-.1,.17),axis(1.34,-.03,.148),axis(1.88,-.069,.163),axis(2.79,-.068,.147)],.013)
  // Three tandem cylinders with radial radiator fins, end rings and
  // the instrumented power harness along the top.
  for(let j=0;j<3;j++){
    const x=2.614+j*.602
    k.pipe(m.sink,axis(x),axis(x+.536),.158,32)
    for(let l=0;l<10;l++){
      const a=l*TAU/10
      const fin=truss(x+.265,a,.188)
      k.box(m.enamel,fin,[.486,.093,.007],[-a,0,0])
      k.box(m.titanium,truss(x+.266,a,.233),[.494,.006,.008],[-a,0,0])
      k.pipe(m.dark,truss(x+.013,a,.154),truss(x+.524,a,.154),.016,8)
    }
    for(const offset of [.008,.037,.491,.519]){
      k.pipe(offset<.03||offset>.5?m.frame:m.dark,axis(x+offset),axis(x+offset+.019),.181,32)
    }
    k.pipe(m.sink,axis(x+.535),axis(x+.608),.112,22)
    for(const side of both){
      k.box(m.graphite,axis(x+.245,.215,side*.068),[.444,.029,.046])
      k.box(m.alloy,axis(x+.238,.231,side*.07),[.386,.008,.031])
    }
  }
  k.pipe(m.titanium,axis(2.46,.267),axis(4.241,.267),.013)
  k.pipe(m.braid,axis(2.44,.246),axis(4.251,.246),.007)
  for(let j=0;j<4;j++)k.pipe(m.frame,axis(2.584+j*.565,.142),axis(2.584+j*.565,.272),.009)
  k.pipe(m.dark,axis(4.344),axis(4.441),.167,36,.279)
  k.pipe(m.alloy,axis(4.439),axis(4.46),.281,40,.278)
  k.pipe(m.graphite,axis(4.46),axis(4.477),.246,34,.223)
  k.pipe(m.thermal,axis(4.473),axis(4.496),.119,18,.108)
  k.build(root).name='Three RTGs • fin stacks and power harness'
}

function telescope(k:Kit,m:Paint,x:number,y:number,z:number,r:number,depth:number,iris=false){
  const p=(d:number):Point=>[x,y,z+d]
  k.disc(m.sink,p(0),r,depth,r*.97,40)
  k.disc(m.graphite,p(depth*.5),r*1.055,depth*.54,r,48,true)
  k.put(m.aperture,new T.CylinderGeometry(r*1.045,r*.989,depth*.54,48,1,true).rotateX(Math.PI/2).scale(-1,1,1),p(depth*.5))
  k.disc(m.aperture,p(depth*.505),r,.004,r,40)
  for(let i=0;i<4;i++){
    const d=i*depth*.06
    k.ring(iris?m.copper:m.enamel,p(depth*.539+d),r*(.947+.025*i),r*.025,false,48)
  }
  k.ring(iris?m.braid:m.frame,p(depth*.769),r*1.036,r*.028,false,64)
  k.disc(m.optic,p(depth*.516),r*.761,.011,r*.857,48)
  k.ring(m.alloy,p(depth*.557),r*.737,r*.019,false,48)
  if(iris){
    for(let i=0;i<3;i++){
      const a=TAU*i/3+.32
      k.pipe(m.alloy,[x+Math.cos(a)*r,y+Math.sin(a)*r,z+depth*.71],p(depth*.644),.0045)
    }
    k.disc(m.sink,p(depth*.647),r*.292,.044,r*.298,24)
    k.disc(m.dark,p(depth*.714),r*.257,.021,r*.269,24)
  }
  for(const d of [-.34,.19,.38,.492])k.ring(m.titanium,p(depth*d),r*.999,r*.027)
}
export function instruments(root:T.Group,m:Paint){
  const k=new Kit()
  const node=(i:number,j:number):Point=>[.92+.293*i,.713+.013*i+.085*(j<2?1:-1),.114*(j%2?1:-1)]
  for(let j=0;j<4;j++){
    k.pipe(m.dark,node(0,j),node(10,j),.016)
    for(let i=0;i<10;i++){
      const p=node(i,j)
      k.pipe(m.titanium,p,node(i+1,j^(i%2?1:2)),.006)
      if(i%2===0)k.pipe(m.enamel,p,node(i,j^1),.008)
      k.pipe(m.enamel,p,node(i,j^2),.009)
      if(i%3===0)k.orb(m.frame,p,.023,1,10)
    }
  }
  for(const s of both){
    k.pipe(m.dark,[.764,.23,.317*s],node(3,s>0?3:2),.021)
    k.pipe(m.titanium,[.773,.195,.293*s],node(5,s>0?3:2),.012)
    k.wire(s<0?m.gold:m.graphite,[[.74,.21,.337*s],[1,.566,.144*s],[2.448,.7,.126*s],[3.22,.74,.127*s],[3.81,.675,.084*s],[3.93,.153,.139*s]],.013)
  }
  // Low energy charged particle, plasma and cosmic ray packages.
  for(const [n,y,w,h] of [[4,.997,.227,.227],[5,1.087,.183,.251],[7,1.067,.34,.208],[6,.516,.231,.178]]){
    const x=.928+n*.293
    k.box(m.insulation,[x,y,0],[w,h,.277],[.15,n*.17,.072])
    k.box(m.dark,[x,y,.148],[.81*w,.82*h,.073])
    for(const s of both)k.box(m.alloy,[x+s*w*.413,y,.183],[.009,.87*h,.023])
    k.disc(m.titanium,[x,y,.212],.061,.069,.057,16)
    k.disc(m.aperture,[x,y,.251],.049,.011,.05,16)
    k.pipe(m.dark,[x,y,0],[x,.79,0],.063)
  }
  // Elevation spindle, azimuth motor and insulated optical platform.
  k.cyl(m.dark,[3.632,.806,0],.188,.238,.193,24)
  for(const y of [.698,.897,.953])k.cyl(m.titanium,[3.632,y,0],.199,.018,.199,32)
  k.cyl(m.graphite,[3.632,.291,0],.109,1.427,.097,24)
  k.pipe(m.enamel,[3.057,.064,0],[4.016,.064,0],.091,16)
  k.box(m.cloth,[3.523,-.035,-.071],[.737,.562,.367])
  k.box(m.graphite,[3.253,.215,.078],[.441,.481,.353],[.08,.08,.099])
  k.box(m.enamel,[3.476,.282,.233],[.151,.322,.097])
  k.box(m.thermal,[3.474,.296,.286],[.109,.257,.026])
  k.box(m.insulation,[3.895,.141,-.036],[.464,.26,.351],[0,-.155,.21])
  k.box(m.dark,[3.685,-.162,.075],[.619,.384,.27])
  for(let i=0;i<6;i++)k.box(m.alloy,[3.884,.115+i*.021,.163],[.212,.008,.009])
  telescope(k,m,3.831,-.187,.095,.245,.367,true)
  telescope(k,m,3.193,.091,.193,.122,.306)
  telescope(k,m,3.201,.341,.212,.073,.183)
  telescope(k,m,3.347,-.176,.157,.075,.285)
  for(const s of both){
    k.pipe(m.alloy,[3.044,.478,s*.153],[3.057,-.073,s*.212],.014)
    k.pipe(m.titanium,[3.057,-.073,s*.212],[3.396,-.27,s*.195],.011)
    k.wire(m.braid,[[3.589,.698,s*.084],[3.444,.596,s*.164],[3.631,.23,s*.162],[3.521,.103,s*.23],[3.684,-.017,s*.23]],.009)
  }
  k.build(root).name='Science boom • steerable imaging platform and IRIS'
}
