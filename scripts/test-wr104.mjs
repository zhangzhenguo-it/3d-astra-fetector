// Physical baselines, projected sizes and replay using the live player.
// All pixel checks reduce to statistics in memory.
import assert from 'node:assert/strict'
import {wrClassicStart,skipInvitation} from '../src/approach.ts'
import {AU,eaglePosition,lightYear,wrLegLY,wrLY,wrNorth,wrPosition,wrWest} from '../src/astrometry.ts'
import {flightEnd,stellarLegs,stellarTransit,stops} from '../src/centauri.ts'
import {eagleFraming,eagleViews} from '../src/eagleView.ts'
import {halfH,rad,TAU,V} from '../src/math.ts'
import {chapters,titleTracks} from '../src/mission.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {carbonRadius,extent,obRadius,period,pitch,projectedB,separation,shockGap} from '../src/wr104.ts'
import {binaryAt,inclination,pole,sheetAt,third,trailDistance,turnsAt} from '../src/wr104Flow.ts'
import {wrAxes,wrFraming,wrLighting,wrViews,wrWide} from '../src/wr104View.ts'

const sizes=[[320,568],[390,844],[430,932],[568,320],[844,390],[768,1024],[1024,768],[1280,720],[1920,1080],[2560,1080],[2560,1318]]
const near=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' vs '+b)
const begin=stops.toWR104,arrival=stops.wr104
export function testWRGeometry(){
  const i=stellarLegs.findIndex(l=>l.to==='wr104')
  const leg=stellarLegs[i],map=stellarCharts[i]
  assert.equal(leg.from,'eagle')
  assert.equal(leg.start,stops.wrFlight)
  near(begin,3811)
  near(arrival-begin,86)
  near(stops.interstellar-arrival,700)
  near(flightEnd-stops.interstellar,24)
  near(arrival-wrClassicStart,38)
  near(wrLY,8414.8345,.001)
  near(eaglePosition.angleTo(wrPosition)/rad,10.56455,.0001)
  near(eaglePosition.distanceTo(wrPosition),2349.6623,.0001)
  near(leg.length/lightYear,wrLegLY)
  near(Math.hypot(map.b[0]-map.a[0],map.b[1]-map.a[1])/map.scale/lightYear,wrLegLY)
  near(stellarTransit(wrClassicStart).toKm/lightYear,2)
  near(stellarTransit(arrival-10).toKm/AU,50)
  near(stellarTransit(arrival).toKm/AU,15)
  near(period,241.5)
  near(pitch,170,.25)
  near(2*extent*AU/lightYear,.16,.002)
  near(separation,2.36,.01)
  const earth=V(0,-Math.sin(inclination),Math.cos(inclination))
  near(earth.dot(third),0)
  near(third.length(),projectedB)
  near(Math.asin(-third.x/projectedB)/rad,74.8)
  const first=turnsAt(stops.wrTurn-arrival),last=turnsAt(stops.wrTilt-arrival)
  near(last-first,1)
  near(trailDistance(last)-trailDistance(first),pitch)
  near(trailDistance(turnsAt(460)),0)
  assert.ok(trailDistance(turnsAt(500))<25&&trailDistance(turnsAt(511))>30)
  // Even at the end of its fade the tracer must stay inside the two
  // inner turns. The shader for older dust omits this enhancement.
  assert.ok(trailDistance(turnsAt(606))<1.8*pitch)
  for(let j=0;j<=48;j++){
    const turns=first+j/48
    const pair=binaryAt(turns)
    near(pair.wr.distanceTo(pair.ob),separation)
    near(pair.wr.clone().addScaledVector(pair.ob,2).length(),0)
    near(pair.shock.distanceTo(pair.ob),shockGap)
    near(sheetAt(turns,0,.4).distanceTo(pair.shock),0)
    near(pair.axis.angleTo(binaryAt(first).axis),TAU*Math.min(j/48,1-j/48))
    // Old material leaves on a fixed bearing while the binary turns.
    const s=trailDistance(turns)
    const mid=sheetAt(turns,s,0).add(sheetAt(turns,s,Math.PI)).normalize()
    near(mid.angleTo(binaryAt(turnsAt(460)).axis),0)
  }
  for(const [w,h] of sizes){
    const ar=w/h,axes=wrAxes(ar)
    const toCatalog=axes.previous.toSky.clone().invert().multiply(axes.frame)
    const towardEarth=wrPosition.clone().negate().normalize()
    near(earth.clone().applyQuaternion(toCatalog).angleTo(towardEarth),0)
    const b=third.clone().applyQuaternion(toCatalog)
    near(b.dot(towardEarth),0)
    near(Math.atan2(-b.dot(wrWest),b.dot(wrNorth))/rad,74.8)
    const prior=eagleViews(begin,ar,axes.previous,h)
    let prev=wrViews(begin,ar,axes,h),pan=0,wide=0,retreat=prior.sky.distanceTo(axes.previous.target)
    const resolvedPair=[0,0]
    let previousLight=wrLighting(prev,axes)
    near(prev.q.angleTo(prior.q),0)
    near(prev.zoom,prior.zoom)
    near(prev.sky.distanceTo(prior.sky),0)
    assert.deepEqual(wrFraming(begin,ar,h),eagleFraming(begin,ar,h))
    const span=(p,r=0)=>Math.max(Math.abs(p.x)+r/ar,Math.abs(p.y)+r)
    for(let j=1;j<=(flightEnd-begin)*60;j++){
      const sec=begin+j/60
      const v=wrViews(sec,ar,axes,h),ship=wrFraming(sec,ar,h)
      const rate=v.q.angleTo(prev.q)*60/rad
      const fail=msg=>{throw Error(msg+' at '+sec+' on '+w+' × '+h)}
      const light=wrLighting(v,axes)
      if(!(light.key.angleTo(previousLight.key)<1.25*rad&&light.fill.angleTo(previousLight.fill)<1.25*rad&&
        Math.abs(light.keyPower-previousLight.keyPower)<.04&&Math.abs(light.fillPower-previousLight.fillPower)<.04))fail('Abrupt light change')
      previousLight=light
      if(!(rate<7&&(j===1||Math.abs(rate-pan)<.21)))fail('Angular jump')
      if(!(prev.observer.distanceTo(v.observer)/v.r<.026&&Math.abs(Math.log(prev.zoom/v.zoom))<.006))fail('Dolly jump')
      if(!(span(ship)<.42&&ship.z>24&&v.turns>prev.turns))fail('Ship or phase')
      if(sec<=leg.start){
        const distance=v.sky.distanceTo(axes.previous.target)
        if(!(distance>retreat))fail('Returned toward M16')
        retreat=distance
      }
      if(sec>=leg.start&&sec<=arrival){
        const t=stellarTransit(sec)
        near(v.r*AU/t.toKm,1)
        near(v.sky.distanceTo(axes.target),t.toKm/lightYear,1e-8)
        near(v.sky.distanceTo(axes.previous.target),t.fromKm/lightYear,1e-8)
        if(!(v.r<prev.r&&v.center.visible&&span(v.center)<.29))fail('Approach sightline')
      }
      if(sec>=begin+22&&sec<begin+42){
        if(!(wrWide(sec)>.999&&ship.z>1300&&rate<.2&&v.r*AU/lightYear>624))fail('Distant hold')
        wide++
      }
      const {t}=v
      const wr=v.observer.distanceTo(v.stars.wr)/carbonRadius,ob=v.observer.distanceTo(v.stars.ob)/obRadius
      if(!(wr>2.8&&ob>2.7))fail('Inside stellar envelope')
      if(t>0&&skipInvitation(sec,false))fail('False departure inside WR 104')
      // Bound perceived motion as well as single-frame continuity.
      // Rates are in degrees and natural log magnification per second.
      if(sec>=wrClassicStart){
        const roll=120*Math.abs(prev.q.clone().invert().multiply(v.q).z)/rad
        const scale=60*Math.abs(Math.log(prev.r/v.r*v.zoom/prev.zoom))
        const spin=360*60*(v.turns-prev.turns)
        if(rate>=3||roll>=.55||spin>=6)fail('Fast slew, roll or orbital phase')
        if(scale>(t<0?.39:.27))fail('Fast push or pull')
        if(t>=181&&t<224&&(scale>.18||spin>2))fail('Spinning into the shells')
        if(t>=520&&t<=592&&rate>.15)fail('Camera followed the rotation')
        // A stable camera alone does not keep the moving stars in place.
        // Check both approaches in screen heights per second.
        if(t<=12||t>=181&&t<=243){
          for(const k of ['wr','ob']){
            const drift=Math.hypot((v[k].x-prev[k].x)*ar,v[k].y-prev[k].y)
            if(!v[k].visible||60*drift>.03)fail('Rushed approach to '+k)
          }
          if(Math.hypot((v.wr.x-v.ob.x)*ar,v.wr.y-v.ob.y)>.1)resolvedPair[t<=12?0:1]++
        }
      }
      const factor=v.zoom/(2*halfH)
      // Conservative bound for the deployed wings, in screen heights.
      const clearance=p=>Math.hypot((p.x-ship.x)*ar,p.y-ship.y)-5.8/(ship.z*halfH)
      const pair=t>=-10&&t<=14||t>=222&&t<=270||t>=405&&t<=414
      if(pair||t>=298&&t<=330){
        if(!v.wr.visible||span(v.wr,factor/wr)>.49||clearance(v.wr)<=factor/wr)fail('Carbon star obstructed')
      }
      if(pair||t>=367&&t<=391){
        if(!v.ob.visible||span(v.ob,factor/ob)>.49||clearance(v.ob)<=factor/ob)fail('OB star obstructed')
      }
      if(t>=116&&t<=131){
        if(!(v.b.visible&&span(v.b)<.23&&v.center.visible&&span(v.center)<.4&&
          Math.hypot(v.center.x-v.b.x,v.center.y-v.b.y)>.17&&clearance(v.b)>.1))fail('Tertiary lost in glare')
      }
      if(t>=409&&t<=460&&(!v.shock.visible||span(v.shock)>.33||clearance(v.shock)<=0))fail('Shock out of frame')
      if(t>=460&&t<=592&&(!v.knot.visible||span(v.knot)>.35||clearance(v.knot)<=0))fail('Dust clump lost')
      if(t>=628&&t<=646)near(v.observer.angleTo(earth),0)
      if(t===60||t===672)near(v.observer.angleTo(pole),0)
      prev=v
      pan=rate
    }
    assert.equal(wide,20*60)
    assert.ok(resolvedPair[0]>=12*60&&resolvedPair[1]>=20*60,'Too little time to see both stars')
    assert.ok(prev.r>2e6)
  }
  console.log('WR 104. 2,350 ly, 20 s distant hold, two wind sources, companion, moving dust and both viewing angles on '+sizes.length+' viewports.')
}

