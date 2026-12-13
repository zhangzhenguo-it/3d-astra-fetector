import * as T from 'three'
import { badge, emit, Kit, metal, type Point } from './workshop'
import { type Finish } from './finishes'
import { rng, TAU, smooth, rad } from './math'
import { canvasMap } from './files'
import ionVertex from './shaders/ion.vert.glsl?raw'
import ionFragment from './shaders/ion.frag.glsl?raw'

function buildBus(m:Finish){
  const k=new Kit()
  const r=rng(613)
  k.box(m.black,[0,0,-.16],[1.9,1.61,2.16])
  k.box(m.foil,[0,0,-.14],[1.96,1.7,2.03])
  for(const z of [-1.2,-.26,.89]){
    k.box(m.dark,[0,0,z],[2.04,1.76,.09])
    k.box(m.alloy,[0,0,z+.048],[2.03,1.75,.018])
    for(const s of [-1,1])for(const l of [-1,1]){
      k.box(m.frame,[s*.911,l*.829,z],[.17,.055,.154])
      k.cyl(m.black,[s*.911,l*.863,z],.03,.021,.03,6)
      k.pipe(m.alloy,[s*.989,l*.825,-1.24],[s*.989,l*.825,.93],.026,10)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const y=(i-1)*.551,z=j? .31:-.736
      const w=j?1.04:.846
      k.box(i===2&&j===0?m.amber:m.foil,[s*.999,y,z],[.057,.509,w])
      if((i+j)%2===0){
        k.box(m.graphite,[s*1.045,y,z],[.067,.365,w*.72])
        for(let f=-4;f<=4;f++)k.box(m.alloy,[s*1.086,y+f*.036,z],[.017,.014,w*.695])
        for(const l of [-1,1])k.box(m.dark,[s*1.063,y,z+l*w*.356],[.058,.372,.027])
      }
      for(let a=0;a<4;a++)k.box(m.gold,[s*1.034,y+(a<2?.19:-.19),z+(a%2?.35:-.35)],[.008,.033,.053])
    }
    k.box(m.foil,[0,s*.86,-.7],[1.91,.12,.81])
    k.box(m.dark,[0,s*.846,.25],[1.88,.073,.97])
    for(let i=0;i<7;i++){
      const x=(i-3)*.252
      k.box(i===3?m.black:m.thermal,[x,s*.92,.27],[.228,.093,.904])
    }
    for(const b of [-1,1]){
      k.box(m.black,[s*.77,b*.669,-1.3],[.37,.35,.32])
      // Small attitude-control thrusters and their insulated manifolds.
      const p:Point=[s*.782,b*.685,-1.35]
      for(const q of [[s*1.166,b*.695,-1.41],[s*.782,b*1.059,-1.39],[s*.805,b*.7,-1.74]] as Point[]){
        const a=p.map((v,i)=>v+(q[i]-v)*.61) as Point
        k.pipe(m.alloy,p,a,.074,18,.05)
        k.pipe(m.copper,a,q,.046,20,.11)
        const tip=q.map((v,i)=>v+(q[i]-p[i])*.023) as Point
        k.pipe(m.black,q,tip,.098,20)
      }
      k.pipe(m.gold,[s*.958,b*.84,-1.28],[s*.958,b*.84,.874],.023)
    }
    k.box(m.dark,[s*.526,.402,-1.282],[.30,.31,.215])
    for(let i=0;i<6;i++){
      const x=.84*s,y=i*.127-.29
      k.wire(i%3===0?m.copper:m.black,[[x,y,-1.23],[x*.8,y+.07,-1.39],[x*.7,y,-1.41],[x*.5,y-.06,-1.31]],.014)
    }
    for(let i=0;i<5;i++){
      const x=s*(.35+i*.052)
      k.wire(i%2?m.gold:m.black,[[x,.85,-1.16],[x,.974,-1.07],[x+s*.03,.981,-.51],[x-s*.17,1.024,-.19],[x-s*.22,.978,.106]],.016)
    }
  }
  // Insulated harnesses, propellant tanks and main drive.
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    const x=Math.sin(a)*.6,y=Math.cos(a)*.6
    k.orb(j%2?m.amber:m.thermal,[x,y,-1.24],.202)
    k.ring(m.dark,[x,y,-1.36],.173,.016)
  }
  for(const [z,w,t] of [[-1.29,.585,.13],[-1.42,.519,.16],[-1.53,.468,.12]]){
    k.disc(m.alloy,[0,0,z],w,t)
    k.ring(m.copper,[0,0,z-.04],w,.029)
  }
  k.disc(m.graphite,[0,0,-1.73],.321,.367,.482,64,true)
  k.disc(m.black,[0,0,-1.68],.39,.04)
  k.disc(m.glass,[0,0,-1.83],.428,.015)
  for(let i=0;i<10;i++)k.ring(m.alloy,[0,0,-1.55-i*.04],.33+i*.017,.009)
  k.ring(m.frame,[0,0,-1.915],.48,.026)
  for(let i=0;i<47;i++){
    const a=i*TAU/47
    k.disc(m.black,[Math.sin(a)*.483,Math.cos(a)*.483,-1.935],.009,.026,.009,6)
  }
  // Star camera, optical bench and optical apertures.
  k.box(m.thermal,[.03,1.002,-.696],[.8,.24,.626])
  k.box(m.dark,[.03,1.156,-.696],[.756,.094,.57])
  k.disc(m.black,[.024,1.225,-.70],.23,.52)
  k.disc(m.white,[.024,1.225,-.98],.245,.16)
  k.disc(m.glass,[.024,1.225,-1.066],.185,.02)
  for(let i=0;i<4;i++)k.ring(m.gold,[.024,1.225,-.865+i*.046],.235,.008)
  k.cyl(m.black,[.54,-1.02,.042],.174,.354,.25)
  k.cyl(m.frame,[.54,-1.21,.042],.26,.064)
  k.cyl(m.glass,[.54,-1.26,.042],.213,.042)
  for(let i=0;i<21;i++)k.box(m.copper,[(r()-.5)*1.65,-.943,r()*.93-.116],[.022,.024,.156])
  const label=metal(0xffffff,.16,.7,{map:badge('ASTRA'),transparent:true,alphaTest:.34})
  for(const s of [-1,1]){
    k.box(m.black,[s*1.06,.549,.297],[.05,.3,.973])
    k.plate(label,[s*1.088,.549,.297],.87,.211,[0,s*Math.PI/2,0])
  }
  const led=emit(.03,1.18,2.3)
  for(const s of [-1,1])k.orb(led,[.867*s,.746,-1.517],.025)
  return k.build()
}

