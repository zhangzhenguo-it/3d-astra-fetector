// Numeric tests of the shipped density field, film camera and WebGL layers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {AU,crabPosition,eaglePosition,eagleLY,eagleBasis,eagleFront,eagleLegLY,lightYear,pillarsLegLY} from '../src/astrometry.ts'
import {eagleClassicStart} from '../src/approach.ts'
import {stellarLegs,stellarTransit,stops,flightEnd} from '../src/centauri.ts'
import {project} from '../src/cassiopeiaView.ts'
import {crabFraming,crabViews} from '../src/crabView.ts'
import {bow,bowRange,cluster,engine,globules,jetAxis,jetSpine,modelAU,modelLY,newborn,proto} from '../src/eagle.ts'
import {eagleAxes,eagleFraming,eagleViews,eagleWide} from '../src/eagleView.ts'
import {protostars} from '../src/eagleFactory.ts'
import {halfH,rad,V} from '../src/math.ts'
import {chapters} from '../src/mission.ts'
import {stellarCharts} from '../src/stellarChart.ts'

const near=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' vs '+b)
const sizes=[[320,568],[390,844],[430,932],[568,320],[844,390],[768,1024],[1024,768],[1280,720],[1920,1080],[2560,1080],[2560,1318]]
const W=208,H=320,D=384,row=W*H,volume=row*D
function densityModel(){
  const data=gunzipSync(readFileSync('public/media/eagle.bin'))
  const bank=2*volume,bankSize=176*160*192
  const counts=bank+2*bankSize+80**3*4
  // All four lower closures sit in a larger eroded cloud. Every outer
  // face of the auxiliary volume must be free of opaque material.
  const bankAt=(x,y,z)=>(data[bank+2*(x+88+176*(y+109+160*(z+80)))]-88)/7.5
  for(let i=0;i<bankSize;i++){
    const x=i%176,y=Math.floor(i/176)%160,z=Math.floor(i/(176*160))
    if(!x||!y||!z||x===175||y===159||z===191)assert.ok(data[bank+2*i]>140)
  }
  const maps=gunzipSync(readFileSync('public/media/eagle-light.bin'))
  const n=2048**2*4
  assert.equal(maps.length,2*n)
  for(const field of [maps.subarray(0,n),maps.subarray(n)]){
    for(let i=4;i<n;i++)field[i]+=field[i-4]
    let absorption=0,bright=0,dark=0
    for(let i=0;i<n;i+=4){
      if(field[i+2]>62)absorption++
      if(field[i+3]>162)bright++
      if(field[i+3]<94)dark++
    }
    assert.ok(Math.min(absorption,bright,dark)>6000,'Missing optical structure')
  }
  const plumes=data.readUInt32LE(counts),stars=data.readUInt32LE(counts+4)
  assert.equal(data.length,counts+8+(plumes+stars)*32)
  assert.ok(plumes>5000&&stars>24000)
  // A wide look back at the jets includes the whole Webb field. Stars
  // at its rectangular boundary must taper into the wider field.
  const starData=counts+8+plumes*32
  const c=Math.cos(37.6*rad),s=Math.sin(37.6*rad)
  let border=0,brightCore=0
  for(let i=starData;i<data.length;i+=32){
    if(data.readFloatLE(i+20)!==1)continue
    const x=data.readFloatLE(i)+1,y=data.readFloatLE(i+4)-12.4
    const u=606+16.15*(c*x+s*y),v=600-16.15*(c*y-s*x)
    const edge=Math.min(u,1199-u,v,1199-v)
    const flux=data.readFloatLE(i+12)
    if(edge<25){
      assert.ok(flux<.16,'Hard edge in infrared star field')
      border++
    }else if(edge>150&&flux>.5)brightCore++
  }
  assert.ok(border>200&&brightCore>200)
  function distance({x,y,z}){
    x=Math.floor(4*(x+26));y=Math.floor(4*(y+31));z=Math.floor(4*(z+30))
    if(x<0||x>=W||y<0||y>=H||z<0||z>=D)return Infinity
    return (data[2*(x+W*y+row*z)]-104)/28
  }
  // Flood-fill the negative side of the signed distance field. The camera
  // checks use the actual centers, peaks and feet found in the asset.
  const cells=new Int32Array(1e6),clouds=[]
  const offsets=[1,-1,W,-W,row,-row]
  // The second channel is exposure. Reuse it as a visited flag.
  for(let i=1;i<2*volume;i+=2)data[i]=0
  for(let i=0;i<volume;i++){
    if(data[2*i]>=104||data[2*i+1])continue
    let count=1,top=-Infinity,base=Infinity
    const tip=V(),foot=V(),center=V()
    cells[0]=i
    data[2*i+1]=1
    for(let j=0;j<count;j++){
      const n=cells[j],x=(n%W+.5)/4-26,y=(Math.floor(n/W)%H+.5)/4-31,z=(Math.floor(n/row)+.5)/4-30
      if(y>top){top=y;tip.set(x,y,z)}
      if(y<base){base=y;foot.set(x,y,z)}
      center.x+=x;center.y+=y;center.z+=z
      for(const dx of offsets){
        const k=2*(n+dx)
        if(data[k]<104&&!data[k+1]){
          data[k+1]=1
          cells[count++]=n+dx
          assert.ok(count<cells.length)
        }
      }
    }
    if(count<=100)continue
    // Check the whole underside, not just the lowest point. The broad
    // cloud must enclose every dense voxel in the lowest model unit.
    for(let j=0;j<count;j++){
      const n=cells[j],y=(Math.floor(n/W)%H+.5)/4-31
      if(y>base+1)continue
      const x=Math.floor((n%W)/4)-26,z=Math.floor(n/(4*row))-30
      if(bankAt(x,Math.floor(y),z)>=0)throw Error('Exposed base at '+[x,y,z])
    }
    clouds.push({count,tip,foot,center:center.divideScalar(count)})
  }
  return {clouds:clouds.sort((a,b)=>a.center.z-b.center.z),distance,sources:protostars(data)}
}
export function testEagleGeometry(){
  const {distance,clouds,sources}=densityModel()
  assert.equal(stops.eagleFactory,3621)
  assert.equal(stops.eagleYoung-stops.eagleFactory,32)
  assert.equal(sources.length,166)
  assert.equal(sources.filter(s=>s.jet>0).length,12)
  for(const source of sources){
    assert.ok(distance(source.offset.clone().add(proto))< -source.radius,'Star outside the central pillar')
    near(source.pole.length(),1)
  }
  assert.equal(clouds.length,4)
  const [rear,nearer]=clouds
  near((rear.tip.y-rear.foot.y)*modelLY,4,.03)
  assert.ok(distance(proto)<-.4&&distance(newborn)>.12&&distance(engine)<-.8&&distance(bow)>3)
  for(const {root,head,radius,length} of globules){
    assert.ok(Math.abs(distance(root))<.14&&distance(head)>radius)
    near(head.distanceTo(root),length)
    near(head.distanceTo(cluster)+length,root.distanceTo(cluster))
  }
  near(globules[0].radius*2*modelAU,1020)
  near(eagleLY,6500)
  near(eaglePosition.length(),6500)
  near(crabPosition.distanceTo(eaglePosition),12912.07927,.00001)
  near(eagleBasis.x.clone().cross(eagleBasis.y).distanceTo(eagleBasis.z),0)
  const index=stellarLegs.findIndex(l=>l.to==='eagle')
  const leg=stellarLegs[index],map=stellarCharts[index],first=leg.start
  assert.equal(leg.from,'crab')
  near(leg.length/lightYear,eagleLegLY)
  near(pillarsLegLY-eagleLegLY,eagleFront)
  near(stops.eagle-stops.toEagle,144)
  near(stellarTransit(eagleClassicStart).toKm/AU,50)
  near(map.bar,1000*lightYear)
  const sun=map.labels.find(l=>l.id==='sol').p
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/(map.scale*lightYear)
  near(dist(map.a,sun),6500)
  near(dist(map.a,map.b),eagleLegLY)
  near(dist(map.a,map.b.map((x,i)=>x+(x-map.a[i])*eagleFront/eagleLegLY)),pillarsLegLY)
  const rim=[...clouds.flatMap(c=>[c.tip,c.foot])]
  const poles=[engine,bow,engine.clone().addScaledVector(jetAxis,-bowRange)]
  for(const [w,h] of sizes){
    const ar=w/h,a=eagleAxes(ar)
    const old=crabViews(first,ar,a.previous,h)
    let prev=eagleViews(first,ar,a,h)
    near(prev.sky.distanceTo(old.sky),0)
    near(prev.q.angleTo(old.q),0)
    near(prev.zoom,old.zoom)
    assert.deepEqual(crabFraming(first,ar,h),eagleFraming(first,ar,h))
    let wide=0,pan=0,inside=0,eye=Infinity,firstKnot=0,edgeTime=0
    const separation=[],survey=[]
    for(let frame=1;frame<=(flightEnd-first)*60;frame++){
      const sec=first+frame/60,v=eagleViews(sec,ar,a,h),t=v.t,ship=eagleFraming(sec,ar,h)
      const speed=v.q.angleTo(prev.q)*60/rad
      assert.ok(speed<19&&(frame===1||Math.abs(speed-pan)<.32),'Pan at '+sec+' on '+w)
      assert.ok(v.observer.distanceTo(prev.observer)<.015*v.r&&Math.abs(Math.log(v.zoom/prev.zoom))<.011,'Jump at '+sec)
      assert.ok(Math.abs(ship.x)<.38&&Math.abs(ship.y)<.41&&ship.z>22)
      if(sec<=stops.eagle){
        near(v.km/stellarTransit(sec).toKm,1)
        near(v.sky.distanceTo(a.marker),v.km/lightYear)
        assert.ok(v.km<prev.km)
      }
      if(sec>=stops.toEagle+39&&sec<stops.toEagle+76){
        assert.ok(eagleWide(sec)>.999&&ship.z>1300&&speed<.22&&v.km>3850*lightYear)
        wide++
      }
      if(distance(v.observer)<.13){
        assert.ok(t>232&&t<357,'Hit a pillar at '+t)
        inside++
      }
      const overview=t>=75&&t<=92||t>=122&&t<=138||t>=492&&t<=496
      const jets=t>=398&&t<=412
      if(overview||jets){
        const q=v.camera.clone().invert()
        const draw=p=>project(p.clone().sub(v.observer).applyQuaternion(q),ar,v.zoom)
        for(const p of overview?rim:poles){
          const {visible,x,y}=draw(p)
          assert.ok(visible&&Math.max(Math.abs(x),Math.abs(y))<.47,'Clipped at '+t+' on '+w)
          assert.ok(Math.hypot((x-ship.x)*ar,y-ship.y)>7/ship.z,'Obscured at '+t+' on '+w)
        }
        if(t===81||t===132||t===494)separation.push(Math.abs(draw(rear.center).x-draw(nearer.center).x))
      }
      if(t>=177&&t<=205){
        const {head,radius}=globules[0]
        const offset=head.clone().sub(v.observer)
        const r=radius*v.zoom/(2*halfH*offset.length())
        const {visible,x,y}=project(offset.applyQuaternion(v.camera.clone().invert()),ar,v.zoom)
        assert.ok(visible&&Math.max(Math.abs(x)+r/ar,Math.abs(y)+r)<.4)
        assert.ok(Math.hypot((x-ship.x)*ar,y-ship.y)>r+7/ship.z,'Obscured globule at '+t+' on '+w)
      }
      if(t>=243&&t<=287){
        const angle=Math.abs(v.diskEye.clone().normalize().dot(V(.32,.92,.22).normalize()))
        if(angle<Math.sin(6*rad)){
          assert.ok(v.diskEye.length()>144,'Entered the opaque disk at '+t)
          edgeTime++
        }
      }
      if(t>=284&&t<=318){
        const d=v.diskEye.length(),f=2*halfH/v.zoom
        const halfAngle=Math.asin(.0146/d)
        // The stellar limb spans a cone. A projected planar disc misses
        // the top edge on small landscape screens during the close pass.
        for(const [p,span] of [[v.core.y,1],[v.core.x,ar]]){
          const limb=Math.tan(Math.atan(Math.abs(p)*span*f)+halfAngle)/(f*span)
          assert.ok(limb<.46,'Clipped protostar at '+t+' on '+w)
        }
        assert.ok(Math.hypot((v.core.x-ship.x)*ar,v.core.y-ship.y)>7/ship.z+Math.tan(halfAngle)/f,
          'Probe on protostar at '+t+' on '+w)
        eye=Math.min(eye,d)
      }
      if(t>=328&&t<=352){
        assert.ok(v.inside===1&&v.ir===1&&v.r>prev.r,'Left the nursery too early')
        near(v.aim.distanceTo(proto),0)
        assert.ok(Math.hypot((v.core.x-ship.x)*ar,v.core.y-ship.y)>7/ship.z+.04)
        if(frame%30===0){
          const q=v.camera.clone().invert(),points=[]
          let resolved=0
          for(const a of sources){
            const p=a.offset.clone().add(proto).sub(v.observer).applyQuaternion(q)
            const {visible,x,y}=project(p,ar,v.zoom)
            const r=a.radius*v.zoom/(2*halfH*p.length())
            if(!visible||Math.max(Math.abs(x)+r/ar,Math.abs(y)+r)>.48)continue
            points.push(-p.z)
            if(r>.018*Math.min(ar,1))resolved++
            const central=144/modelAU*v.zoom/(2*halfH*v.r)
            assert.ok(Math.hypot((v.core.x-x)*ar,v.core.y-y)>r+central,'Lost the first disk at '+t)
          }
          if(t>=344&&t<=351){
            assert.ok(points.length>=61&&resolved>=6,'Too few disks in view at '+t+' on '+w+': '+points.length+'/'+resolved)
            assert.ok(Math.max(...points)-Math.min(...points)>1,'Collapsed depth in the nursery')
          }
          if(t===330||t===346)survey.push(points.length)
        }
      }
      if(t>=415&&t<=446){
        assert.ok(v.knot>=firstKnot)
        firstKnot=v.knot
        near(v.aim.distanceTo(jetSpine(v.knot)),0)
      }
      prev=v
      pan=speed
    }
    assert.ok(survey[1]>2*survey[0],'The retreat must reveal neighbouring systems')
    assert.equal(wide,37*60)
    assert.ok(edgeTime>2*60&&edgeTime<7*60)
    assert.ok(inside>119*60&&inside<121*60)
    assert.ok(eye>.055&&eye<.061)
    near(firstKnot,bowRange)
    assert.ok(separation[1]>5*Math.max(separation[0],separation[2]))
    assert.ok(prev.r*modelLY>6000)
  }
  console.log('M16. Four separate volumes, 37 s hold, clear tips, accretion and both jet lobes across '+sizes.length+' viewports.')
}

