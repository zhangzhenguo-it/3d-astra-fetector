// Image-free, deterministic checks for the whole new crossing and flyby.
import assert from 'node:assert/strict'
import {casPosition,crabPosition,crabLegLY,crabLY,lightYear,C} from '../src/astrometry.ts'
import {crabClassicStart} from '../src/approach.ts'
import {casFraming,casViews} from '../src/cassiopeiaView.ts'
import {crabNebula,pulsar,radioWindows,spinAt,spinBasis} from '../src/crab.ts'
import {radio,radioPeak,gamma,jetSections} from '../src/crabData.ts'
import {crabAxes,crabFraming,crabViews,crabWide} from '../src/crabView.ts'
import {stellarLegs,stellarTransit,stops} from '../src/centauri.ts'
import {halfH,rad,screen,TAU} from '../src/math.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {rayAngles} from '../src/neutronGravity.ts'
import {chapters,titleTracks} from '../src/mission.ts'

const near=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' vs '+b)
const sizes=[[320,568],[390,844],[430,932],[568,320],[844,390],[768,1024],[1024,768],[1280,720],[1920,1080],[2560,1080]]
export function testCrabGeometry(){
  near(crabPosition.length(),6500)
  near(crabLY,6500)
  near(casPosition.distanceTo(crabPosition),10986.76189,.00001)
  near(crabLegLY,10986.76189,.00001)
  near(pulsar.equator,1884.95559,.0001)
  near(TAU*pulsar.lightCylinder/pulsar.period,C)
  near(crabNebula.ring,.418,.002)
  near(crabNebula.age,972)
  near(spinBasis.y.angleTo(crabPosition.clone().negate()),crabNebula.inclination)
  near(spinBasis.x.clone().cross(spinBasis.y).distanceTo(spinBasis.z),0)
  near(spinAt(100).phase,0)
  near(spinAt(100).rate,1/120)
  near(spinAt(103).turns-spinAt(100).turns,3*pulsar.frequency/120)
  near(spinAt(64).turns-spinAt(43).turns,21*pulsar.frequency/360)
  assert.deepEqual(radioWindows.slice(1).map(pair=>pair.map(t=>t+stops.crab)),[[2706,2716],[2838,2849]])
  for(const [a,b] of radioWindows.slice(1)){
    const first=spinAt(a)
    assert.ok(spinAt(a-.1).rate<1&&spinAt(b+.1).rate<1)
    for(let i=0;i<=(b-a)*144;i++){
      const s=spinAt(a+i/144)
      near(s.turns-first.turns,i/144*pulsar.frequency)
      near(s.rate,1)
      near(s.average,0)
      near(s.blur,1)
    }
  }
  // At every transition, the integrated longitude and the instantaneous
  // frequency must agree even when playback starts at a fractional time.
  for(let i=0;i<165*60;i++){
    const t=i/60,h=.0001
    near((spinAt(t+h).turns-spinAt(t-h).turns)/(2*h),pulsar.frequency*spinAt(t).rate,.00001)
  }
  near(spinAt(-6).average,1)
  near(spinAt(93).blur,0)
  const {cues}=titleTracks[chapters.findIndex(ch=>ch.id==='crab')]
  const slow=cues.find(c=>c[2].includes('1/120'))
  assert.ok(slow&&slow[3].includes('1/120'))
  for(const at of slow.slice(0,2))near(spinAt(at-stops.crab).rate,1/120)
  const table=rayAngles(pulsar.compactness)
  assert.ok(table.every(Number.isFinite)&&table[0]>Math.PI/2&&table[0]<Math.PI)
  for(const [data,n] of [[gamma,400],[radio,256]]){
    assert.equal(data.length,n)
    near(Math.max(...data),1)
    const first=data.indexOf(1)
    const second=data.indexOf(Math.max(...data.slice(n*.35,n*.58)))
    near((second-first)/n,.4,.009)
  }
  for(const path of jetSections)assert.ok(Math.abs(path.at(-1)[0])>1.45)
  const i=stellarLegs.findIndex(l=>l.to==='crab')
  const leg=stellarLegs[i],map=stellarCharts[i]
  assert.equal(leg.from,'cassiopeia')
  assert.equal(map.bar,1000*lightYear)
  near(leg.length/lightYear,crabLegLY)
  near(stops.crab-stops.toCrab,128)
  near(stellarTransit(crabClassicStart).toKm/lightYear,100)
  for(const [w,h] of sizes){
    const ar=w/h,axes=crabAxes(ar),first=leg.start
    const entry=crabViews(crabClassicStart,ar,axes,h)
    near(entry.ly,100)
    const aim=crabViews(stops.crab+100,ar,axes,h).eye
    near(aim.y,Math.cos(pulsar.obliquity))
    near(aim.x,0)
    near(aim.z,Math.sin(pulsar.obliquity))
    near(crabViews(stops.crab+445,ar,axes,h).eye.distanceTo(aim),0)
    const extent=entry.zoom*crabNebula.radius/(2*halfH*entry.ly)
    assert.ok(entry.star.visible&&Math.abs(entry.star.x)+extent/ar<.5&&Math.abs(entry.star.y)+extent<.5)
    const old=casViews(first,ar,axes.previous,h),start=crabViews(first,ar,axes,h)
    near(old.sky.distanceTo(start.sky),0)
    near(old.q.angleTo(start.q),0)
    near(old.zoom,start.zoom)
    const prev=casFraming(first,ar,h),next=crabFraming(first,ar,h)
    for(const key in prev)near(prev[key],next[key])
    let before=start,pan=0,hold=0
    for(let n=1;n<=(stops.eagleFlight-first)*60;n++){
      const sec=first+n/60,v=crabViews(sec,ar,axes,h),rig=crabFraming(sec,ar,h)
      const speed=v.q.angleTo(before.q)*60/rad
      assert.ok(speed<21&&(n===1||Math.abs(speed-pan)<.3),'Pan at '+sec+' on '+w)
      assert.ok(v.r>2&&v.limb<1&&v.zoom>.12&&Math.abs(Math.log(v.r/before.r))<.043,'Range at '+sec)
      assert.ok(Math.abs(rig.x)<.4&&Math.abs(rig.y)<.42&&rig.z>22)
      if(sec<=stops.crab){
        near(v.km/stellarTransit(sec).toKm,1)
        assert.ok(v.km<before.km&&v.sky.distanceTo(axes.previous.target)>=before.sky.distanceTo(axes.previous.target)-1e-7,'Reversal at '+sec)
        if(v.ly>1)near(v.sky.distanceTo(axes.target)/v.ly,1)
      }
      if(sec>=stops.toCrab+36&&sec<stops.toCrab+68){
        assert.ok(crabWide(sec)>.999&&rig.z>1200&&speed<.5&&v.ly>1100)
        hold++
      }
      if(v.t>=0&&v.t<165&&(v.t<=36||v.t>=78)){
        const {x,y,d}=v.star
        assert.ok(Math.max(Math.abs(x)+d*.5/ar,Math.abs(y)+d*.5)<.48,'Clipped at '+v.t)
        const ship=screen(rig.x,rig.y,rig.z,ar)
        assert.ok(ship.angleTo(screen(x,y,1,ar))>Math.asin(6.05/ship.length())+Math.atan(halfH*d),'Occulted at '+v.t)
      }
      before=v
      pan=speed
    }
    assert.equal(hold,32*60)
    near(before.ly,783)
  }
  console.log('Crab Pulsar. 32 s wide hold, 100 ly entry, 3-D turn, sightlines, spin and measured double profiles verified on '+sizes.length+' viewports.')
}