function reflector(m:Finish){
  const k=new Kit()
  const R=1.488
  const height=(r:number)=>1.19+.333*(r*r)/(R*R)
  k.disc(m.black,[0,0,.944],.866,.182,.958)
  k.disc(m.amber,[0,0,1.044],.725,.12,.866)
  k.disc(m.frame,[0,0,1.143],.553,.185,.696)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    const p=(d:number,z:number):Point=>[d*Math.cos(a),d*Math.sin(a),z]
    k.pipe(m.dark,p(.58,1.01),p(1.456,1.464),.025)
    k.pipe(m.alloy,p(.64,1.09),p(1.416,1.472),.04)
    k.pipe(m.gold,p(.62,.959),p(.826,1.223),.019)
    k.orb(m.dark,p(1.466,1.48),.038,1,8)
  }
  const profile=Array.from({length:45},(_,i)=>{
    const radius=R-(R-.134)*i/44
    return [radius,height(radius)]
  })
  k.lathe(m.mirror,profile,128,0,TAU,[Math.PI/2,0,0])
  k.ring(m.frame,[0,0,height(R)],R,.027,false,128)
  k.ring(m.dark,[0,0,height(R)-.035],R,.024,false,128)
  k.ring(m.alloy,[0,0,height(R)-.062],R-.006,.016,false,128)
  k.ring(m.dark,[0,0,height(R)+.005],R-.056,.004,false,128)
  const seam=metal(0xc8c7bf,.26,.51)
  for(let i=0;i<24;i++){
    const a=i*TAU/24
    const row:Point[]=[]
    for(let j=0;j<16;j++){
      const r=.218+j*.0815
      row.push([r*Math.cos(a),r*Math.sin(a),height(r)+.001])
    }
    k.wire(seam,row,.0023,16)
    k.disc(m.alloy,[1.464*Math.cos(a),1.464*Math.sin(a),1.522],.012,.043,.012,6)
  }
  for(const d of [.421,1.197])k.ring(seam,[0,0,height(d)+.001],d,.0026,false,100)
  k.disc(m.dark,[0,0,1.223],.211,.083,.241)
  k.disc(m.copper,[0,0,1.284],.163,.087,.198)
  k.disc(m.black,[0,0,1.4],.097,.23,.15)
  for(let i=0;i<7;i++)k.ring(m.gold,[0,0,1.29+i*.03],.152-.008*i,.008)
  k.disc(m.frame,[0,0,1.567],.169,.124,.086)
  k.disc(m.dark,[0,0,1.634],.133,.013)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+Math.PI/2
    const o=(r:number,z:number,t=0):Point=>[r*Math.cos(a+t),r*Math.sin(a+t),z]
    for(const s of [-1,1]){
      k.pipe(m.dark,o(1.354,height(1.354),s*.077),o(.126,2.465,s*.12),.014)
      k.pipe(m.frame,o(1.354,height(1.354),s*.077),o(1.206,1.618,s*.077),.025)
      k.disc(m.alloy,o(1.354,height(1.354),s*.077),.048,.065,.048,12)
    }
    k.pipe(m.alloy,o(.126,2.46),o(.44,2.212),.024)
    k.pipe(m.gold,o(1.33,1.476,.062),o(.155,2.445,.063),.006)
  }
  k.disc(m.thermal,[0,0,2.402],.155,.182,.18)
  k.disc(m.gold,[0,0,2.5],.142,.033)
  k.disc(m.black,[0,0,2.534],.115,.042,.146)
  k.disc(m.white,[0,0,2.557],.077,.019)
  return k.build()
}

