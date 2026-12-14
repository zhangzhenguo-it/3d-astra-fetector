// Test the trajectory at display cadence. Browser checks below measure
// the rendered light in memory without capturing images or video.
import assert from 'node:assert/strict'
import {AU,C,lightYear,siriusLegLY,siriusLY,skyPositions} from '../src/astrometry.ts'
import {barnardFraming} from '../src/barnardView.ts'
import {discAtRange,stellarLegs,stellarTransit} from '../src/centauri.ts'
import {halfH,rad,screen} from '../src/math.ts'
import {observationAt} from '../src/observations.ts'
import {dwarfDensity,lensScales,siriusGap,siriusOrbit,siriusRadius,siriusStars,siriusStops as s} from '../src/sirius.ts'
import {siriusAxes,siriusFraming,siriusViews} from '../src/siriusView.ts'
import {stellarCharts} from '../src/stellarChart.ts'

// CSS height matters as well as aspect ratio. The two 16:9 sizes reserve
// very different proportions of the frame for the same readouts.
const viewports=[[360,900],[390,844],[360,640],[768,1024],[744,800],[800,800],
  [696,600],[1024,768],[900,600],[1920,1080],[2520,1080],[3840,1080],[568,320],[1024,600]]
const close=(x,y,e=1e-6)=>assert.ok(Math.abs(x-y)<e,x+' vs '+y)
const circle=r=>[(Math.hypot(r,2)-r)/2,(Math.hypot(r,2)+r)/2]