export async function testCrab(page){
  const result=await page.evaluate(async ({start,entry,previous})=>{
    const {cinema:c,journey:j}=stage
    await astra.frame(start+100)
    const g=j.crab,gl=c.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    let time,base
    function read(){
      c.draw(time)
      const data=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.getError()||gl.isContextLost())throw Error('Crab shader error at '+time)
      return data
    }
    const frame=async t=>{
      time=start+t
      await astra.frame(time)
      if(!g.root.visible)throw Error('Missing pulsar scene at '+time)
      const focal=g.u.focal.value
      base=read()
      if(c.camera.layers.mask!==1||g.u.focal.value!==focal)throw Error('Leaked gas camera state at '+time)
      if(!!c.backdrop!==g.volume.visible||g.layers.image.visible!==g.volume.visible)
        throw Error('Stale gas pass at '+time)
    }
    const delta=other=>{
      let power=0,peak=0,count=0
      for(let i=0;i<base.length;i+=4){
        const d=Math.max(...[0,1,2].map(k=>Math.abs(base[i+k]-other[i+k])))
        power+=d
        peak=Math.max(peak,d)
        count+=d>=5
      }
      return [peak,+(power/(w*h)).toFixed(4),count]
    }
    function toggle(o,k='visible',off=false){
      const old=o[k]
      if(old===off)throw Error('Invisible at '+time+' '+o.name)
      o[k]=off
      const pixels=read()
      o[k]=old
      return delta(pixels)
    }
    // Sample the shoulders of a pulse too. The cone passes closest to
    // the camera just before and after its axis points into the lens.
    function whiteFraction(){
      let count=0
      for(let i=0;i<base.length;i+=4)count+=Math.min(base[i],base[i+1],base[i+2])>=245
      return count/(w*h)
    }
    await frame(entry-start)
    const opening=[toggle(g.shell),toggle(stage.craft.root)]
    // Count actual samples and raster area, independent of the host GPU
    // and display refresh. A full-screen multisampled continuum was the
    // largest source of dropped frames on approach and after the flyby.
    const layers=g.layers.targets.map(t=>[t.width,t.height,t.samples,t.depthBuffer])
    if(layers.some(([,,samples,depth])=>samples||depth)||
      layers[0][0]!==w||layers[0][1]!==h||layers[1][0]>=w||layers[2][0]>Math.ceil(w/3))
      throw Error('Unexpected nebula buffers '+JSON.stringify(layers))
    const hot=[]
    for(const t of [22.98,64.66,95.91,96.08,99.84,100.16,100.64,258]){
      await frame(t)
      hot.push(whiteFraction())
    }
    await frame(100)
    const beam=toggle(g.u.crossing,'value',0),align=g.u.crossing.value,locked=base
    await frame(87)
    const magnetic=toggle(g.fieldLines),funnel=toggle(g.u.beamPower,'value',0)
    await frame(58)
    const surface=toggle(g.star)
    // Hold the camera, plasma brightness and background fixed. Turning
    // only the actual magnetic meridian must move the stellar texture,
    // even with the external beams and all line geometry switched off.
    const spins=[]
    for(const t of [11,16.25,146,153.75]){
      await frame(t)
      const {angle,beamPower,magnetic,fullTurn,spinBlur,crossing}=g.u
      if(fullTurn.value!==0||spinBlur.value<.99||crossing.value!==0)throw Error('Wrong high-speed exposure at '+t)
      const arcs=toggle(g.trails),loops=toggle(g.fieldLines)
      const power=beamPower.value,m=magnetic.value,original=m.clone()
      beamPower.value=0
      base=read()
      m.premultiply(original.clone().set(0,0,1,0,1,0,-1,0,0))
      const cap=delta(read())
      m.copy(original)
      beamPower.value=power
      spins.push({t,angle:angle.value,arcs,loops,cap})
    }
    await frame(130)
    const cursor=document.querySelector('#observation .pulse-head').transform.baseVal.getItem(0).matrix.e
    await frame(146)
    const graphs=document.querySelectorAll('#observation .pulse-trace').length
    const hiddenCursor=document.querySelector('#observation .pulse-head').style.opacity
    await frame(172)
    const stripes=toggle(g.sheet)
    await frame(226)
    const ring=toggle(g.torus),old=g.u.years.value,flow=toggle(g.u.years,'value',old+.31)
    const arcs=g.torus.children.map(m=>toggle(m))
    await frame(257)
    const particles=toggle(g.particles)
    await frame(327)
    const jets=g.jets.map(m=>toggle(m))
    await frame(366)
    const bands=g.bands.map(m=>toggle(m))
    const population=g.bands.reduce((n,m)=>n+m.geometry.instanceCount,0)
    await frame(445)
    const shell=toggle(g.shell)
    await frame(-77)
    const parallax=toggle(g.field),speck=toggle(stage.craft.root)
    await frame(100)
    const replay=delta(locked)
    if(c.backdrop)throw Error('Close-up still drawing the full nebula')
    await frame(269)
    const wind=base
    await astra.frame(previous)
    if(c.backdrop||g.root.visible)throw Error('Leaking nebula after seeking back to Cas A')
    if(g.layers.targets.some(t=>t.width>1))throw Error('Inactive gas buffers still allocated')
    await frame(269)
    const resumed=delta(wind)
    return {opening,hot,align,spins,graphs,cursor,hiddenCursor,population,beam,magnetic,funnel,surface,stripes,ring,arcs,bands,flow,particles,jets,
      shell,parallax,speck,replay,resumed}
  },{start:stops.crab,entry:crabClassicStart,previous:stops.crabFlight-30})
  console.log('Crab Pulsar WebGL',JSON.stringify(result))
  for(const [peak,,count] of result.opening)assert.ok(peak>30&&count>20,'Missing nebula or probe at 100 ly')
  for(const [i,white] of result.hot.entries())assert.ok(white<(i===1?.126:.045),'Washed-out frame '+i+' '+white)
  assert.ok(result.align>.99)
  for(const {t,angle,arcs,loops,cap} of result.spins){
    near(angle,spinAt(t).phase*TAU)
    for(const [peak,,count] of [arcs,loops,cap])assert.ok(peak>=8&&count>=8,'Missing spin detail at '+t)
  }
  assert.equal(result.graphs,2)
  near(result.cursor,160*((spinAt(130).phase+radioPeak/radio.length)%1),.0001)
  assert.equal(result.hiddenCursor,'0')
  assert.ok([110000,220000].includes(result.population))
  for(const [peak,,count] of [...result.arcs,...result.bands])assert.ok(peak>=5&&count>=2,'Missing wind or nebula layer')
  for(const key of ['beam','magnetic','funnel','surface','stripes','ring','flow','particles','shell','parallax','speck']){
    assert.ok(result[key][0]>=8&&result[key][2]>=2,key+' not resolved')
  }
  for(const jet of result.jets)assert.ok(jet[0]>12&&jet[2]>4)
  assert.ok(result.replay[1]<.14&&result.resumed[1]<.14)
}

export async function testCrabLayout(page){
  const times=chapters.filter(ch=>ch.id.startsWith('crab')).map(ch=>[ch.id,ch.start+3])
  const initial=page.viewportSize()
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,width/height)
    await page.evaluate(async times=>{
      for(const [id,t] of times){
        await astra.frame(t)
        const p=document.querySelector('#observation'),b=p.getBoundingClientRect()
        const title=document.querySelector('.titles').getBoundingClientRect()
        const bad=()=>{throw Error(id+' at '+innerWidth+'x'+innerHeight+' '+p.textContent.replace(/\s+/g,' '))}
        if(p.hidden||p.dataset.body!==id||b.right>innerWidth+.1||b.top<0||b.left<0||b.bottom>innerHeight||
          b.left<title.right-.1&&b.top<title.bottom-.1||p.scrollWidth>p.clientWidth+1)bad()
        for(const item of p.querySelectorAll('dd,dt,strong')){
          const r=item.getBoundingClientRect()
          if(r.right>innerWidth+.1||r.left<0||item.scrollWidth>item.clientWidth+2)bad()
        }
      }
    },times)
  }
  await page.setViewportSize(initial)
  console.log('Crab. Titles and observations fit '+sizes.length+' viewports.')
}