function wingRoot(m:Finish,sign:number){
  const k=new Kit()
  k.pipe(m.dark,[sign*.926,0,0],[sign*1.334,0,0],.196,32)
  k.pipe(m.gold,[sign*1.13,0,0],[sign*1.272,0,0],.224,40)
  for(let i=0;i<5;i++)k.pipe(m.alloy,[sign*(1.116+i*.036),0,0],[sign*(1.13+i*.036),0,0],.235,28)
  return k.build()
}

function panel(m:Finish,s:number){
  const k=new Kit()
  const w=1.196,h=1.479,x=s*w*.5
  k.box(m.dark,[x,0,0],[w,h,.038])
  for(const sign of [-1,1]){
    k.plate(m.cell,[x,0,.021*sign],w-.043,h-.053,[0,sign<0?Math.PI:0,0])
    k.box(m.alloy,[x,sign*h/2,0],[w+.018,.023,.065])
    k.box(m.frame,[x+sign*w/2,0,0],[.021,h,.051])
    k.box(m.gold,[x,sign*h/2,.025],[w,.008,.028])
    for(const xx of [x-w*.47,x+w*.47]){
      k.box(m.amber,[xx,sign*h*.423,.022],[.062,.072,.036])
      k.cyl(m.frame,[xx,sign*h*.43,0],.024,.11,.024,8)
    }
    k.pipe(m.graphite,[x-w*.46,sign*.661,-.03],[x+w*.46,sign*.282,-.03],.011)
  }
  for(let j=-1;j<=1;j++){
    k.cyl(m.dark,[s*-.016,j*.511,0],.032,.224,.032,12)
    k.cyl(m.gold,[s*-.016,j*.511,0],.038,.075,.038,12)
  }
  return k.build()
}

function magnetometer(m:Finish,s:number){
  const k=new Kit()
  for(let i=0;i<5;i++){
    const t=i*.39
    k.pipe(i%2===0?m.alloy:m.dark,[0,t,0],[0,t+.39,0],.046-i*.006,10)
    k.cyl(m.gold,[0,t+.04,0],.056-i*.006,.041,.056-i*.006,12)
  }
  k.pipe(m.frame,[0,1.95,0],[0,2.91,0],.016,10,.006)
  k.box(m.black,[0,1.96,0],[.142,.14,.125])
  k.box(m.thermal,[0,1.96,.03],[.151,.126,.068])
  k.orb(m.gold,[0,2.905,0],.018)
  if(s<0)k.wire(m.copper,[[.04,.01,0],[.046,.8,.006],[.019,1.91,0]],.008)
  return k.build()
}

