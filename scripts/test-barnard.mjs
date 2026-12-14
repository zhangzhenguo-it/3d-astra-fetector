// Geometry checks are independent of the browser. Browser checks below
// sample luminance and motion in GPU memory, without making any captures.
import assert from 'node:assert/strict'
import {Euler} from 'three'
import {stellarKeyTime,stellarScreenTime as playback} from '../src/stellarClock.ts'
import {barnardLegLY,barnardLY,barnardTurn,binaryLY,lightYear,AU} from '../src/astrometry.ts'
import {barnardIds,barnardPlanets,barnardPosition,barnardWorlds,barnardStops as stops} from '../src/barnard.ts'
import {barnardAxes,barnardDistance,barnardFraming,barnardSky,barnardViews,closeView,features,portraitLift,surfacePose} from '../src/barnardView.ts'
import {discAtRange,stellarLegs,stellarTransit,stellarWindows,stops as schedule} from '../src/centauri.ts'
import {activePole,centauriAxis,orientArc,starMotion,stellarSpin} from '../src/centauriView.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {halfH,rad,screen,TAU} from '../src/math.ts'
import {quartetDay} from '../src/quartet.ts'
import {chapterAt,titleAt} from '../src/mission.ts'
import {observationAt} from '../src/observations.ts'

const ratios=[.4,390/844,9/16,.75,.93,1,1.16,4/3,1.5,16/9,21/9,32/9]
const arrivals=stellarWindows.filter(w=>barnardIds.includes(w.id))
const close=(a,b,err=1e-6)=>assert.ok(Math.abs(a-b)<err,a+' vs '+b)
const ray=(body,ar)=>screen(body.x,body.y,1,ar).normalize()
const size=v=>Math.atan(halfH*v.d)
const camera=(t,ar)=>{
  const {x,y,z}=barnardFraming(t,ar)
  const ship=screen(x,y,z,ar)
  return {ship,wing:Math.asin(6.05/ship.length()),z}
}
function checkCrossing(ar){
  const axes=barnardAxes(ar)
  close(axes.start.length(),binaryLY)
  close(axes.axis.angleTo(centauriAxis(ar)),barnardTurn)
  close(axes.start.clone().addScaledVector(axes.axis,barnardLegLY).length(),barnardLY)
  const near=camera(playback(1139),ar).z
  let previous=0,held=0
  const end=playback(1196)
  for(let frame=Math.ceil(playback(1139)*60);frame<=end*60;frame++){
    const t=frame/60,{ship,wing,z}=camera(t,ar)
    const f=stellarTransit(t),sky=barnardSky(t,ar,axes.axis)
    const [a,b,c]=sky
    const target=barnardViews(t,ar,f,axes,sky).list.find(v=>v.id==='barnard')
    const point=ray(target,ar)
    assert.ok(point.angleTo(ship)>size(target)+wing+.008,'Wing over GJ 699 at '+t+' ar '+ar)
    assert.ok(point.applyEuler(new Euler(b,a,c,'YXZ')).angleTo(axes.axis)<1e-6)
    if(previous)assert.ok(Math.abs(Math.log(previous/z))<.034,'Scale jump at '+t)
    previous=z
    if(t>=stops.outbound+12.5&&t<=stops.outbound+17.5){
      held++
      assert.ok(z>14*near&&target.d<.000001,'Shortened crossing at '+t)
    }
  }
  assert.ok(held>=5*60,'Insufficient wide shot of the flight to Barnard')
  assert.ok(camera(playback(1187),ar).z<1.3*near)
  close(barnardDistance(stops.transfer,stellarTransit(stops.transfer)),0)
  close(barnardDistance(stops.barnard,null),barnardLegLY)
}
// Matching two poses still allows a stop on both sides of the join.
// Measure the displayed trajectory at playback cadence, including the
// physical transfer, the close pass and e's handover to the orbital view.
function checkMotion(ar){
  const axes=barnardAxes(ar),dt=1/60
  for(const {id,start,end} of arrivals){
    const sample=t=>{
      const sky=barnardSky(t,ar,axes.axis)
      const {x,y,d}=barnardViews(t,ar,stellarTransit(t),axes,sky).list.find(v=>v.id===id)
      return {pose:[x*ar,y,d,...sky.slice(0,3)],d}
    }
    for(const t of [start,end]){
      const sign=t===start?1:-1
      const a=sample(t-dt),b=sample(t),c=sample(t+dt)
      for(const delta of [b.d-a.d,c.d-b.d]){
        assert.ok(sign*delta>.1*b.d*dt,'Stopped lens at '+t+' ar '+ar)
      }
      for(let i=0;i<b.pose.length;i++){
        const jump=(c.pose[i]-b.pose[i])-(b.pose[i]-a.pose[i])
        assert.ok(Math.abs(jump)<.006*dt,'Velocity break on axis '+i+' at '+t+' ar '+ar)
      }
    }
    // No parked background or coast to a standstill in the last three
    // seconds before acquisition or the first three seconds afterwards.
    let prev=sample(start-3)
    for(let i=-179;i<=180;i++){
      const t=start+i*dt,now=sample(t)
      const spin=Math.hypot(...now.pose.slice(3).map((v,j)=>v-prev.pose[j+3]))
      assert.ok(spin>.3*rad*dt,'Stationary sky at '+t+' ar '+ar)
      assert.ok(now.d-prev.d>.08*dt*prev.d,'Arrival hesitation at '+t+' ar '+ar)
      prev=now
    }
  }
}
function checkVisits(ar){
  for(const {id,start,end} of arrivals){
    let last=0,seconds=0
    const star=id==='barnard',apex=star?starMotion.barnard.apex:features[id].time
    for(let frame=start*60;frame<=end*60;frame++){
      const t=frame/60
      const view=barnardViews(t,ar).list.find(p=>p.id===id)
      assert.ok(view&&view.d>0&&view.depth>1000,'Missing '+id+' at '+t)
      if(!last)assert.ok(view.d<.3&&Math.abs(view.x)+view.d/(2*ar)<.463)
      else assert.ok(Math.abs(last-view.d)<.36/60,'Lens jump at '+t+' in '+ar)
      if(view.d>1.09)seconds+=1/60
      last=view.d
      const key=stellarKeyTime(t)
      if(Math.abs(key-apex)>.99)continue
      const {ship,wing}=camera(t,ar)
      const normal=star?activePole.clone().applyEuler(stellarSpin(id,key)).applyQuaternion(orientArc(id,ar,closeView(id,apex,ar))):
        features[id].centre.clone().applyQuaternion(surfacePose(id,key,ar))
      const p=ray(view,ar),r=Math.sin(size(view))
      assert.ok(-p.dot(normal)>r-.01,'Landmark over horizon on '+id+' at '+t)
      const point=p.addScaledVector(normal,r)
      assert.ok(point.angleTo(ship)>wing+.02,'Obscured feature '+id)
      const u=-point.x/(2*point.z*ar*halfH),v=-point.y/(2*point.z*halfH)
      assert.ok(Math.max(Math.abs(u),Math.abs(v))<.44,'Clipped '+id+' feature at '+ar)
      if(key===apex&&!star){
        close(normal.dot(view.light),features[id].grazing)
        close(u,id==='barnardB'?-.045:0)
        close(v,.011+portraitLift(ar))
      }
    }
    assert.ok(seconds>8&&last<.6,id+' lacks a close pass at '+ar)
  }
}
function checkOverview(ar){
  // First follow the shrinking outer world. Then require a clear view of
  // all the illuminated bodies for 11 s with neither captions nor data.
  let last=.6
  for(let frame=stops.quartet*60;frame<=schedule.toSirius*60;frame++){
    const t=frame/60,{ship,wing}=camera(t,ar)
    const {list,system}=barnardViews(t,ar)
    if(t<=stops.quartet+8){
      const e=list.find(v=>v.id==='barnardE')
      assert.ok(e.d<last+.00001&&e.depth>500,'Jump on leaving e at '+t)
      last=e.d
    }
    if(t>=stops.quartet+9){
      assert.equal(list.length,5)
      if(frame%12===0)for(let i=0;i<96;i++){
        const p=system.at('barnardE',TAU*i/96)
        const x=-p.x/(2*halfH*p.z*ar),y=-p.y/(2*halfH*p.z)
        assert.ok(Math.max(Math.abs(x),Math.abs(y))<.481,'Clipped outer orbit at '+t+' ar '+ar)
      }
    }
    if(t>=stops.quartet+20&&t<schedule.toSirius){
      assert.equal(titleAt(chapterAt(t),t,true,false).title,0)
      assert.equal(observationAt(t),undefined)
      assert.equal(system.lines,1)
    }
    for(const v of list){
      if(t<stops.quartet+9&&v.id!=='barnardE'&&v.id!=='barnard')continue
      assert.ok(Math.abs(v.x)+v.d/(2*ar)<.49&&Math.abs(v.y)+v.d/2<.49,'Clipped '+v.id+' at '+t+' ar '+ar)
      assert.ok(ray(v,ar).angleTo(ship)>size(v)+wing+.003,'Probe blocks '+v.id+' at '+t+' ar '+ar)
      if(t<stops.quartet+9)continue
      const p=system.body(v.id).position
      close(p.length(),v.depth)
      for(const b of list){
        if(v!==b)assert.ok(p.angleTo(system.body(b.id).position)>size(v)+size(b),'Eclipse at '+t+' ar '+ar)
      }
      if(v.id==='barnard')continue
      const model=barnardPlanets[v.id]
      const angle=model.phase*rad+TAU*system.day/model.days
      close(system.at(v.id,angle).distanceTo(p),0)
      close(p.distanceTo(system.centre)/system.axis,model.axis/barnardPlanets.barnardE.axis)
      close(v.light.angleTo(system.centre.clone().sub(p)),0)
    }
  }
}
export function testBarnardGeometry(){
  close(barnardLY,5.9629,.0001)
  close(barnardLegLY,6.4692,.0001)
  close(barnardTurn/rad,116.599,.001)
  assert.deepEqual(arrivals.map(w=>w.id),barnardIds)
  assert.deepEqual(barnardWorlds.map(id=>barnardPlanets[id].days),[2.3402,3.1542,4.1244,6.7392])
  close(quartetDay(0),0)
  close(quartetDay(31),barnardPlanets.barnardE.days)
  for(const id of barnardWorlds){
    const p=barnardPlanets[id]
    close(barnardPosition(id).length(),p.axis*AU)
    close(barnardPosition(id,p.days).distanceTo(barnardPosition(id)),0)
  }
  for(const [i,l] of stellarLegs.entries()){
    if(!barnardIds.includes(l.to))continue
    const {a,b,scale,paths,bar}=stellarCharts[i]
    close(Math.hypot(a[0]-b[0],a[1]-b[1]),l.length*scale)
    if(l.from==='centauri'){
      close(l.length/lightYear,barnardLegLY)
      assert.equal(bar,lightYear)
    }else{
      assert.equal(paths.length,4)
      close(l.length,barnardPosition(l.from).distanceTo(barnardPosition(l.to)))
      assert.equal(l.simulation,l.from!=='barnard')
    }
    let km=Infinity,last=0,visible=0
    for(let frame=l.start*60;frame<=l.end*60;frame++){
      const t=frame/60,f=stellarTransit(t)
      const {list}=barnardViews(t,16/9,f)
      const from=list.find(v=>v.id===l.from),to=list.find(v=>v.id===l.to)
      assert.ok(f.toKm<=km+.001&&f.toKm>0)
      close((f.fromKm+f.toKm)/l.length,1)
      if(from)close(from.d,discAtRange(l.from,f.fromKm))
      if(to){
        close(to.d,discAtRange(l.to,f.toKm))
        if(last)assert.ok(to.d>=last-1e-7&&to.d-last<.16/60,'Abrupt arrival '+l.to)
        last=to.d
        if(Math.abs(to.x)<.45&&to.d<.1)visible+=1/60
      }
      if(t>l.navigation[0]&&t<l.navigation[3])assert.equal(observationAt(t),undefined)
      km=f.toKm
    }
    close(last,l.enter)
    assert.ok(visible>(l.to==='barnard'?.88*(l.end-l.start):4),'Missing approach to '+l.to)
    for(const t of [l.start,l.end]){
      if(t===stops.transfer)continue
      const before=barnardViews(t-.00001,16/9).list,after=barnardViews(t+.00001,16/9).list
      for(const v of before){
        const other=after.find(o=>o.id===v.id)
        assert.ok(other,'Missing '+v.id+' at '+t)
        for(const k of ['x','y','d','flux'])close(v[k],other[k],.0001)
      }
    }
  }
  for(const ar of ratios){checkCrossing(ar);checkMotion(ar);checkVisits(ar);checkOverview(ar)}
  console.log('Barnard. Ten moving handovers, four resolved landmarks and 11 clear seconds of all four orbits across',ratios.length,'viewports.')
}

