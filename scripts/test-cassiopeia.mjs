import assert from 'node:assert/strict'
import {casLegLY,casLY,casPosition,cygnusPosition,lightYear} from '../src/astrometry.ts'
import {cco,echoCentre,kick,webKm} from '../src/cassiopeia.ts'
import {casAxes,casFraming,casViews,casWide} from '../src/cassiopeiaView.ts'
import {stellarLegs,stellarTransit,stops} from '../src/centauri.ts'
import {cygnusFraming,cygnusViews} from '../src/cygnusView.ts'
import {halfH,rad,screen} from '../src/math.ts'
import {apparentSine,capAtInfinity,rayAngles,raySamples,sweep,turningPoint} from '../src/neutronGravity.ts'
import {stellarCharts} from '../src/stellarChart.ts'

const close=(x,y,tol=1e-6)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<tol,x+' vs '+y)
const sizes=[[320,568],[390,844],[568,320],[768,1024],[844,390],[915,412],[1024,768],[1280,720],[1920,1080],[2560,1080]]
export function testCassiopeiaGeometry(){
  close(casPosition.length(),11000)
  close(casLY,11000)
  close(cygnusPosition.distanceTo(casPosition),7425.075,.01)
  close(casLegLY,7425.075,.01)
  close(echoCentre.z,-170)
  assert.ok(kick.length()>.35&&kick.length()<.45)
  assert.ok(cco.radius>1.5*cco.rs)
  close(cco.redshift,.26769,.00001)
  close(.5*(1-Math.cos(capAtInfinity)),.79153,.00001)
  const table=rayAngles()
  // Independently integrate null orbits from the incoming asymptote.
  // Solve u'' = -u + 3 r_s u² / 2 for u = R / radius.
  for(const b of [.45,.99,1.26,1.27,1.5,2.45,10,100]){
    let u=0,d=1/b
    const h=.00002,acc=x=>x*(1.5*cco.compactness*x-1)
    const angle=b<1/cco.lapse?sweep(b,1):2*sweep(b,turningPoint(b))
    for(let i=0;i<angle/h;i++){
      const step=Math.min(h,angle-i*h)
      d+=.5*step*acc(u)
      u+=step*d
      d+=.5*step*acc(u)
    }
    close(u,b<1/cco.lapse?1:0,2e-8)
  }
  for(let i=1;i<raySamples;i++){
    assert.ok(table[2*i]<table[2*i-2]&&table[2*i+1]>table[2*i-1])
  }
  close(table[0],capAtInfinity)
  close(table.at(-1),2*capAtInfinity-Math.PI)
  const [outer,inner]=stellarLegs.filter(l=>l.to==='cassiopeia'||l.to==='neutron')
  const [map,web]=[outer,inner].map(l=>stellarCharts[stellarLegs.indexOf(l)])
  assert.equal(outer.to,'cassiopeia')
  assert.equal(map.bar,1000*lightYear)
  assert.equal(inner.to,'neutron')
  close(inner.length,webKm)
  assert.ok(inner.simulation&&inner.length<lightYear)
  for(const [w,h] of sizes){
    const ar=w/h,axes=casAxes(ar),start=stops.casFlight
    let prev=casViews(start,ar,axes,h),speed=0,hold=0
    const old=cygnusViews(start,ar,axes.previous,h)
    close(prev.sky.distanceTo(old.sky),0)
    close(prev.q.angleTo(old.q),0)
    close(prev.zoom,old.zoom)
    const from=cygnusFraming(start,ar,h),to=casFraming(start,ar,h)
    for(const k in from)close(from[k],to[k])
    for(let i=start*60+1;i<stops.crabFlight*60;i++){
      const sec=i/60,t=sec-stops.cassiopeia,v=casViews(sec,ar,axes,h),rig=casFraming(sec,ar,h)
      const pan=v.q.angleTo(prev.q)*60/rad
      assert.ok(pan<23&&(i===start*60+1||Math.abs(pan-speed)<.5),'Pan at '+sec+' on '+w)
      assert.ok(v.r>2&&apparentSine(v.r)<1&&Math.abs(Math.log(v.r/prev.r))<.029,'Range at '+sec)
      assert.ok(Math.abs(rig.x)<.41&&Math.abs(rig.y)<.42&&rig.z>21)
      if(t>=-57&&t< -31){
        assert.ok(casWide(sec)>.999&&rig.z>1200&&pan<.44&&v.ly>800)
        hold++
      }
      if(t>=236&&t<=272||t>=320&&t<368){
        const {x,y,d}=v.star
        assert.ok(Math.abs(x)+d*.5/ar<.48&&Math.abs(y)+d*.5<.48,'Clipped star '+t+' on '+w)
        const ship=screen(rig.x,rig.y,rig.z,ar)
        assert.ok(ship.angleTo(screen(x,y,1,ar))>Math.asin(6.05/ship.length())+Math.atan(halfH*d),'Occulted at '+t+' on '+w)
      }
      const trip=stellarTransit(sec)
      if(trip){
        close(trip.toKm/v.km,1,1e-8)
        assert.ok(v.km<prev.km)
        if(trip.leg===inner){
          const p=web.project(trip.u,trip.toKm)
          close(Math.hypot(p[0]-web.b[0],p[1]-web.b[1])/web.scale,trip.toKm,.01)
        }else{
          close(axes.target.distanceTo(v.sky)/v.ly,1,1e-8)
          assert.ok(axes.previous.target.distanceTo(v.sky)>axes.previous.target.distanceTo(prev.sky),'Reversal at '+sec)
        }
      }
      speed=pan
      prev=v
    }
    assert.equal(hold,26*60)
    assert.ok(prev.ly>71&&prev.ly<72)
  }
  console.log('Cassiopeia A. Both transfers, 26 s hold, 3D geometry, neutron-star rays and framing on '+sizes.length+' viewports.')
}