export class Probe {
  readonly root=new T.Group()
  private wing:T.Group[][]=[]
  private booms:T.Group[]=[]
  private plume:T.Sprite
  private jet:T.Mesh
  constructor(m:Finish){
    this.root.name='Astra'
    this.root.add(buildBus(m),reflector(m))
    for(const s of [-1,1]){
      const hub=wingRoot(m,s)
      this.root.add(hub)
      const panels:T.Group[]=[]
      const arm=new Kit()
      for(const l of [-1,1]){
        arm.pipe(m.dark,[0,0,0],[s*.56,l*.632,0],.032)
        arm.pipe(m.frame,[s*.1,l*.04,0],[s*.56,l*.306,0],.021)
        arm.pipe(m.copper,[s*.16,l*.078,.03],[s*.56,l*.124,.03],.012)
      }
      arm.pipe(m.alloy,[0,0,0],[s*.55,0,0],.072,24)
      arm.pipe(m.gold,[s*.12,0,0],[s*.258,0,0],.086,16)
      panels.push(arm.build(this.root));panels[0].position.set(s*1.31,0,-.07)
      for(let j=0;j<3;j++){
        const p=panel(m,s)
        p.position.set(s*(j===0?.58:1.254),0,0)
        panels[j].add(p)
        panels.push(p)
      }
      this.wing.push(panels)
      const boom=magnetometer(m,s)
      boom.position.set(s*.82,s*.79,-.97)
      this.root.add(boom);this.booms.push(boom)
    }
    const halo=canvasMap(256,256,c=>{
      const g=c.createRadialGradient(128,128,0,128,128,128)
      g.addColorStop(0,'#ffffff');g.addColorStop(.18,'#6dcfff99');g.addColorStop(.47,'#2679ff44');g.addColorStop(1,'#001aff00')
      c.fillStyle=g;c.fillRect(0,0,256,256)
    })
    this.plume=new T.Sprite(new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false}))
    this.plume.position.z=-2.08
    const beam=new T.CylinderGeometry(.96,.96,1,48,1,false).translate(0,-.5,0).rotateX(Math.PI*.5)
    this.jet=new T.Mesh(beam,new T.ShaderMaterial({
      uniforms:{power:{value:1},epoch:{value:0}},
      vertexShader:ionVertex,fragmentShader:ionFragment,
      depthWrite:false,blending:T.AdditiveBlending,transparent:true,side:T.FrontSide
    }))
    this.jet.position.z=-1.93
    this.root.add(this.plume,this.jet)
    this.deploy(1)
    this.thrust(0)
  }
  deploy(t:number){
    for(let i=0;i<2;i++){
      const s=i===0?-1:1
      const [axle,a,b,c]=this.wing[i]
      axle.rotation.x=s*rad*(4+8*smooth(.25,1,t))
      axle.rotation.y=s*1.27*(1-smooth(0,.44,t))
      a.rotation.y=s*.29*(1-smooth(.09,.52,t))
      b.rotation.y=-s*3.004*(1-smooth(.21,.85,t))
      c.rotation.y=s*2.965*(1-smooth(.34,.97,t))
      const boom=this.booms[i]
      boom.rotation.z=(i?0:Math.PI)-(i?.75:.44)*smooth(.35,1,t)
      boom.rotation.x=s*1.53*(1-smooth(.32,1,t))
      boom.scale.y=.38+.62*smooth(.44,1,t)
    }
  }
  thrust(p:number,epoch=0,blur=0){
    this.plume.visible=this.jet.visible=p>.005
    const halo=Math.hypot(2.16,blur)
    this.plume.scale.set(halo,halo,1)
    this.plume.material.opacity=p*.84*(2.16/halo)**.3
    this.jet.scale.z=1+p*4.21
    const u=(this.jet.material as T.ShaderMaterial).uniforms
    u.power.value=p
    u.epoch.value=epoch
  }
}
