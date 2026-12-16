// Pure geometry checks and in-memory WebGL measurements for the extended
// flight. Read the framebuffer only for numeric comparisons.
import assert from 'node:assert/strict'
import {Euler} from 'three'
import {stellarKeyTime,stellarScreenTime as playback} from '../src/stellarClock.ts'
import {AU,binaryBearing,binaryLY,discAtRange,lightYear,planets,proximaLY,
  radii,separationAB,separationC,starIds,stars,stellarLegs,stellarTransit,stellarWindows,stops} from '../src/centauri.ts'
import {activePole,centauriAxis,crossingAxis,crossingDistance,orientStar,starMotion,stellarFraming,stellarSky,stellarSpin,targetViews} from '../src/centauriView.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {halfH,rad,screen,track} from '../src/math.ts'
import {chapters,chapterAt,titleAt} from '../src/mission.ts'
import {observationAt,readings} from '../src/observations.ts'

const close=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<=tolerance,a+' vs '+b)
const aspects=[.4,390/844,9/16,3/4,.93,1,1.16,4/3,1.5,16/9,21/9,32/9]
const disc=(id,t,ar=16/9)=>targetViews(t,ar).list.find(v=>v.id===id)
const probeRadius=6.05 // bound on the deployed mesh, verified in WebGL below

function testCrossing(ar){
  const axis=crossingAxis(ar)
  const near=stellarFraming(playback(812.8),ar).z
  assert.ok(stellarFraming(playback(827),ar).z>14*near)
  assert.ok(stellarFraming(playback(839),ar).z<3*near)
  let previous,held=0
  const end=playback(841)
  for(let i=Math.ceil(playback(806)*60);i<=end*60;i++){
    const t=i/60,{x,y,z}=stellarFraming(t,ar),ship=screen(x,y,z,ar)
    const wing=Math.asin(probeRadius/ship.length())
    if(previous)assert.ok(Math.abs(Math.log(z/previous))<.034,'Abrupt change of scale at '+t)
    previous=z
    for(const v of targetViews(t,ar).list){
      const ray=screen(v.x,v.y,1,ar)
      assert.ok(ray.angleTo(ship)>wing+Math.atan(v.d*halfH)+.012,'Wing over '+v.id+' at '+t+' ar '+ar)
      if(v.id==='proxima'&&t>=stops.crossing+10.25&&t<=stops.crossing+14.25){
        held++
        const [yaw,pitch,roll]=track(stellarKeyTime(t),stellarSky)
        ray.applyEuler(new Euler(pitch,yaw,roll,'YXZ'))
        assert.ok(ray.angleTo(axis)<rad&&z>340&&v.d<.00001,'Lost the long shot at '+t)
      }
    }
  }
  assert.ok(held>=4*60,'Insufficient wide shot of the flight to Proxima')
}