// For exact alignment the deflection at infinity equals the angle
// still outside the observer's orbit. Solve with full quadrature here
// and compare with the interpolated GPU solution in apparent radii.
function einsteinRadius(r){
  let lo=1/cco.lapse,hi=r/Math.sqrt(1-cco.compactness/r)
  for(let i=0;i<40;i++){
    const b=(lo+hi)*.5
    if(2*sweep(b,turningPoint(b))-Math.PI>sweep(b,1/r))lo=b
    else hi=b
  }
  return lo*cco.lapse
}

// Compare layers on the final, graded framebuffer. Keep the camera and
// exposure locked while varying emission, expansion or the illuminating
// flash. A successful compile alone would miss an occluded effect.
export async function testCassiopeia(page){
  const {width,height}=page.viewportSize(),ar=width/height,axes=casAxes(ar)
  // A previous layout check may have restored the browser size one
  // frame before the canvas receives its resize event. The angular
  // masks below must use the same projection as the live image.
  await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height&&
    stage.cinema.camera.aspect===width/height,{width,height})
  const layout=[262,336,337,338,354].map(t=>{
    const v=casViews(stops.cassiopeia+t,ar,axes,height)
    const ring=t===336||t===354?einsteinRadius(v.r):0
    return {t,x:v.star.x,y:v.star.y,zoom:v.zoom,limb:apparentSine(v.r),ring}
  })
  const report=await page.evaluate(async ({start,layout,halfH})=>{
    const {cinema:c,journey:j,craft}=stage
    await astra.frame(start-46)
    const g=j.cassiopeia,u=g.u,gl=c.renderer.getContext()
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    let base,time
    const read=()=>{
      c.draw(time)
      const a=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a)
      if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Cas A shader failure at '+time)
      return a
    }
    const change=(a,b)=>{
      let peak=0,total=0,count=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        peak=Math.max(peak,d)
        total+=d
        if(d>=6)count++
      }
      return [peak,+(total/w/h).toFixed(3),count]
    }
    const sample=async t=>{
      time=start+t
      await astra.frame(time)
      if(!g.root.visible||j.cygnus?.root.visible)throw Error('Cas A scene at '+t)
      base=read()
    }
    const toggle=(obj,key,n)=>{
      const prev=obj[key]
      if(prev===n)throw Error('No change in '+(obj.name||key)+' at '+time)
      obj[key]=n
      const other=read()
      obj[key]=prev
      return other
    }
    const hidden=obj=>change(base,toggle(obj,'visible',false))
    const alter=(uniform,n)=>change(base,toggle(uniform,'value',n))
    // Thin, grazing shock fronts can cover a single MSAA sample. A
    // single overflowing HDR value then lights a large patch of bloom.
    // Check luminance coherence even as the gas moves across the frame.
    const light=buf=>{
      let sum=0
      for(let i=0;i<buf.length;i+=4)sum+=.24*buf[i]+.69*buf[i+1]+.07*buf[i+2]
      return sum/(w*h)
    }
    for(const t of [-31,37,425]){
      await sample(t-1/120)
      const before=light(base)
      await sample(t+1/120)
      const delta=Math.abs(light(base)-before)
      if(!(delta<.8))throw Error('Shock brightness jumped by '+delta+' at '+t)
    }
    await sample(-46)
    const glints=[hidden(craft.root),hidden(g.distant.mesh),hidden(g.field)]
    await sample(26)
    const counts=g.bands.map(b=>b.geometry.userData.samples)
    const population=counts.reduce((sum,n)=>sum+n,0)
    const compact=Math.min(innerWidth,innerHeight)<620&&matchMedia('(pointer:coarse)').matches
    const expected=compact?[37250,34800,17000]:[74500,69677,33923]
    if(counts.length!==3||counts.some((n,i)=>n!==expected[i]))throw Error('Incomplete Cas A volume: '+counts)
    const mask=c.camera.layers.mask,focal=u.focal.value
    const bands=g.bands.map(hidden)
    if(mask!==1||c.camera.layers.mask!==mask||u.focal.value!==focal||c.renderer.getRenderTarget())
      throw Error('Cas A left a different camera or render target active')
    const shell=[hidden(g.ejecta),hidden(g.web),...g.layers.map(hidden),alter(u.years,u.years.value+3)]
    await sample(56)
    const echo=[hidden(g.reflection),alter(u.age,u.age.value+2)]
    await sample(96)
    const front=g.layers.map(hidden)
    await sample(138)
    const ejecta=[hidden(g.ejecta),hidden(g.sheet),alter(u.years,u.years.value+.5)]
    await sample(170)
    const web=[hidden(g.web),alter(u.oxygen,0)]
    await sample(202)
    const xray=hidden(g.xray.mesh)
    await sample(297)
    const locked=base
    const heat=[alter(u.age,u.age.value+1.5),alter(u.surfacePower,0)]
    const images=[],rings=[]
    let disc
    for(const {t,x,y,zoom,limb,ring} of layout){
      await sample(t)
      const without=t===262?null:toggle(u.starLight,'value',0)
      // Measure in angular coordinates, including off-axis distortion.
      const step=2*halfH/(h*zoom),cx=x*w*step,cy=y*h*step
      const axis=Math.hypot(cx,cy,1),sectors=Array(36).fill(0)
      let sum=0,sq=0,n=0,peak=0,area=0,white=0,edge=0,edgeN=0
      let flux=0,weighted=0,tint=0
      for(let row=0;row<h;row++)for(let col=0;col<w;col++){
        const px=(col+.5-.5*w)*step,py=(row+.5-.5*h)*step
        const cosine=(1+cx*px+cy*py)/(axis*Math.hypot(px,py,1))
        const r=Math.sqrt(Math.max(0,1-cosine*cosine))/limb,k=(row*w+col)*4
        if(without){
          const d=Math.max(base[k]-without[k],base[k+1]-without[k+1],base[k+2]-without[k+2])
          if(d>32&&r>1&&(!ring||Math.abs(r-ring)<.04)){
            peak=Math.max(peak,d)
            area++
            sectors[Math.floor((1+Math.atan2(py-cy,px-cx)/Math.PI)*18)%36]++
            if(ring&&d>50){
              weighted+=d*r
              flux+=d
              tint+=base[k]-without[k]-(base[k+2]-without[k+2])
            }
          }
        }else if(r<.86){
          const a=base[k]
          sum+=a
          sq+=a*a
          n++
          if(Math.min(a,base[k+1],base[k+2])>249)white++
        }else if(r>.971&&r<.994){edge+=base[k];edgeN++}
      }
      if(ring)rings.push([ring,weighted/flux,tint/area])
      if(without)images.push([peak,area,sectors.filter(n=>n>0).length])
      else disc=[Math.round(sum/n),Math.round(Math.sqrt(sq/n-(sum/n)**2)),Math.round(edge/edgeN),white/n]
    }
    // Probe the actual time-mapped flare and photosphere responses at 60 Hz.
    let prev,flare=0,step=0,surface=0,point=0
    for(let i=191*60;i<247*60;i++){
      stage.start()
      j.draw(start+i/60)
      const f=c.flares[3].z,s=u.surfacePower.value
      const b=g.xray.mesh.visible?g.xray.mesh.material.uniforms.strength.value:0
      flare=Math.max(flare,f)
      if(prev){
        step=Math.max(step,Math.abs(f-prev.f))
        surface=Math.max(surface,Math.abs(s-prev.s))
        point=Math.max(point,Math.abs(b-prev.b))
      }
      prev={f,s,b}
    }
    await sample(420)
    const receding=[hidden(g.ejecta),hidden(craft.root)]
    await sample(297)
    const replay=change(base,locked)
    await astra.frame(start-93)
    if(g.root.visible||!j.cygnus?.root.visible)throw Error('Leaking remnant after seek')
    return {glints,population,bands,shell,echo,front,ejecta,web,xray,heat,disc,images,rings,flare,step,surface,point,receding,replay}
  },{start:stops.cassiopeia,layout,halfH})
  console.log('Cassiopeia A. Layers, thermal emission, lens and replay',JSON.stringify(report))
  const {glints,population,shell,echo,front,ejecta,web,xray,heat,disc,images,rings,flare,step,surface,point,receding,replay}=report
  assert.ok(population>=89000&&[...glints,xray,...receding].every(([peak,,n])=>peak>32&&n>6))
  assert.ok(report.bands.every(([peak,mean,n])=>peak>12&&mean>.05&&n>120),'Missing Cas A emission band')
  assert.ok([...shell,...front,...echo,...ejecta,...web,...heat].every(([peak,mean,n])=>peak>15&&mean>.14&&n>300))
  assert.ok(disc[0]>disc[2]+16&&disc[1]>10&&disc[3]<.04,'No resolved thermal structure')
  assert.ok(images.every(([peak,area])=>peak>56&&area>40))
  assert.ok(images[0][2]>27&&images[1][2]>19&&images[2][2]<images[0][2]-4&&images[3][2]>19,'Lensing did not resolve')
  for(const [expected,measured] of rings)close(expected,measured,.01)
  assert.ok(rings[0][2]>0&&rings[1][2]<0,'The two lensed stars should retain their distinct colors')
  assert.ok(flare>.5&&step<.009&&surface<.045&&point<.054,'Discontinuous approach')
  assert.ok(replay[0]<4,'Seeking changes the remnant')
}