export async function testEagle(page){
  const results=await page.evaluate(async ({start,entry,back})=>{
    const {cinema:c,journey:j}=stage
    await astra.frame(entry)
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const g=j.eagle,r=c.renderer,gl=r.getContext()
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    let time,base
    const stats={},white=[],exposure=[],continuity={},structure={}
    function read(){
      c.draw(time)
      const bytes=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      if(gl.getError()||gl.isContextLost())throw Error('M16 shader error at '+time)
      return bytes
    }
    async function frame(t){
      time=start+t
      await astra.frame(time)
      if(!g.root.visible||Math.abs(g.u.age.value-t)>.001&&t>=-10)throw Error('M16 clock at '+time)
      if(!!c.backdrop!==(g.layers.pillars.visible||g.layers.gas.visible))throw Error('Old dust layers at '+time)
      base=read()
      let clipped=0,integral=0
      for(let i=0;i<base.length;i+=4){
        if(Math.min(base[i],base[i+1],base[i+2])>=245)clipped++
        integral+=.25*base[i]+.6*base[i+1]+.15*base[i+2]
      }
      white.push(clipped/(w*h));exposure.push(integral/(w*h))
    }
    function delta(name,bytes){
      let peak=0,total=0,hit=0
      for(let i=0;i<base.length;i+=4){
        const d=Math.max(Math.abs(base[i]-bytes[i]),Math.abs(base[i+1]-bytes[i+1]),Math.abs(base[i+2]-bytes[i+2]))
        peak=Math.max(peak,d)
        total+=d
        if(d>=4)hit++
      }
      stats[name]=[peak,+((total/(w*h)).toFixed(4)),hit]
    }
    function diff(name,obj,key='visible',off=false){
      const saved=obj[key]
      if(saved===off)throw Error('Missing '+name+' at '+time)
      obj[key]=off
      try{
        const other=read()
        delta(name,other)
        return other
      }finally{obj[key]=saved}
    }
    // Count resolved disks in the actual film output. A star point or
    // several bright pixels in a jet cannot satisfy the outer-ring test.
    function resolvedDisks(without){
      const {eye,proto,sensor,focal,field}=g.u
      const centers=g.population.disks.geometry.getAttribute('centerRadius')
      const inverse=sensor.value.clone().transpose()
      let count=0
      for(let i=0;i<centers.count;i++){
        const p=eye.value.clone().fromBufferAttribute(centers,i).add(proto.value).sub(eye.value).applyMatrix3(inverse)
        if(p.z>=0)continue
        const x=w*(.5-.5*p.x/p.z/field.value.x),y=h*(.5-.5*p.y/p.z/field.value.y)
        const r=focal.value*centers.getW(i)/p.length()
        if(x<r||x>w-r||y<r||y>h-r)continue
        let center=false,edge=0
        for(let v=Math.floor(y-r);v<y+r;v++)for(let u=Math.floor(x-r);u<x+r;u++){
          const d=Math.hypot(u+.5-x,v+.5-y)/r
          if(d>1)continue
          const k=4*(v*w+u)
          const diff=Math.max(Math.abs(base[k]-without[k]),Math.abs(base[k+1]-without[k+1]),Math.abs(base[k+2]-without[k+2]))
          if(d<.3&&diff>30)center=true
          if(d>.38&&diff>19)edge++
        }
        if(center&&edge>=10)count++
      }
      return count
    }
    // Separate the gas from star points, vehicle edges and film grain.
    // Re-test the first shared ray sample at the crest and both ends of
    // the optically enclosed part of the flight. None may change the
    // entire sensor's exposure on crossing a numerical threshold.
    const luma=(a,i)=>.25*a[i]+.6*a[i+1]+.15*a[i+2]
    function gas(t){
      time=start+t
      stage.start()
      j.draw(time)
      for(const item of c.scene.children)if(item!==g.root)item.visible=false
      g.stars.visible=g.field.visible=g.past.visible=false
      for(const light of c.flares)light.z=0
      return read()
    }
    // The earlier blurred nebula still had plenty of bright stars.
    // Measure detail only in luminous gas, with stars, film grain and
    // vehicle removed. Require broad contrast as well as fine ridges.
    function checkStructure(t){
      const a=gas(t),step=3*4,row=step*w
      let n=0,sum=0,squares=0,detail=0
      for(let y=3;y<h-3;y+=2)for(let x=3;x<w-3;x+=2){
        const i=(y*w+x)*4,L=luma(a,i)
        if(L<40)continue
        n++
        sum+=L
        squares+=L*L
        detail+=Math.abs(L-.25*(luma(a,i-step)+luma(a,i+step)+luma(a,i-row)+luma(a,i+row)))
      }
      const deviation=Math.sqrt(squares/n-(sum/n)**2)
      structure[t]=[n,+deviation.toFixed(2),+(detail/n).toFixed(2)]
      if(!(n>w*h*.001&&deviation>21&&detail/n>(t<0?3.6:1.9))){
        throw Error('M16 lost optical structure at '+t+': '+structure[t])
      }
    }
    // An unresolved star's core may have left the frame while its rays
    // are still visible. Sweep one of the real OB stars past the edge.
    function starAtEdge(){
      gas(41)
      const mesh=g.stars,geo=mesh.geometry,u=g.u
      const attr=geo.getAttribute('intensity'),data=attr.data,n=geo.instanceCount
      const first=data.array.slice(0,data.stride)
      const show=g.root.children.map(item=>item.visible)
      let key=0
      for(let i=1;i<n;i++)if(attr.getX(i)>attr.getX(key))key=i
      try{
        for(const item of g.root.children)item.visible=item===mesh
        geo.instanceCount=1
        data.array.copyWithin(0,key*data.stride,(key+1)*data.stride)
        data.needsUpdate=true
        u.sensor.value.identity()
        u.fade.value=0
        const light=[0,3,11,128].map(x=>{
          const eye=u.eye.value.fromArray(data.array)
          eye.z+=217
          eye.x-=217*u.field.value.x*(1+2*x/w)
          const bytes=read()
          let sum=0
          for(let row=Math.floor(h/2)-48;row<h/2+48;row++){
            for(let i=w-48;i<w;i++)sum+=bytes[(row*w+i)*4+2]
          }
          return sum
        })
        if(!(light[0]>light[1]&&light[1]>light[2]&&light[2]>light[3]+200)){
          throw Error('NGC 6611 diffraction cut off at screen boundary: '+light)
        }
        continuity.limb=light
      }finally{
        data.array.set(first)
        data.needsUpdate=true
        geo.instanceCount=n
        g.root.children.forEach((item,i)=>item.visible=show[i])
      }
    }
    function checkMotion(){
      const grain=c.finish.uniforms.grain
      const saved=grain.value,priorTime=time
      const visible=new Map(c.scene.children.map(obj=>[obj,obj.visible]))
      grain.value=0
      try{
        for(const t of [-30,-10,81,132,494])checkStructure(t)
        for(const t of [190.05,238.99,328,334,351.99,352,357.99]){
          const a=gas(t),b=gas(t+1/60)
          let delta=0
          for(let i=0;i<a.length;i+=4)delta+=luma(a,i)-luma(b,i)
          const change=Math.abs(delta)/(w*h)
          if(change>.68)throw Error('M16 exposure step at '+t+': '+change)
          continuity[t]=+change.toFixed(3)
        }
        for(const t of [268,284,306]){
          // Keep the camera fixed. Resolve physical rotation separately
          // from single-frame flashes of opposing sign at a fine scale.
          const a=gas(t)
          g.u.age.value=t+1/60
          const b=read()
          g.u.age.value=t+2/60
          const d=read()
          let reverse=0,travel=0
          for(let i=0;i<a.length;i+=4){
            const x=luma(a,i),y=luma(b,i),z=luma(d,i)
            if((y-x)*(z-y)<0&&Math.min(Math.abs(x-y),Math.abs(z-y))>12)reverse++
            travel+=Math.abs(x-z)
          }
          const fraction=reverse/(w*h)
          if(fraction>.013||travel/(w*h)<.04)throw Error('M16 fine motion at '+t+': '+fraction)
          continuity[t]=+fraction.toFixed(5)
        }
        starAtEdge()
      }finally{
        grain.value=saved
        for(const [obj,flag] of visible)obj.visible=flag
        time=priorTime
        stage.fly(time)
      }
    }
    function oneJet(name,sign){
      // Suppress one outward lobe at a time, including its shock.
      const copies=[]
      try{
        for(const mesh of [g.streams.jets,g.streams.shocks,g.streams.tails]){
          const attr=mesh.geometry.getAttribute('line'),axis=mesh.geometry.getAttribute('path')
          copies.push([attr,attr.array.slice()])
          for(let i=0;i<attr.count;i++)if(axis.getX(i)===sign)attr.setComponent(i,mesh===g.streams.jets?1:0,0)
          attr.needsUpdate=true
        }
        delta(name,read())
      }finally{
        for(const [attr,data] of copies){attr.array.set(data);attr.needsUpdate=true}
      }
    }
    await frame(-78)
    diff('glint',stage.craft.root)
    diff('nearby',g.field)
    await frame(-30)
    diff('outerFilaments',g.layers.gas)
    await frame(entry-start)
    diff('gas',g.layers.gas)
    diff('approach',stage.craft.root)
    await frame(41)
    diff('cluster',g.stars)
    diff('winds',g.winds.mesh)
    await frame(81)
    diff('columns',g.layers.pillars)
    const front=base
    await frame(132)
    diff('profile',g.layers.pillars)
    await frame(188)
    diff('evaporation',g.plumes)
    diff('drift',g.u.age,'value',g.u.age.value+.64)
    await frame(194)
    diff('globules',g.eggs.mesh)
    const ridge=base
    await frame(222)
    diff('infant',g.red.mesh)
    diff('spectral',g.u.infrared,'value',0)
    await frame(250)
    diff('inflow',g.streams.feeding)
    diff('disk',g.disk)
    diff('rotation',g.u.age,'value',g.u.age.value+1.3)
    const core=base
    await frame(268)
    diff('edge',g.disk)
    await frame(305)
    diff('surface',g.disk)
    diff('funnels',g.streams.funnels)
    diff('arches',g.streams.arches)
    await frame(338)
    diff('firstDisk',g.disk)
    await frame(346)
    const resolved=resolvedDisks(diff('formingStars',g.population.disks))
    diff('shortJets',g.population.jets)
    diff('feedingStreams',g.population.feeding)
    diff('filaments',g.u.factory,'value',0)
    diff('diskSpin',g.u.age,'value',346.8)
    const family=base
    await frame(358)
    if(g.population.disks.visible||g.population.jets.visible||g.population.feeding.visible)throw Error('Protostars leaking beyond the pillar')
    await frame(383)
    diff('newborn',g.emerging.mesh)
    diff('cavity',g.winds.mesh)
    await frame(406)
    oneJet('jetA',1)
    oneJet('jetB',-1)
    await frame(434)
    diff('knot',g.u.knot,'value',0)
    await frame(446)
    diff('shock',g.streams.shocks)
    diff('burst',g.u.age,'value',449)
    await frame(451)
    diff('trailingGas',g.streams.tails)
    await frame(494)
    diff('return',g.layers.pillars)
    checkMotion()
    await frame(250)
    delta('coreReplay',core)
    await frame(194)
    delta('ridgeReplay',ridge)
    await frame(346)
    delta('familyReplay',family)
    await astra.frame(back)
    if(g.root.visible||g.layers.a.width!==1||g.layers.b.width!==1)throw Error('M16 layers did not release on return to M1')
    await frame(81)
    delta('replay',front)
    return {stats,continuity,structure,resolved,peak:Math.max(...white),bright:Math.max(...exposure),dark:Math.min(...exposure.slice(1))}
  },{start:stops.eagle,entry:eagleClassicStart,back:stops.crabGuest-8})
  console.log('M16 WebGL',JSON.stringify(results))
  assert.ok(results.resolved>=40,'Too few stars with individually resolved disks')
  assert.ok(results.stats.formingStars[1]>1&&results.stats.diskSpin[1]>.06&&results.stats.filaments[1]>3)
  for(const [key,[peak,mean,count]] of Object.entries(results.stats)){
    if(key.toLowerCase().endsWith('replay'))assert.ok(mean<.14,key+' did not reproduce')
    else assert.ok(peak>6&&count>1,key+' not resolved')
  }
  assert.ok(results.peak<.045&&results.dark>6&&results.bright<202)
}