export function testCentauriGeometry(){
  assert.deepEqual(stellarLegs.slice(0,5).map(l=>l.to),['proxima','proximaD','proximaB','rigil','toliman'])
  assert.deepEqual(Object.keys(planets).filter(id=>id.startsWith('proxima')).sort(),['proximaB','proximaD'])
  close(proximaLY,4.244,.001)
  close(binaryLY,4.344,.001)
  close(binaryBearing(0)/rad,2.2,.05)
  close(separationAB,18.132,.002)
  close(separationC,12200,50)
  close(stellarLegs[0].length/lightYear,proximaLY)
  close(crossingDistance(stops.deepSpace,null),0)
  close(crossingDistance(stops.proximaFlight,stellarTransit(stops.proximaFlight)),0)
  close(crossingDistance(stops.proxima,stellarTransit(stops.proxima)),proximaLY)
  close(crossingDistance(stops.triad,null),proximaLY)
  assert.equal(stellarLegs[2].simulation,true)
  assert.ok(separationC>separationAB*600)
  for(const w of stellarWindows){
    const owner=w.start<stops.galactic?w.id:w.start<stops.nuclear?'galactic':w.start<stops.minispiral?'nuclear':
      w.start<stops.sStars?'minispiral':w.start<stops.slingshot?'sStars':w.start<stops.escape?'slingshot':
        w.start<stops.milkyWay?'escape':'milkyWay'
    assert.equal(chapters[chapterAt(w.start)].id,owner)
    assert.equal(observationAt(w.start)?.id,w.id)
    assert.equal(observationAt(w.end-.0001)?.id,w.id)
    assert.notEqual(observationAt(w.end)?.id,w.id)
  }
  for(const [i,l] of stellarLegs.slice(0,5).entries()){
    const {a,b,scale,paths}=stellarCharts[i]
    close(Math.hypot(a[0]-b[0],a[1]-b[1]),l.length*scale)
    assert.ok(paths.flat().every(p=>Math.hypot(...p)<101))
    let previous=Infinity,lastDisc=disc(l.to,l.start-1/60)?.d??0,firstDot=0
    for(let frame=0;frame<=(l.end-l.start)*60;frame++){
      const t=l.start+frame/60,f=stellarTransit(t)
      assert.ok(f.toKm<=previous+.001&&f.toKm>radii[l.to])
      if(l.from!=='sol')assert.ok(f.fromKm>radii[l.from])
      close((f.toKm+f.fromKm)/l.length,1)
      const d=disc(l.to,t)?.d??0
      close(d,discAtRange(l.to,f.toKm),1e-7)
      assert.ok(d>=lastDisc-1e-8&&d-lastDisc<.15/60,l.to+' rush at '+t)
      if(d>.006&&!firstDot)firstDot=t
      if(t>l.navigation[0]&&t<l.navigation[3])assert.equal(observationAt(t),undefined)
      previous=f.toKm;lastDisc=d
    }
    assert.ok(firstDot&&l.end-firstDot>3,l.to+' should resolve before arrival')
    close(lastDisc,l.enter)
    if(l.from!=='sol')close(disc(l.from,l.start).d,l.exit)
    for(const at of [l.start,l.end]){
      const before=targetViews(at-.00001,16/9).list
      const after=targetViews(at+.00001,16/9).list
      for(const p of before){
        if(p.d<.00001)continue
        const q=after.find(v=>v.id===p.id)
        assert.ok(q,p.id+' disappeared at '+at)
        for(const k of ['x','y','d'])close(q[k],p[k],.00002)
      }
    }
  }
  for(const ar of aspects){
    testCrossing(ar)
    // The bearing is calculated on the unit sphere, including in portrait.
    for(const t of [801,810,816,822,824].map(playback)){
      const a=disc('rigil',t,ar),c=disc('proxima',t,ar)
      if(a)close(screen(a.x,a.y,1,ar).angleTo(screen(c.x,c.y,1,ar)),binaryBearing(stellarTransit(t).fromKm))
    }
    for(const id of starIds){
      const t=starMotion[id].apex
      const {x,y,d}=disc(id,playback(t),ar)
      const ray=screen(x,y,1,ar).normalize()
      const r=d*halfH/Math.hypot(1,d*halfH)
      const normal=activePole.clone().applyEuler(stellarSpin(id,t)).applyQuaternion(orientStar(id,ar))
      assert.ok(-normal.dot(ray)>r,'Hidden active region on '+id)
      for(const size of [1,1.15]){
        const p=ray.clone().addScaledVector(normal,size*r)
        const dx=-p.x/(p.z*ar*2*halfH),dy=-p.y/(p.z*2*halfH)
        assert.ok(Math.abs(dx)<.445&&Math.abs(dy)<.445,'Arc clipped on '+id+' at '+ar)
      }
    }
    for(const {id,start,end} of stellarWindows.slice(0,5)){
      let last=0,max=0
      for(let frame=0;frame<=(end-start)*60;frame++){
        const t=start+frame/60,p=disc(id,t,ar)
        assert.ok(p&&p.d>0&&Number.isFinite(p.depth))
        if(frame===0)assert.ok(p.d<.32&&Math.abs(p.x)+p.d/(2*ar)<.48)
        if(last)assert.ok(Math.abs(p.d-last)<.38/60,'Lens jump '+id+' at '+t)
        max=Math.max(p.d,max);last=p.d
      }
      assert.ok(max>1&&last<.7*max,'Missing close pass on '+id)
    }
    // Compare the actual sightlines, not just screen-space radii. Two
    // bright sources must never eclipse one another in the wide hold.
    for(let frame=(stops.triad+17)*60;frame<=(stops.triad+31)*60;frame++){
      const t=frame/60,{list,system}=targetViews(t,ar)
      const {x,y,z}=stellarFraming(t,ar),probe=screen(x,y,z,ar)
      const wing=Math.asin(probeRadius/probe.length())
      assert.equal(list.length,3)
      assert.equal(titleAt(chapterAt(t),t,true,false).title,0)
      assert.equal(observationAt(t),undefined)
      for(const a of list){
        assert.ok(Math.abs(a.x)+a.d/(2*ar)<.49&&Math.abs(a.y)+a.d/2<.49,'Clipped '+a.id+' '+ar)
        assert.ok(a.d>.064*Math.min(1,ar)&&a.flux>.98)
        const p=system[a.id].position
        close(p.length(),a.depth)
        assert.ok(p.angleTo(probe)>Math.atan(halfH*a.d)+wing+.012,
          'Astra overlaps '+a.id+' at '+t+' ar '+ar)
        for(const b of list){
          if(a===b)continue
          assert.ok(p.angleTo(system[b.id].position)>Math.atan(halfH*a.d)+Math.atan(halfH*b.d),
            a.id+' eclipsed at '+t+' ar '+ar)
        }
      }
    }
  }
  console.log('Alpha Centauri. Five continuous approaches, all star limbs and 14 clear seconds of the triple across',aspects.length,'viewports.')
}