function checkFraming(width,height){
  const ar=width/height
  const axes=siriusAxes(ar)
  const view=(t,f)=>siriusViews(t,ar,axes,f,height)
  const framing=t=>siriusFraming(t,ar,height)
  const old=barnardFraming(s.siriusFlight,ar)
  const rig=framing(s.siriusFlight)
  for(const k in old)close(old[k],rig[k])
  let prior=view(s.siriusFlight)
  close(prior.sky.distanceTo(axes.start),0)
  close(axes.start.distanceTo(axes.end),siriusLegLY)
  let spin=0,points=0
  for(let i=s.siriusFlight*60+1;i<s.arcturusFlight*60;i++){
    const t=i/60,f=stellarTransit(t),v=view(t,f)
    const {x,y,z}=framing(t)
    assert.ok(Math.max(Math.abs(x),Math.abs(y))<.4,'Probe at the edge of the gate at '+t)
    const {a,b,q,zoom}=v
    // The two sightlines describe one binary even when only one member
    // is visible. Test the orientation as well as the scalar distance.
    close(b.clone().sub(a).applyQuaternion(q).divideScalar(siriusGap).distanceTo(axes.chord),0)
    assert.ok(a.length()>siriusRadius.siriusA&&b.length()>siriusRadius.siriusB)
    const speed=q.angleTo(prior.q)*60/rad
    assert.ok(speed<(t<s.siriusA?45:20)&&Math.abs(speed-spin)<(t<s.siriusA?.8:.15),'Camera slew at '+t+' in '+ar)
    spin=speed
    if(t>=s.toSirius+13.5)close(axes.end.clone().sub(v.sky).distanceTo(a.clone().applyQuaternion(q).divideScalar(lightYear)),0)
    for(const key of ['primary','dwarf']){
      const body=v[key]
      if(!body)continue
      const ray=screen(body.x/zoom,body.y/zoom,1,ar)
      assert.ok(ray.angleTo(key==='primary'?a:b)<1e-6)
      close(body.d,discAtRange(body.id,body.km)*zoom)
      if(prior[key])assert.ok(Math.abs(body.d-prior[key].d)<.28/60,'Disc jump at '+t)
    }
    if(f){
      const first=f.leg.to==='siriusA'
      const body=first?v.primary:v.dwarf
      close((first?a:b).length()/f.toKm,1)
      if(!first){
        close(a.length()/f.fromKm,1)
        assert.ok(!v.primary||!v.dwarf,'Both ends of the same chord are in front of the camera')
      }
      if(t>=f.leg.navigation[0]&&t<f.leg.navigation[3])assert.equal(observationAt(t),undefined)
      if(t>=(first?s.toSirius+13.5:s.toDwarf+24)){
        const p=screen(x,y,z,ar)
        assert.ok(body&&Math.abs(body.x)<.5&&Math.abs(body.y)<.5,'Target lost at '+t)
        const ray=screen(body.x,body.y,1,ar)
        const clearance=p.angleTo(ray)-Math.atan(halfH*body.d)-Math.asin(6.05/p.length())
        assert.ok(clearance>.002,'Wing over '+body.id+' at '+t+' in '+ar)
        if(t>=s.toSirius+16&&t<=s.toSirius+22.5){
          assert.ok(z>600&&body.d<.000001&&speed<2.8)
          points++
        }
      }
    }
    prior=v
  }
  assert.ok(points>=6.5*60)
  assert.ok(prior.sky.distanceTo(axes.end)>.09)
  // An interpolated pose that comes to rest on both sides is still a
  // visible interruption. Check velocity through both entrances and exits.
  for(const [time,key,sign] of [[s.siriusA,'primary',1],[s.toDwarf,'primary',-1],
      [s.siriusB,'dwarf',1],[s.siriusPair,'dwarf',-1]]){
    const [a,b,c]=[-1,0,1].map(i=>view(time+i/60)[key])
    assert.ok(sign*(b.d-a.d)>.09*b.d/60&&sign*(c.d-b.d)>.09*b.d/60)
    for(const k of ['x','y','d'])close((b[k]-a[k])*60,(c[k]-b[k])*60,.002)
  }
  for(const [key,time,apex] of [['primary',s.siriusA,s.siriusA+26],['dwarf',s.siriusB,s.siriusB+23]]){
    const body=view(time)[key],rim=view(apex)[key]
    assert.ok(Math.abs(body.x)+body.d/(2*ar)<.46&&Math.abs(body.y)+body.d/2<.46)
    // At closest approach the star fills the foreground but the upper
    // limb must still cross the gate, with real sky above it.
    const top=Math.tan(Math.atan(rim.d*halfH)+Math.atan(rim.y*2*halfH))/(2*halfH)
    assert.ok(rim.d>2.1&&top>.04&&top<.245)
  }
  const pair=view(s.alignment),{ring}=pair
  const [inner,outer]=circle(ring.source)
  close(Math.hypot(ring.dx,ring.dy),0)
  close(ring.opaque*ring.radius*2,pair.dwarf.d,.00001)
  assert.ok(inner>ring.opaque+.3&&ring.radius*outer/ar+Math.abs(ring.x)<.45)
  assert.ok(ring.radius*outer+Math.abs(ring.y)<.45&&pair.zoom>180)
  for(const t of [s.alignment-5,s.alignment+5]){
    const off=view(t).ring
    assert.ok(Math.hypot(off.dx,off.dy)>off.source)
  }
}
export function testSiriusGeometry(){
  close(siriusLY,8.608,.0001)
  close(siriusLegLY,14.42188,.00001)
  close(siriusGap/AU,29.515699)
  close(siriusGap/C,14728.475,.001)
  close(dwarfDensity/1e9,2.702,.001)
  close(lensScales(.19*AU).einstein,.000458465,1e-9)
  close(siriusOrbit.a**3/siriusOrbit.years**2,siriusStars.siriusA.mass+siriusStars.siriusB.mass,.002)
  assert.ok(skyPositions.sirius.angleTo(skyPositions.barnard)>160*rad)
  for(const [i,leg] of stellarLegs.entries()){
    if(!(leg.to in siriusStars))continue
    const {a,b,bar,scale,paths}=stellarCharts[i]
    close(Math.hypot(a[0]-b[0],a[1]-b[1]),leg.length*scale)
    if(leg.to==='siriusA')assert.equal(bar,lightYear)
    else{
      assert.equal(paths.length,2)
      for(const j of [0,1])close(a[j]*siriusStars.siriusA.mass+b[j]*siriusStars.siriusB.mass,0)
    }
    let range=Infinity
    for(let i=leg.start*60;i<=leg.end*60;i++){
      const {fromKm,toKm}=stellarTransit(i/60)
      assert.ok(toKm<range&&toKm>0)
      close((fromKm+toKm)/leg.length,1)
      range=toKm
    }
  }
  for(const [w,h] of viewports)checkFraming(w,h)
  console.log('Sirius. Two physical baselines, four moving handovers and aligned finite-source images across',viewports.length,'viewports.')
}