export async function testBarnard(page){
  const samples=[['barnard',playback(starMotion.barnard.apex)],
    ...barnardWorlds.map(id=>[id,playback(features[id].time),features[id].centre.toArray()])]
  const report=await page.evaluate(async ({samples,ly,stops,wide})=>{
    const j=stage.journey,c=stage.cinema,gl=c.renderer.getContext()
    const {x:w,y:h}=c.resolution
    const draw=t=>{
      c.draw(t)
      const rgba=new Uint8Array(4*w*h)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error at '+t)
      return rgba
    }
    const area=(a,b,x=.5,y=.5,span=.17)=>{
      const rgb=[0,0,0]
      let power=0,sum=0,square=0,change=0,max=0,count=0
      for(let j=Math.max(0,Math.floor(y*h-span*h));j<Math.min(h,y*h+span*h);j++){
        for(let i=Math.max(0,Math.floor(x*w-span*h));i<Math.min(w,x*w+span*h);i++){
          const k=(j*w+i)*4
          for(let n=0;n<3;n++){
            rgb[n]+=a[k+n]
            const diff=Math.abs(a[k+n]-b[k+n])
            change+=diff
            max=Math.max(max,diff)
            power+=diff**2
          }
          const l=(a[k]+a[k+1]*2+a[k+2])/4
          sum+=l;square+=l*l;count++
        }
      }
      return {rgb:rgb.map(s=>Math.round(s/count)),spread:Math.sqrt(square/count-(sum/count)**2),
        change:change/(count*3),max,power}
    }
    await astra.frame(stops.transfer-.00001)
    const instant=()=>{
      const {position,quaternion}=stage.craft.root,sky=stage.sky.u
      return [...position.toArray(),...quaternion.toArray(),...sky.baseline.value.toArray(),
        ...sky.attitude.value.toArray(),c.exposure,...stage.sun.position.toArray(),j.dust.u.level.value]
    }
    const before=instant()
    await astra.frame(stops.transfer+.00001)
    const seam=Math.max(...instant().map((n,i)=>Math.abs(n-before[i])))
    const origin=stage.sky.u.baseline.value.clone()
    await astra.frame(wide)
    const world=j.barnard
    const dot=world.star.beacon.mesh,probe=stage.craft.root
    if(!dot.visible||world.star.group.visible||!j.dust.u.level.value||j.dust.u.level.value>.25||
      !j.dust.u.focus.value.length()||probe.position.length()<500)throw Error('Missing deep crossing')
    const image=draw(wide)
    const glint=object=>{
      const p=object.position.clone().project(c.camera)
      object.visible=false
      const result=area(image,draw(wide),p.x*.5+.5,p.y*.5+.5,.031)
      object.visible=true
      return result.max
    }
    const beacons=[glint(dot),glint(probe)]
    let peak=0,step=0,slew=0
    for(const [lo,hi] of [[stops.transfer,stops.barnard+2],[stops.barnard+27,stops.barnard+40],[stops.quartet,stops.siriusFlight]]){
      let previous
      for(let i=lo*60;i<=hi*60;i++){
        stage.start()
        j.draw(i/60)
        const aperture=c.flares[1].z
        if(!Number.isFinite(aperture)||aperture<0||c.flares.some((l,n)=>n!==1&&l.z))throw Error('Bad optical source')
        peak=Math.max(peak,aperture)
        if(previous){
          const diff=Math.max(Math.abs(previous.aperture-aperture),Math.abs(previous.exposure-c.exposure))
          if(i<(stops.barnard+2)*60)step=Math.max(step,diff)
          slew=Math.max(slew,diff)
        }
        previous={aperture,exposure:c.exposure}
      }
    }
    if(Math.abs(origin.distanceTo(stage.sky.u.baseline.value)-ly)>1e-5)throw Error('Wrong astrometric baseline')
    const surfaces=[]
    let first
    for(const [id,t,mark] of samples){
      await astra.frame(t)
      const body=id==='barnard'?world.star:world.planets[id]
      if(!body.group.visible||!probe.visible||!world.root.visible||j.centauri.root.visible||
          j.frontier.system.visible)throw Error('Wrong visible system at '+t)
      const panel=document.getElementById('observation')
      if(panel.hidden||panel.dataset.body!==id||panel.scrollWidth>panel.clientWidth+1||
         getComputedStyle(panel).backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('Missing transparent reading '+id)
      if(id==='barnard'){
        if(!body.loops.visible||body.u.burst.value||!panel.textContent.includes('5.96'))throw Error('Bad stellar profile')
      }else{
        if(!/最小质量/.test(panel.textContent)||!/尚未确定/.test(panel.textContent)||
          !/艺术想象/.test(panel.textContent)||!body.detailed||body.u.heights.value.image.width<2048&&
          !(body.u.heights.value.image.width===0&&body.u.stepUV.value.x<=1/2048))throw Error('Spurious readout or missing relief '+id)
      }
      // Use the on-screen position of the actual terrain feature,
      // including the higher framing above the stacked phone captions.
      let x=.5,y=.5
      if(mark){
        const landmark=body.group.position.clone().fromArray(mark).applyMatrix4(body.group.matrixWorld).project(c.camera)
        x=.5+.5*landmark.x
        y=.5+.5*landmark.y
        for(const element of [panel,document.querySelector('.titles')]){
          const box=element.getBoundingClientRect()
          if(x*innerWidth>box.left&&x*innerWidth<box.right&&(1-y)*innerHeight>box.top)
            throw Error('Text covers the close view on '+id)
        }
      }
      probe.visible=false
      const a=draw(t)
      if(id==='barnardB')first=a
      if(id==='barnardD')body.u.light.value.x*=-1
      else body.u.clock.value+=3
      const result=area(a,draw(t),x,y)
      if(id==='barnardD')body.u.light.value.x*=-1
      else body.u.clock.value-=3
      let layer
      if(id==='barnardC'||id==='barnardE'){
        body.veils.visible=false
        layer=area(a,draw(t),x,y)
        body.veils.visible=true
      }
      surfaces.push({id,...result,layer})
    }
    await astra.frame(stops.quartet+22)
    if(!world.paths.group.visible||!document.getElementById('observation').hidden||
       +document.querySelector('.titles').style.opacity>0)throw Error('No uninterrupted quartet')
    const overview=draw(stops.quartet+22)
    const planets=Object.values(world.planets).map(body=>{
      const p=body.group.position.clone().project(c.camera)
      body.group.visible=false
      const value=area(overview,draw(stops.quartet+22),.5+p.x*.5,.5+p.y*.5,.024).max
      body.group.visible=true
      return value
    })
    await astra.frame(stops.proximaB+4)
    if(world.root.visible||!j.centauri.root.visible||Object.values(world.planets).some(b=>b.detailed))
      throw Error('Stale terrain after returning to Proxima')
    const repeat=samples.find(([id])=>id==='barnardB')[1]
    await astra.frame(repeat)
    probe.visible=false
    const replay=area(first,draw(repeat),.5,.5,2).max
    return {seam,beacons,step,slew,peak,surfaces,planets,replay}
  },{samples,ly:barnardLegLY,stops:schedule,wide:playback(1160)})
  const {seam,beacons,step,slew,peak,surfaces,planets,replay}=report
  assert.ok(seam<.01&&Math.min(...beacons)>14&&step<.006&&slew<.025&&peak<.51&&peak>.3,JSON.stringify(report))
  assert.ok(surfaces.every(s=>s.change>.07&&s.spread>6&&(!s.layer||s.layer.max>30)),JSON.stringify(surfaces))
  assert.ok(Math.min(...planets)>22&&replay<3,JSON.stringify({planets,replay}))
  console.log('Barnard. Probe and star contrast',beacons.join('/'),'lens step',step.toFixed(4),'four planet contrasts',planets.join('/'),
    'surface change',surfaces.map(s=>s.change.toFixed(2)).join('/'),'replay error',replay)
}