export async function testWR(page){
  const {width,height}=page.viewportSize()
  const v=wrViews(arrival+60,width/height,undefined,height)
  const knots=[520,556,592].map(t=>wrViews(arrival+t,width/height,undefined,height).knot)
  const result=await page.evaluate(async ({arrival,entry,auPerLy,begin,center,step,knots,initial})=>{
    const c=stage.cinema,r=c.renderer,gl=r.getContext(),j=stage.journey
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,n=w*h
    const rgba=new Uint8Array(4*n)
    const check=(ok,msg)=>{if(!ok)throw Error('WR 104 · '+msg)}
    async function draw(t){
      await astra.frame(t)
      check(j.ready(t)&&j.wr.root.visible,'missing scene at '+t)
      check(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR,'WebGL error at '+t)
    }
    function sample(t){
      // Separate the radiance of the WR system from any foreground foil.
      stage.craft.root.visible=false
      c.draw(t)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
      stage.craft.root.visible=true
      let warm=0,blue=0,luma=0,hot=0,dark=0
      for(let k=0;k<rgba.length;k+=4){
        const r=rgba[k],g=rgba[k+1],b=rgba[k+2],l=(2*r+3*g+b)/6
        warm+=r>63&&r>b*1.17
        blue+=b>63&&b>r*1.17
        hot+=l>212
        dark+=l<2
        luma+=l
      }
      check(dark<n*.02&&hot<n*.54&&luma>n*4,'black or blown-out frame at '+t)
      return [warm/n,blue/n,luma/n]
    }
    await draw(begin)
    check(j.eagle.root.visible,'M16 handover')
    const {inner,mesh,outer}=j.wr.layers.sheet
    const bands=[inner.geometry,mesh.geometry,outer.geometry]
    const {boundingSphere:bounds,index}=mesh.geometry
    const positions=mesh.geometry.getAttribute('position')
    check(bounds&&bands.every(g=>g.boundingSphere===bounds&&g.index===index&&g.getAttribute('position')===positions),
      'shared shell bounds must be ready before the first dust frame')
    const point=bounds.center.clone()
    for(let i=0;i<positions.count;i++){
      if(!bounds.containsPoint(point.fromBufferAttribute(positions,i)))throw Error('WR 104 shell bounds at vertex '+i)
    }
    await draw(entry)
    const wr=j.wr,u=wr.layers.u
    check(!j.eagle.root.visible&&Math.abs(u.eye.value.length()/auPerLy-2)<1e-7,'2 ly landing')
    await draw(arrival-10)
    check(Math.abs(u.eye.value.length()-50)<.0001,'50 AU on final approach')
    // Measure coherent changes across the frame on both inward passes.
    // Average over small tiles so film grain and pinpoints can sparkle.
    const before=new Uint8Array(rgba.length)
    for(const t of [-24,-21,-18,193.5,197,203]){
      await draw(arrival+t)
      sample(arrival+t)
      before.set(rgba)
      await draw(arrival+t+1/30)
      sample(arrival+t+1/30)
      let delta=0
      for(let y=0;y+8<=h;y+=8)for(let x=0;x+8<=w;x+=8){
        let sum=0
        for(let i=y;i<y+8;i++)for(let j=x;j<x+8;j++){
          const k=4*(i*w+j)
          sum+=2*(rgba[k]-before[k])+3*(rgba[k+1]-before[k+1])+rgba[k+2]-before[k+2]
        }
        delta+=Math.abs(sum)
      }
      check(delta/(6*n)<3.5,'ridges swept across the frame at '+t)
    }
    await draw(arrival+60)
    let offset=0
    for(const {drawRange} of bands){
      check(drawRange.start===offset&&drawRange.count>0,'dust band gap or overlap')
      offset+=drawRange.count
    }
    check(offset===index.count,'incomplete spiral')
    const a=sample(arrival+60),first=rgba.slice()
    check(a[0]>.02&&a[0]>a[1],'missing warm spiral')
    const px=step*h,x0=(.5+center.x)*w,y0=(.5+center.y)*h
    const luma=(x,y)=>{
      const k=4*(Math.round(y)*w+Math.round(x))
      return (2*rgba[k]+3*rgba[k+1]+rgba[k+2])/6
    }
    // Look along 16 radii. Require bright turns and dark inter-arm
    // lanes, not merely a disc with the expected mean colour.
    let resolved=0,trials=0
    for(let j=0;j<16;j++){
      const x=Math.cos(Math.PI*j/8),y=Math.sin(Math.PI*j/8)
      for(let m=1;m<=4;m++){
        let min=255,max=0,steps=0
        for(let k=Math.ceil(m*px);k<(m+1)*px;k++){
          const i=x0+k*x,b=y0+k*y
          if(i<2||i>w-3||b<2||b>h-3)continue
          const l=(luma(i-y,b+x)+2*luma(i,b)+luma(i+y,b-x))*.25
          min=Math.min(min,l)
          max=Math.max(max,l)
          steps++
        }
        if(steps>.9*px){trials++;resolved+=max>min+33&&max>70}
      }
    }
    check(trials>24&&resolved>.59*trials,'spiral contrast '+resolved+'/'+trials)
    // The pattern drifts while the camera stays above the pole.
    await draw(arrival+70)
    sample(arrival+70)
    let changes=0
    for(let k=0;k<rgba.length;k+=4)changes+=Math.abs(rgba[k]-first[k])>32
    check(changes>.018*n,'static dust '+changes+'/'+n+' at '+u.age.value)
    for(const t of [-28,-18,122,160,191,231,314,377,413,433,442,460,482,506,520,556,592,611,638,672,690]){
      await draw(arrival+t)
      const [warm,blue]=sample(arrival+t)
      if(t===314)check(warm>.23,'WC9 wind '+warm)
      if(t===377)check(blue>.29,'OB wind '+blue)
      if(t===413)check(Math.min(warm,blue)>.019,'wind collision '+warm+' vs '+blue)
      if(t===556){
        const number=selector=>Number(document.querySelector(selector)?.textContent)
        check(Math.abs(number('.wr-drift')-u.traceRadius.value+initial)<.06&&Math.abs(number('.wr-elapsed')-120.75)<6,'elapsed time and distance')
      }
      if(t===520||t===556||t===592){
        // The orbit takes 72 s. Follow the very same knot until the
        // last frame, even at phone resolutions where grains are tiny.
        const p=knots.shift(),x=Math.round((.5+p.x)*w),y=Math.round((.5+p.y)*h)
        const r=Math.max(4,Math.ceil(h*.011))
        const peak=()=>{
          let value=0
          for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)value=Math.max(value,luma(x+i,y+j))
          return value
        }
        const lit=peak()
        check(wr.layers.knot.visible&&u.tag.value>.99&&lit>205,'lost dust tracer at '+t+' · '+lit)
      }
    }
    await draw(arrival+60)
    sample(arrival+60)
    let residual=0
    for(let k=0;k<rgba.length;k+=4)residual+=Math.abs(rgba[k]-first[k])
    check(residual<n*.15,'non-deterministic seek')
    await astra.frame(begin-6)
    check(!j.wr.root.visible&&j.eagle.root.visible,'backward seek did not restore M16')
    return [resolved,trials]
  },{arrival,begin,entry:wrClassicStart,auPerLy:lightYear/AU,center:v.center,step:pitch*v.zoom/(2*halfH*v.r),
    knots,initial:trailDistance(turnsAt(stops.wrTurn-arrival))})
  console.log('WR 104. Resolved '+result.join('/')+' radial intervals. Winds, light, tracer and deterministic replay passed.')
}