// Exercise the actual display so a correct conversion cannot conceal a
// missing exponent, a misplaced comparison or a full-size unit.
export async function testCentauriUnits(page,language){
  const en=language==='en'
  const cases=stellarWindows.filter(w=>w.id in stars||w.id in planets).map(({id,start})=>{
    const star=stars[id],planet=planets[id]
    const solar=n=>en?'≈ '+n+' Suns':'约 '+n+' 个太阳'
    const earth=n=>en?'≈ '+n+' Earths':'约 '+n+' 个地球'
    const fields=star?[
      [en?'Mass':'质量',solar(star.mass),star.mass*readings.sun.mass,'kg'],
      [en?'Radius':'半径',solar(id==='betelgeuse'?983:star.radius),star.radius*readings.sun.diameter/2,'km'],
      [en?'Luminosity':'光度','',star.luminosity*3.828e26,'W']
    ]:[[en?'Minimum mass':'最小质量',earth(planet.minimum),planet.minimum*readings.earth.mass,'kg']]
    return {id,time:start+3,fields}
  })
  await page.evaluate(async cases=>{
    const panel=document.getElementById('observation')
    const size=node=>parseFloat(getComputedStyle(node).fontSize)
    for(const {id,time,fields} of cases){
      await astra.frame(time)
      const cells=panel.querySelectorAll('.reading-numbers>div')
      for(const [i,[title,comparison,quantity,unit]] of fields.entries()){
        const [label,value]=cells[i].children
        const note=label.querySelector('small'),symbol=value.querySelector('small')
        const exponent=value.querySelector('sup')
        const actual=Number(value.firstChild.textContent.replaceAll(',',''))*10**Number(exponent?.textContent??0)
        if(label.firstChild.textContent!==title||label.textContent!==title+comparison||
            comparison&&(!note||size(note)>=size(label))||symbol?.textContent!==unit||size(symbol)>=size(value)||
            Boolean(exponent)!==(unit!=='km')||!(Math.abs(actual/quantity-1)<.0005))
          throw Error('Invalid '+id+' '+title+' reading: '+cells[i].innerHTML)
        if(i===0&&note.getBoundingClientRect().right>cells[1].getBoundingClientRect().left-2)
          throw Error('Comparison against divider on '+id)
      }
    }
  },cases)
}