// Sample the true off-axis outline with the same implied focal length as
// the shader. During the atmospheric skim the horizon intentionally fills
// the bottom of the frame. For the two full-disc views, keep it clear.
function limbPixels(view,w,h){
  const {camera,eye,r,zoom}=view
  const mid=eye.clone().negate().applyQuaternion(camera.clone().invert())
  const a=mid.clone().cross({x:0,y:1,z:0}).normalize(),b=a.clone().cross(mid)
  const radius=Math.tan(Math.asin(apparentSine(r)))
  return Array.from({length:72},(_,i)=>{
    const phase=Math.PI*i/36
    const point=mid.clone().addScaledVector(a,radius*Math.cos(phase)).addScaledVector(b,radius*Math.sin(phase))
    const scale=zoom*h/(2*halfH*point.z)
    return [w/2-scale*point.x,h/2+scale*point.y]
  })
}
export async function testCassiopeiaLayout(page){
  const initial=page.viewportSize(),issues=[]
  try{
    for(const [width,height] of [...sizes.slice(0,9),[375,667],[480,830],[800,600],[960,600],[667,375],[1280,540]]){
      await page.setViewportSize({width,height})
      const ar=width/height,axes=casAxes(ar)
      const samples=[-62,-57,-46,-31,-27,-23,-19,-15,-9,-5,-2,2,12,20,28,42,51,56,60,64,76,85,98,
        112,121,134,143,157,168,181,193,199,213,221,225,229,233,237,241,246,253,257,260,262,265,269,
        277,286,298,306,319,323,333,336,340,346,351,354]
      const data=samples.map(offset=>{
        const sec=stops.cassiopeia+offset
        const view=casViews(sec,ar,axes,height)
        const nav=offset<0||offset>191&&offset<236
        const point=nav?offset<0?view.shell:view.star:offset>=51&&offset<=60?view.echo:null
        const outline=offset>=236&&offset<270||offset>=319?limbPixels(view,width,height):[]
        return [sec,offset,nav,point,outline]
      })
      const hits=await page.evaluate(async data=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const results={},panel=document.getElementById('observation'),titles=document.querySelector('.titles')
        const {cinema,craft}=stage,draw=cinema.draw
        cinema.draw=()=>{}
        try{
          for(const [t,offset,nav,target,outline] of data){
            await astra.frame(t)
            const p=craft.root.position.clone().project(cinema.camera)
            const x=(1+p.x)*innerWidth*.5,y=(1-p.y)*innerHeight*.5
            const bad=key=>(results[key]??=[]).push(offset)
            const tx=target&&(.5+target.x)*innerWidth,ty=target&&(.5-target.y)*innerHeight
            if(nav){
              const dial=document.getElementById('star-chart').getBoundingClientRect()
              const plate=document.getElementById('navigation').getBoundingClientRect()
              const scale=dial.width/450,k=plate.width/655
              for(const [u,v,id] of [[x,y,'probe'],[tx,ty,'star']]){
                const dx=(u-dial.left)/scale-225,dy=(v-dial.top)/scale-168
                if(!astra.state.navDrawn||Math.hypot(dx,dy)<111||Math.abs(dx)<82&&Math.abs(dy-129)<11||
                  u>plate.left+110*k&&u<plate.left+432*k&&v>plate.top+123*k&&v<plate.top+280*k)bad(id+'/chart')
              }
              continue
            }
            const info=panel.getBoundingClientRect(),caption=titles.getBoundingClientRect()
            const covered=(u,v)=>u>=info.left&&v>=info.top||u<=caption.right&&v>=caption.top
            if(panel.hidden||panel.querySelectorAll('dd').length!==7)bad('panel')
            if(info.left<caption.right&&info.top<caption.bottom)bad('overlap')
            if(panel.scrollWidth>panel.clientWidth+1||info.right>innerWidth+.5||info.top<0)bad('overflow')
            if(covered(x,y))bad('probe/labels')
            if(target&&(!target.visible||tx<0||tx>innerWidth||ty<0||ty>innerHeight||covered(tx,ty)))bad('echo')
            if(outline.some(([u,v])=>covered(u,v)))bad('limb/labels')
            for(const row of panel.querySelectorAll('.reading-numbers')){
              for(const name of ['dt','dd']){
                const [a,b]=row.querySelectorAll(name)
                if(a.getBoundingClientRect().right>b.getBoundingClientRect().left+.5||
                  a.scrollWidth>a.clientWidth+1||b.scrollWidth>b.clientWidth+1)bad(name)
              }
            }
            if(panel.dataset.body==='neutron'&&!panel.textContent.includes('CXOU J232327.9+584842'))bad('ID')
            if(panel.dataset.body==='neutronCarbon'){
              const units=[...panel.querySelectorAll('.reading-numbers dd small')].map(el=>el.textContent)
              if(units.join('/')!=='kg/km/W/cm'||panel.querySelectorAll('dt .solar-ratio').length!==2||
                panel.querySelector('.reading-periods dt .solar-ratio'))bad('units')
            }
          }
        }finally{cinema.draw=draw}
        return results
      },data)
      if(Object.keys(hits).length)issues.push([width,height,hits])
    }
  }finally{
    await page.setViewportSize(initial)
    await page.waitForFunction(({width,height})=>stage.cinema.camera.aspect===width/height,initial)
  }
  assert.deepEqual(issues,[],'Cas A labels and framing '+JSON.stringify(issues))
}