export async function testWRLayout(page){
  const times=chapters.flatMap(({id},i)=>id.startsWith('wr')?titleTracks[i].cues.map(([a,b])=>[id,(a+b)/2]):[])
  const first=page.viewportSize()
  try{
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,width/height)
      await page.evaluate(async times=>{
        // Only layout changes between captions. Use the real player
        // clock and CSS, but avoid resubmitting hundreds of GPU frames.
        const fly=stage.fly
        stage.fly=()=>{}
        try{
          for(const [id,t] of times){
            await astra.frame(t)
            const panel=document.querySelector('#observation'),titles=document.querySelector('.titles')
            const fail=part=>{throw Error(id+' '+innerWidth+'×'+innerHeight+' '+part)}
            const b=titles.getBoundingClientRect(),r=panel.getBoundingClientRect()
            if(!panel.hidden&&(panel.dataset.body!==id||r.top<0||r.bottom>innerHeight+.2||r.right>innerWidth+.2||
              r.left<b.right-.3&&r.top<b.bottom-.3||panel.scrollWidth>panel.clientWidth+1))fail('panel')
            for(const item of [...panel.querySelectorAll('dd,dt,strong'),...titles.querySelectorAll('h2,.caption-lines span')]){
              const v=item.getBoundingClientRect()
              if(v.left<-.2||v.right>innerWidth+.2||v.top<0||v.bottom>innerHeight+.2||item.scrollWidth>item.clientWidth+2)fail(item.textContent)
            }
          }
        }finally{stage.fly=fly}
      },times)
    }
  }finally{
    await page.setViewportSize(first)
    await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,first.width/first.height)
  }
  console.log('WR 104. Captions and readings fit '+sizes.length+' viewports.')
}