// Check the camera uniforms at 60 Hz without submitting thousands of
// draws, then sample the actual graded halo on either side of each old
// switch point. The subsequent flare on the surface is a separate event.
async function testApproachLight(page){
  const pair=centauriAxis(page.viewportSize().width/page.viewportSize().height).multiplyScalar(binaryLY).toArray()
  const samples=[[3,843.8],[3,844.2],[3,845.8],[1,993.33],[2,1038.93]].map(([slot,t])=>[slot,playback(t)])
  const result=await page.evaluate(async ({pair,samples,stops,wide})=>{
    await astra.frame(wide)
    const c=stage.cinema,j=stage.journey,gl=c.renderer.getContext()
    const baseline=stage.sky.u.baseline.value
    const field=c.scene.children.find(o=>o.geometry?.attributes.inverseRange)
    const ranges=field.geometry.attributes.inverseRange.array
    if(!ranges.some(x=>x>1/50)||!ranges.some(x=>x<1/3000)||baseline.length()<2||
      j.dust.u.focus.value.length()===0||j.dust.u.level.value>.25)
      throw Error('Missing depth in the crossing')
    // Shift the unresolved point by one pixel against a frozen sky.
    // Measure just the horizontal rays, excluding the much brighter core.
    const {x:w,y:h}=c.resolution
    const dot=j.centauri.bodies.proxima.beacon.mesh
    const pt=dot.position.clone().project(c.camera),origin=dot.position.y
    const pixel=-2*dot.position.z/(h*c.camera.projectionMatrix.elements[5])
    const span=Math.ceil(dot.scale.x/pixel),strip=new Uint8Array(2*span*6*4)
    const rays=()=>{
      c.draw(wide)
      gl.readPixels(Math.round(w*(1+pt.x)/2)-span,Math.round(h*(1+pt.y)/2)-3,
        2*span,6,gl.RGBA,gl.UNSIGNED_BYTE,strip)
      let sum=0
      for(let i=0;i<strip.length;i+=4){
        if(Math.abs(i/4%(2*span)-span+.5)<span*.16)continue
        sum+=strip[i]+2*strip[i+1]+strip[i+2]
      }
      return sum
    }
    dot.visible=false
    const sky=rays()
    dot.visible=true
    const energy=[-.5,-.25,0,.25,.5].map(dy=>{
      dot.position.y=origin+pixel*dy
      return rays()-sky
    })
    dot.position.y=origin
    if(Math.min(...energy)<=0||Math.max(...energy)>1.06*Math.min(...energy))
      throw Error('Flickering diffraction streak '+energy)
    let maxStep=0,steer=0,previousKey
    for(const [a,b] of [[stops.proximaFlight,stops.proxima+.1],[stops.rigil-11,stops.rigil],
        [stops.toliman-12,stops.toliman],[stops.triad,stops.outbound+4]]){
      let last
      for(let frame=a*60;frame<=b*60;frame++){
        const t=frame/60
        stage.start()
        j.draw(t)
        if(t>=stops.proxima-4&&t<=stops.proxima+.1){
          const key=stage.sun.position.clone().sub(stage.craft.root.position)
          if(previousKey)steer=Math.max(steer,key.angleTo(previousKey))
          previousKey=key
        }
        const values=c.flares.slice(1).map(light=>light.z)
        const sum=values.reduce((a,b)=>a+b,0)
        if(!(sum>=0&&sum<.54)||t>=stops.triad+17&&t<=stops.triad+31&&values.some(v=>v<=0))
          throw Error('Missing or overexposed light at '+t)
        values.push(sum,c.exposure)
        if(last)for(let i=0;i<values.length;i++)maxStep=Math.max(maxStep,Math.abs(values[i]-last[i]))
        last=values
      }
    }
    if(baseline.distanceTo(baseline.clone().fromArray(pair))>1e-6)throw Error('Parallax reset after arrival')
    const radius=Math.ceil(h*.05),size=2*radius,data=new Uint8Array(size*size*4)
    const halo=(slot,t)=>{
      stage.fly(t)
      const light=c.flares[slot]
      if(light.z<.01)throw Error('Missing lens response at '+t)
      const x=(light.x+.5)*w,y=(light.y+.5)*h,l=Math.round(x)-radius,b=Math.round(y)-radius
      gl.readPixels(l,b,size,size,gl.RGBA,gl.UNSIGNED_BYTE,data)
      let n=0,lum=0
      for(let v=0;v<size;v++)for(let u=0;u<size;u++){
        const r2=((l+u+.5-x)**2+(b+v+.5-y)**2)/(h*h)
        if(r2<.023**2||r2>.047**2)continue
        const k=4*(u+v*size)
        lum+=.29*data[k]+.61*data[k+1]+.1*data[k+2]
        n++
      }
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Cannot read halo')
      return lum/n
    }
    let jump=0
    for(const [slot,at] of samples){
      const frame=Math.round(at*60)
      jump=Math.max(jump,Math.abs(halo(slot,frame/60)-halo(slot,(frame-1)/60)))
    }
    await astra.frame(770)
    if(baseline.lengthSq()||c.flares.slice(1).some(v=>v.z))throw Error('Light leaked into the Solar System')
    return {maxStep,jump,steer}
  },{pair,samples,stops,wide:playback(827)})
  assert.ok(result.maxStep<.006&&result.jump<6&&result.steer<.023,'Sudden light on approach '+JSON.stringify(result))
  console.log('Stellar approaches. Peak lens step',result.maxStep.toFixed(4),'sampled halo change',result.jump.toFixed(2),'light turn',result.steer.toFixed(4))
}