// Check the actual control insets and localized caption boxes. A probe
// centre clear of all labels does not guarantee that the booms are clear.
export async function testSiriusLayout(page){
  const initial=page.viewportSize()
  const resize=async size=>{
    await page.setViewportSize(size)
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  }
  try{
    for(const [width,height] of [[320,568],[390,844],[568,320],[1024,600],[800,800]]){
      await resize({width,height})
      await page.evaluate(async s=>{
        await document.fonts.ready
        const {craft,cinema,journey}=stage
        const caption=document.querySelector('.titles'),panel=document.querySelector('#observation')
        // Use canvas bounds after the player has applied its safe-area
        // offsets. Check the dial and the strip of scale labels below it.
        for(const t of [s.toSirius+12.85,s.toSirius+19.65,s.toSirius+25.25,s.toSirius+28.4,s.toDwarf+2,s.toDwarf+26,s.siriusB-1.8]){
          await astra.frame(t)
          const dial=document.getElementById('star-chart').getBoundingClientRect()
          const text=document.getElementById('navigation').getBoundingClientRect()
          if(!astra.state.navDrawn||!dial.width||!text.width)throw Error('Missing Sirius chart at '+t)
          const q=dial.width/450,k=text.width/655
          function checkPoint(obj){
            const p=obj.position.clone().project(cinema.camera)
            const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
            const dx=(x-dial.left)/q-225,dy=(y-dial.top)/q-168
            if(Math.hypot(dx,dy)<111||Math.abs(dx)<78&&Math.abs(dy-129)<10||
              x>text.left+110*k&&x<text.left+432*k&&y>text.top+123*k&&y<text.top+280*k)
              throw Error(obj.name+' under navigation at '+t+' in '+innerWidth+'×'+innerHeight)
          }
          checkPoint(craft.root)
          for(const star of [journey.sirius.primary,journey.sirius.dwarf]){
            if(star.group.visible)checkPoint(star.group)
            else if(star.beacon.mesh.visible)checkPoint(star.beacon.mesh)
          }
        }
        for(const t of [s.siriusA,s.siriusA+35,s.siriusB,s.siriusB+33.7,s.siriusPair,s.alignment,s.alignment+5.5,s.toArcturus+3]){
          await astra.frame(t)
          const {primary,dwarf}=journey.sirius
          const [title,data]=[caption,panel].map(el=>el.getBoundingClientRect())
          if(!panel.hidden&&(title.right>data.left&&title.bottom>data.top||panel.scrollWidth>panel.clientWidth+1))
            throw Error('Sirius text overlap at '+t)
          function clear(p,what,radius=0){
            p.project(cinema.camera)
            const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2
            for(const box of panel.hidden?[title]:[title,data]){
              if(Math.hypot(Math.max(0,box.left-x,x-box.right),Math.max(0,box.top-y,y-box.bottom))<=radius)
                throw Error(what+' behind text at '+t+' in '+innerWidth+'×'+innerHeight)
            }
          }
          if(craft.root.visible){
            clear(craft.root.position.clone(),'Astra')
            for(const boom of craft.booms)clear(boom.localToWorld(boom.position.clone().set(0,2.905,0)),'Boom')
          }
          if(t===s.siriusA||t===s.siriusB){
            const star=t===s.siriusA?primary.group:dwarf.group
            const r=star.scale.x,range=star.position.length()
            clear(star.position.clone(),star.name,innerHeight*.5*cinema.camera.projectionMatrix.elements[5]*r/Math.sqrt(range*range-r*r))
          }
          if(primary.lens.visible){
            const u=primary.lens.material.uniforms
            const {x,y}=dwarf.group.position.clone().project(cinema.camera)
            const scale=innerHeight/u.plateScale.value.y
            // Sample the outer image of the limb as the source crosses
            // the axis and then sweeps down toward the caption.
            for(let i=0;i<64;i++){
              const angle=Math.PI*i/32
              const dx=u.source.value.x+Math.cos(angle)*u.sourceRadius.value
              const dy=u.source.value.y+Math.sin(angle)*u.sourceRadius.value
              const k=.5+Math.hypot(.5,1/Math.hypot(dx,dy))
              const X=(1+x)*innerWidth/2+dx*k*scale,Y=(1-y)*innerHeight/2-dy*k*scale
              if(X<title.right&&Y>title.top)throw Error('Caption over the arc at '+t)
            }
          }
          if(t>s.toArcturus)clear(primary.beacon.mesh.position.clone(),'Receding binary')
        }
      },s)
    }
  }finally{await resize(initial)}
}