export async function testEagleLayout(page){
  const times=chapters.filter(ch=>ch.id.startsWith('eagle')).map(ch=>[ch.id,ch.start+3])
  const first=page.viewportSize()
  try{
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,width/height)
      await page.evaluate(async times=>{
        for(const [id,t] of times){
          await astra.frame(t)
          const panel=document.getElementById('observation'),title=document.querySelector('.titles')
          const r=panel.getBoundingClientRect(),b=title.getBoundingClientRect()
          const fail=part=>{throw Error(id+' '+innerWidth+'×'+innerHeight+' '+part)}
          if(panel.hidden||panel.dataset.body!==id||r.left<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||r.top<0||
            panel.scrollWidth>panel.clientWidth+1||r.left<b.right-.1&&r.top<b.bottom-.1)fail('panel '+panel.textContent)
          for(const item of [...panel.querySelectorAll('dd,dt,strong'),...title.querySelectorAll('h2,.caption-lines span')]){
            const bounds=item.getBoundingClientRect()
            if(bounds.left<-.1||bounds.right>innerWidth+.1||bounds.top<0||bounds.bottom>innerHeight+.1||
              item.scrollWidth>item.clientWidth+2)fail(item.textContent)
          }
        }
      },times)
    }
  }finally{
    await page.setViewportSize(first)
    await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,first.width/first.height)
  }
  console.log('M16. Titles, captions and observations fit '+sizes.length+' viewports.')
}