export async function testCentauri(page){
  await testApproachLight(page)
  await testCentauriUnits(page,'zh')
  const sample=[['proxima',5],['proximaD',7],['proximaB',6],['rigil',5],['toliman',5]]
    .map(([id,age])=>[id,stops[id]+age])
  const result=await page.evaluate(async ({visits,sample,probeRadius,stops,flare})=>{
    const c=stage.cinema,j=stage.journey,gl=c.renderer.getContext()
    const {x:w,y:h}=c.resolution
    const pixels=t=>{
      c.draw(t)
      const a=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU error at '+t)
      return a
    }
    const maximum=(a,b)=>{
      let d=0
      for(let i=0;i<a.length;i+=4)d=Math.max(d,Math.abs(a[i+1]-b[i+1]))
      return d
    }
    const disk=(id,a,b)=>{
      const body=j.centauri.bodies[id].group
      if(!body.visible||!body.children[0].visible)throw Error('Unlit '+id)
      const v=body.position.clone().project(c.camera)
      const cx=w*(.5+.5*v.x),cy=h*(.5+.5*v.y)
      const r=.36*h*body.scale.x*c.camera.projectionMatrix.elements[5]/body.position.length()
      let n=0,s=0,s2=0,rgb=[0,0,0],delta=0
      const x0=Math.max(0,Math.floor(cx-r)),y0=Math.max(0,Math.floor(cy-r))
      for(let y=y0;y<Math.min(h,cy+r);y+=2)for(let x=x0;x<Math.min(w,cx+r);x+=2){
        if((x-cx)**2+(y-cy)**2>r*r)continue
        const i=4*(x+y*w)
        for(let k=0;k<3;k++)rgb[k]+=a[i+k]
        const l=(a[i]+2*a[i+1]+a[i+2])*.25
        s+=l;s2+=l*l;n++
        if(b)delta+=Math.abs(a[i+1]-b[i+1])
      }
      return {id,n,color:rgb.map(x=>Math.round(x/n)),rms:Math.sqrt(s2/n-(s/n)**2),change:delta/n}
    }
    const live=[]
    for(const [id,t] of sample){
      await astra.frame(t)
      const body=j.centauri.bodies[id]
      if(!j.centauri.root.visible||!stage.craft.root.visible)throw Error('Missing scene '+id)
      const panel=document.getElementById('observation')
      const box=panel.getBoundingClientRect(),title=document.querySelector('.titles').getBoundingClientRect()
      if(panel.hidden||panel.dataset.body!==id||panel.querySelectorAll('dd').length!==7||
        panel.scrollWidth>panel.clientWidth+1||box.right>innerWidth+.5||box.top<0||
        box.left<title.right&&box.top<title.bottom)throw Error('Reading bounds '+id)
      if(getComputedStyle(panel).backgroundColor!=='rgba(0, 0, 0, 0)')throw Error('Opaque reading '+id)
      if(id==='proximaD'||id==='proximaB'){
        if(!/最小质量/.test(panel.textContent)||!/尚未确定/.test(panel.textContent)||
          !/艺术想象/.test(panel.textContent)||/4,?200|6,?500/.test(panel.textContent))
          throw Error('Unmeasured value presented as an observation')
      }
      // Freeze the lens and physical surface. Advancing only the shader
      // clock must move convective cells and clouds, while d stays rocky.
      stage.craft.root.visible=false
      const a=pixels(t)
      body.u.clock.value+=3
      const b=pixels(t)
      body.u.clock.value-=3
      live.push(disk(id,a,b))
    }
    await astra.frame(flare)
    const burst=j.centauri.bodies.proxima
    const location=burst.activeRegion.project(c.camera)
    if(Math.abs(location.x)>.8||Math.abs(location.y)>.8||!burst.loops.visible||!burst.corona.visible)
      throw Error('Missed Proxima flare')
    const flash=pixels(flare)
    burst.u.burst.value=0;c.flare.z=0
    const contrast=maximum(flash,pixels(flare))
    await astra.frame(stops.triad+21)
    if(!j.centauri.paths.group.visible||!document.getElementById('observation').hidden||
      +document.querySelector('.titles').style.opacity>0)throw Error('Interrupted triple shot')
    const probe=stage.craft.root,point=probe.position.clone()
    let radius=0
    probe.traverseVisible(mesh=>{
      if(!mesh.isMesh)return
      const coords=mesh.geometry.attributes.position
      for(let i=0;i<coords.count;i++){
        point.fromBufferAttribute(coords,i).applyMatrix4(mesh.matrixWorld)
        radius=Math.max(radius,point.distanceTo(probe.position))
      }
    })
    if(radius<5.45||radius>probeRadius)throw Error('Unexpected deployed radius '+radius)
    const a=pixels(stops.triad+21)
    const colors=['rigil','toliman','proxima'].map(id=>disk(id,a))
    await astra.frame(stops.outbound+.6)
    if(j.frontier.system.visible)throw Error('Sun reappeared during the final dolly')
    const ending=pixels(stops.outbound+.6)
    await astra.frame(770)
    if(j.centauri.root.visible||!j.frontier.system.visible)throw Error('System leaked across a seek')
    await astra.frame(stops.outbound+.6)
    const again=maximum(ending,pixels(stops.outbound+.6))
    await astra.frame(stops.triad+21)
    const replay=maximum(a,pixels(stops.triad+21))
    await astra.frame(stops.transfer+1)
    if(j.frontier.system.visible||j.centauri.root.visible||!j.barnard.root.visible)
      throw Error('The camera did not leave Alpha Centauri')
    for(const {id,start} of visits){
      await astra.frame(start+1.5)
      if(document.querySelector('#observation').dataset.body!==id)throw Error('Seek missed '+id)
    }
    return {colors,replay,again,contrast,live}
  },{visits:stellarWindows,sample,probeRadius,stops,flare:playback(starMotion.proxima.apex)})
  const {colors,replay,again,contrast,live}=result
  for(const {id,n,color,rms,change} of live){
    assert.ok(n>150&&color[0]>55&&rms>3,id+' has no surface detail '+JSON.stringify(live))
    if(id!=='proximaD')assert.ok(change>.12,id+' is static '+JSON.stringify(live))
  }
  const [A,B,C]=colors.map(s=>s.color)
  assert.ok(A[2]>B[2]+35&&B[1]>C[1]+15&&C[0]>C[2]+70,JSON.stringify(colors))
  assert.ok(colors.every(s=>s.n>40&&s.rms>1.4),JSON.stringify(colors))
  assert.ok(contrast>60,'Weak flare '+contrast)
  assert.ok(replay<=2&&again<=2,'Unstable seeking '+replay+' / '+again)
  console.log('Alpha Centauri. Color of A, B and C',colors.map(s=>s.color.join('/')).join(', '),
    'flare contrast',contrast,'replay difference',Math.max(replay,again),
    'surface change',live.map(s=>s.change.toFixed(1)).join('/'))
}