export async function testSirius(page){
  const {seam,points,light,stars,profile,replay}=await page.evaluate(async s=>{
    const c=stage.cinema,j=stage.journey,gl=c.renderer.getContext()
    const {x:w,y:h}=c.resolution,ship=stage.craft.root
    const pixels=t=>{
      c.draw(t)
      const data=new Uint8Array(4*w*h)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error at '+t)
      return data
    }
    const snapshot=()=>{
      const sky=stage.sky.u
      return [...ship.position.toArray(),...ship.quaternion.toArray(),...stage.sun.position.toArray(),
        ...sky.baseline.value.toArray(),...sky.attitude.value.toArray(),sky.field.value,sky.skyLight.value,
        sky.colorDrift.value,c.exposure,j.dust.u.level.value]
    }
    await astra.frame(s.siriusFlight-.00001)
    const old=snapshot()
    await astra.frame(s.siriusFlight+.00001)
    const seam=Math.max(...snapshot().map((x,i)=>Math.abs(x-old[i])))
    const world=j.sirius,{primary,dwarf}=world
    await astra.frame(s.toSirius+19.3)
    if(!world.root.visible||j.barnard.root.visible||!primary.beacon.mesh.visible||primary.group.visible||
       dwarf.beacon.mesh.visible||!j.dust.u.focus.value.length()||!j.dust.u.level.value||
       j.dust.u.level.value>.25||ship.position.length()<850)throw Error('Incorrect deep crossing')
    const point=obj=>{
      const v=obj.position.clone().project(c.camera)
      return [(1+v.x)*w/2,(1+v.y)*h/2]
    }
    const frame=pixels(s.toSirius+19.3)
    const points=[ship,primary.beacon.mesh].map(obj=>{
      const [x,y]=point(obj)
      obj.visible=false
      const off=pixels(s.toSirius+19.3)
      obj.visible=true
      let peak=0
      for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
        const n=4*(Math.floor(y+j)*w+Math.floor(x+i))
        peak=Math.max(peak,frame[n+1]-off[n+1])
      }
      return peak
    })
    // Scan exposure, halo power and directional light through every
    // camera change. Only the selected frames below need to reach the GPU.
    const light={step:0,peak:0,steer:0}
    let last
    for(let i=s.siriusFlight*60;i<s.arcturusFlight*60;i++){
      const t=i/60
      stage.start()
      j.draw(t)
      const powers=[c.exposure,c.flares[1].z,c.flares[2].z]
      if(powers.some(x=>!Number.isFinite(x)||x<0)||c.flares[0].z||c.flares[3].z)throw Error('Invalid optics at '+t)
      if(!ship.visible&&t<s.siriusPair+8)throw Error('Lost foreground at '+t)
      const dir=stage.sun.position.clone().sub(ship.position)
      if(last){
        for(let k=0;k<powers.length;k++)light.step=Math.max(light.step,Math.abs(powers[k]-last.powers[k]))
        if(stage.sun.intensity>.01)light.steer=Math.max(light.steer,last.dir.angleTo(dir))
      }
      light.peak=Math.max(light.peak,...powers.slice(1))
      last={dir,powers}
    }
    const stars=[]
    for(const [body,t] of [[primary,s.siriusA+9],[dwarf,s.siriusB+10]]){
      await astra.frame(t)
      const panel=document.getElementById('observation')
      if(!body.group.visible||!body.shell.visible||!ship.visible||panel.hidden||panel.dataset.body!==body.id||
        panel.scrollWidth>panel.clientWidth+1||getComputedStyle(panel).backgroundColor!=='rgba(0, 0, 0, 0)')
        throw Error('Bad view or readings on '+body.id)
      if(!panel.textContent.includes(body===primary?'9,845':'25,369')||
        (body===dwarf&&!panel.textContent.includes('80.65')))throw Error('Missing measurements')
      const [x,y]=point(body.group)
      ship.visible=false
      // Advance the atmosphere alone with camera, rotation, film grain
      // and lighting frozen. A rotating bitmap fails this test.
      const a=pixels(t)
      body.u.age.value+=3
      const b=pixels(t)
      body.u.age.value-=3
      let n=0,r=0,g=0,blue=0,change=0,l=0,sq=0,white=0
      const span=Math.floor(Math.min(w,h)*.151)
      for(let j=-span;j<span;j++)for(let i=-span;i<span;i++){
        const k=4*(Math.floor(y+j)*w+Math.floor(x+i))
        const lum=(a[k]+2*a[k+1]+a[k+2])/4
        r+=a[k];g+=a[k+1];blue+=a[k+2];l+=lum;sq+=lum**2
        if(lum>250)white++
        for(let c=0;c<3;c++)change+=Math.abs(b[k+c]-a[k+c])
        n++
      }
      stars.push({r:r/n,g:g/n,b:blue/n,change:change/(3*n),white:white/n,spread:Math.sqrt(sq/n-(l/n)**2)})
    }
    await astra.frame(s.alignment)
    if(ship.visible||!primary.lens.visible||primary.group.visible||primary.beacon.mesh.visible||
       !dwarf.group.visible||!document.getElementById('observation').hidden||astra.state.navDrawn)
      throw Error('Stale overlay or extra image at alignment')
    const center=point(dwarf.group),lens=primary.lens.material.uniforms
    const ring=pixels(s.alignment),scale=h/lens.plateScale.value.y
    // Sample complete circles. The white core, dark gap, two edges of
    // the finite image and outer sky are independently predicted in JS.
    const profile=[.23,.60,1,1.52].map(r=>{
      let lo=255,hi=0,total=0
      for(let i=0;i<96;i++){
        const a=i*Math.PI/48
        const x=Math.floor(center[0]+Math.cos(a)*r*scale)
        const y=Math.floor(center[1]+Math.sin(a)*r*scale)
        const k=4*(y*w+x)
        const l=(ring[k]+2*ring[k+1]+ring[k+2])*.25
        lo=Math.min(lo,l);hi=Math.max(hi,l);total+=l
      }
      return {lo,hi,avg:total/96}
    })
    // The two opposite-parity images must be present *before* and *after*
    // the ring. Their centres follow the point-lens quadratic, independently
    // of the inverse mapping used to sample the extended photosphere.
    const sample=new Uint8Array(4*7*7)
    const peak=(x,y)=>{
      gl.readPixels(Math.floor(x)-3,Math.floor(y)-3,7,7,gl.RGBA,gl.UNSIGNED_BYTE,sample)
      let level=0
      for(let k=0;k<sample.length;k+=4)level=Math.max(level,(sample[k]+2*sample[k+1]+sample[k+2])*.25)
      return level
    }
    for(const t of [s.alignment-6,s.alignment+5.5]){
      stage.fly(t)
      const [x,y]=point(dwarf.group),u=lens.source.value
      const m=Math.hypot(.5,1/u.length())
      for(const factor of [.5+m,.5-m]){
        const step=factor*h/lens.plateScale.value.y
        if(peak(x+u.x*step,y+u.y*step)<165)throw Error('Missing gravitational image at '+t)
      }
    }
    // A dim, opaque sphere must never mask the image during the change
    // of focal length, even when the two projected centres nearly agree.
    for(const t of [-17.2,-16.5,13.05,14.05,14.5].map(dt=>s.alignment+dt)){
      stage.fly(t)
      const {x,y}=c.flares[1]
      if(peak(w*(.5+x),h*(.5+y))<200)throw Error('Loss of Sirius A during zoom at '+t)
    }
    await astra.frame(s.toSirius-9)
    if(world.root.visible||!ship.visible||!j.barnard.root.visible||stage.sky.u.field.value<.39)
      throw Error('Stale telephoto projection after rewinding')
    await astra.frame(s.alignment)
    const second=pixels(s.alignment)
    let replay=0
    for(let i=0;i<ring.length;i++)replay=Math.max(replay,Math.abs(ring[i]-second[i]))
    return {seam,points,light,stars,profile,replay}
  },s)
  assert.ok(seam<.01&&Math.min(...points)>14,JSON.stringify({seam,points}))
  assert.ok(light.step<.008&&light.peak>.37&&light.peak<1&&light.steer<.012,JSON.stringify(light))
  const [a,b]=stars
  assert.ok(a.b-a.r>b.b-b.r+8&&a.spread>6&&a.change>4&&b.change>.25&&b.g>220&&
    stars.every(star=>star.white<.12),JSON.stringify(stars))
  const [core,gap,arc,edge]=profile
  assert.ok(core.lo>195&&gap.hi<130&&arc.lo>150&&arc.avg>190&&edge.avg<85,JSON.stringify(profile))
  assert.ok(replay<3,'Replay error '+replay)
  console.log('Sirius. Probe/star contrast',points.join('/'),'lens step',light.step.toFixed(4),
    'surface change',stars.map(p=>p.change.toFixed(1)).join('/'),
    'radial levels',profile.map(p=>Math.round(p.avg)).join('/'),'replay error',replay)
}
