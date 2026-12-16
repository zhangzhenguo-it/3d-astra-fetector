import assert from 'node:assert/strict'
import {arcturusLegLY,arcturusLY,lightYear,siriusLY} from '../src/astrometry.ts'
import {arcturus,giantRadius,periodDays} from '../src/arcturus.ts'
import {giantAxes,giantViews,giantFraming} from '../src/arcturusView.ts'
import {siriusFraming,siriusViews} from '../src/siriusView.ts'
import {stellarLegs,stops} from '../src/centauri.ts'
import {stellarCharts} from '../src/stellarChart.ts'
import {halfH,rad,screen} from '../src/math.ts'

const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
const screens=[[320,568],[390,844],[360,900],[568,320],[768,1024],[800,800],[1024,600],[1366,768],[1920,1080],[2520,1080],[3840,1080]]
export function testGiantGeometry(){
  close(arcturusLegLY,41.254569)
  close(arcturusLY,36.716917)
  close(arcturus.luminosity,196.14,.01)
  close(periodDays,3.29746,.00001)
  const leg=stellarLegs.find(l=>l.to==='arcturus')
  const {a,b,scale,bar,labels}=stellarCharts[stellarLegs.indexOf(leg)]
  const sun=labels.find(l=>l.id==='sol').p
  assert.equal(leg.to,'arcturus')
  for(const [p,q,ly] of [[a,b,arcturusLegLY],[a,sun,siriusLY],[b,sun,arcturusLY]]){
    close(Math.hypot(p[0]-q[0],p[1]-q[1])/(scale*lightYear),ly)
  }
  close(bar/lightYear,5)
  for(const [w,h] of screens){
    const ar=w/h,axes=giantAxes(ar),start=leg.start
    const view=t=>giantViews(t,ar,axes,h)
    const old=siriusViews(start,ar,axes.previous,null,h)
    const startPose=siriusFraming(start,ar,h)
    const pose=giantFraming(start,ar,h)
    for(const key in pose)close(pose[key],startPose[key])
    let prev=view(start),spin=old.q.angleTo(siriusViews(start-1/60,ar,axes.previous,null,h).q)*60/rad,held=0
    close(prev.sky.distanceTo(old.sky),0)
    close(prev.q.angleTo(old.q),0)
    close(prev.sirius.x,old.primary.x)
    close(prev.sirius.y,old.primary.y)
    const incoming=siriusViews(start-1/60,ar,axes.previous,null,h),outgoing=view(start+1/60)
    const velocity=prev.sky.clone().sub(incoming.sky),next=outgoing.sky.clone().sub(prev.sky)
    assert.ok(velocity.angleTo(next)<.001,'Abrupt course change on leaving Sirius')
    const before=incoming.primary,after=outgoing.sirius
    assert.ok(Math.hypot(ar*(before.x+after.x-2*prev.sirius.x),
      before.y+after.y-2*prev.sirius.y)<.00005,'Sirius jumped during the turn')
    for(let i=start*60+1;i<stops.betelgeuseFlight*60;i++){
      const t=i/60,v=view(t),{star,transit,km,sky,q}=v
      const {x,y,z}=giantFraming(t,ar,h)
      const speed=q.angleTo(prev.q)*60/rad
      assert.ok(speed<(t<stops.arcturus?25:21)&&Math.abs(spin-speed)<(t<stops.arcturus?.6:.34),'Slew at '+t+' on '+w+'×'+h+' '+spin+' to '+speed)
      assert.ok(Math.abs(x)<.42&&Math.abs(y)<.42&&km>1.09*giantRadius)
      assert.ok(km>0&&Math.abs(Math.log(km/prev.km))<(t<stops.arcturus?.035:.021),'Range step at '+t)
      close(axes.target.distanceTo(sky),km/lightYear)
      if(transit){
        assert.ok(km<prev.km)
        close((transit.fromKm+km)/leg.length,1)
      }
      if(t>=stops.toArcturus+23){
        assert.ok(star,'Lost target at '+t)
        const ray=screen(star.x/v.zoom,star.y/v.zoom,1,ar).normalize()
        close(ray.angleTo(v.sight),0)
        if(t<=stops.arcturus){
          const probe=screen(x,y,z,ar)
          const clear=probe.angleTo(screen(star.x,star.y,1,ar))-Math.atan(halfH*star.d)-Math.asin(6.05/probe.length())
          assert.ok(clear>.001,'Probe over Arcturus at '+t+' on '+w+'×'+h+' clearance '+clear)
        }
        if(t<=stops.toArcturus+34){
          assert.ok(z>800&&speed<1.05&&star.d<.000001,'Hold interrupted at '+t)
          held++
        }
      }
      prev=v;spin=speed
    }
    assert.ok(held>=11*60)
    for(const t of [stops.arcturus,stops.toBetelgeuse]){
      const [a,b,c]=[-1,0,1].map(i=>view(t+i/60).star.d)
      close((b-a)*60,(c-b)*60,.002)
      assert.ok(Math.abs(b-a)*60>.012)
    }
    const {x,y,d}=view(stops.arcturus).star
    assert.ok(Math.abs(x)+d/(2*ar)<.47&&Math.abs(y)+d/2<.47)
    const near=view(stops.arcturus+36).star
    assert.ok(near.d>5&&Math.abs(Math.atan(near.d*halfH)+Math.atan(near.y*2*halfH))<.1)
    assert.ok(prev.km>.029*lightYear&&prev.star.d<.00016)
  }
  console.log('Arcturus. Three baselines, 11 s distant hold and continuous limb crossing on',screens.length,'viewports.')
}

// Measure the actual GPU passes. Suppress a layer at a time with the
// lens, star orientation and grain locked. No screenshots are written.
export async function testGiant(page){
  const report=await page.evaluate(async ({stops})=>{
    await astra.frame(stops.arcturusFlight-1)
    await astra.frame(stops.toArcturus+28.5)
    const {cinema:c,journey:j,craft}=stage
    const gas=j.arcturus,gl=c.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const pixels=t=>{
      c.draw(t)
      const data=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Bad giant draw')
      return data
    }
    function change(a,b){
      let total=0,n=0,peak=0
      for(let i=0;i<a.length;i+=4){
        const delta=Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))
        peak=Math.max(peak,delta)
        total+=delta
        if(delta>=4)n++
      }
      return [peak,+(total/(w*h)).toFixed(3),n]
    }
    const base=pixels(stops.toArcturus+28.5)
    const points=[craft.root,gas.point.mesh].map(obj=>{
      obj.visible=false
      const [peak]=change(base,pixels(stops.toArcturus+28.5))
      obj.visible=true
      return peak
    })
    // Track optics before tone mapping. Only count the unresolved core
    // while it can contribute light inside the gate.
    let last
    const optics={flare:0,step:0,disc:0,point:0}
    for(let i=stops.arcturusFlight*60-1;i<stops.betelgeuseFlight*60;i++){
      const t=i/60
      stage.start()
      j.draw(t)
      const light=[c.exposure,c.flares[1].z,c.flares[2].z]
      const disc=gas.root.visible&&gas.giant.visible?gas.u.power.value:0
      const point=gas.point.mesh.visible?gas.point.mesh.material.uniforms.strength.value:0
      const dir=stage.sun.position.clone().sub(craft.root.position)
      const dust=j.dust.u.time.value
      if(!craft.root.visible||light.some(x=>!Number.isFinite(x)||x<0))throw Error('Invalid exposure at '+t)
      optics.flare=Math.max(optics.flare,light[2])
      if(last){
        if(dir.angleTo(last.dir)>.01||dust<=last.dust)throw Error('Discontinuous light or dust at '+t)
        optics.step=Math.max(optics.step,...light.map((x,k)=>Math.abs(x-last.light[k])))
        optics.disc=Math.max(optics.disc,Math.abs(disc-last.disc))
        if(t>=stops.toArcturus+23)optics.point=Math.max(optics.point,Math.abs(point-last.point))
      }
      last={light,disc,point,dir,dust}
    }
    await astra.frame(stops.arcturus+3)
    const readout=document.getElementById('observation')
    if(readout.hidden||readout.dataset.body!=='arcturus'||!readout.textContent.includes('4,286')||
      !readout.textContent.includes('36.72')||!readout.textContent.includes('3.3'))throw Error('Giant readout')
    const t=stops.arcturus+36
    await astra.frame(t)
    const full=pixels(t)
    const layers=[gas.photosphere,gas.atmosphere,gas.wind].map(obj=>{
      obj.visible=false
      const diff=change(full,pixels(t))
      obj.visible=true
      return diff
    })
    gas.u.days.value+=.38
    const boiling=change(full,pixels(t))
    gas.u.days.value-=.38
    gas.u.mode.value=1
    const bright=pixels(t)
    gas.u.mode.value=-1
    const variation=change(bright,pixels(t))
    await astra.frame(stops.arcturus+68)
    if(!readout.hidden||!gas.giant.visible)throw Error('Missing clear full disc')
    await astra.frame(t)
    const replay=change(full,pixels(t))
    return {points,optics,layers,boiling,variation,replay}
  },{stops})
  console.log('Arcturus, probe and star / photosphere, gas, wind / convection / oscillation / replay',JSON.stringify(report))
  assert.ok(report.points.every(n=>n>40))
  const {step,flare,disc,point}=report.optics
  assert.ok(step<.005&&flare>.7&&flare<1&&disc<.025&&point<.06)
  assert.ok(report.layers.every(([peak,,count])=>peak>10&&count>300))
  assert.ok(report.boiling[1]>2&&report.variation[1]>1)
  assert.ok(report.replay[0]<3)
}

export async function testGiantLayout(page){
  const initial=page.viewportSize()
  try{
    for(const [width,height] of screens.slice(0,8)){
      await page.setViewportSize({width,height})
      await page.evaluate(async stops=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const panel=document.getElementById('observation'),titles=document.querySelector('.titles')
        for(const offset of [-22.5,-16.5,-6.5,-2.5,.5,7,17,36,48,55]){
          const t=stops.arcturus+offset
          await astra.frame(t)
          const {craft,journey,cinema}=stage
          const ship=craft.root.position.clone().project(cinema.camera)
          const x=(ship.x+1)*innerWidth/2,y=(1-ship.y)*innerHeight/2
          if(t<stops.arcturus){
            const dial=document.getElementById('star-chart').getBoundingClientRect()
            const nav=document.getElementById('navigation').getBoundingClientRect()
            const scale=dial.width/450,k=nav.width/655
            const star=journey.arcturus.point.mesh.position.clone().project(cinema.camera)
            for(const [u,v] of [[x,y],[(1+star.x)*innerWidth/2,(1-star.y)*innerHeight/2]]){
              const dx=(u-dial.left)/scale-225,dy=(v-dial.top)/scale-168
              if(!astra.state.navDrawn||Math.hypot(dx,dy)<111||Math.abs(dx)<82&&Math.abs(dy-129)<11||
                u>nav.left+110*k&&u<nav.left+432*k&&v>nav.top+123*k&&v<nav.top+280*k)
                throw Error('Chart covers subject at '+t+' '+innerWidth+'x'+innerHeight)
            }
          }else{
            const info=panel.getBoundingClientRect(),caption=titles.getBoundingClientRect()
            if(panel.hidden||info.left<caption.right&&info.top<caption.bottom||panel.scrollWidth>panel.clientWidth+1||
              x>=info.left&&y>=info.top||x<=caption.right&&y>=caption.top)
              throw Error('Giant text collision at '+t+' '+innerWidth+'x'+innerHeight+' '+JSON.stringify([x,y,caption,info]))
          }
        }
      },stops)
    }
  }finally{await page.setViewportSize(initial)}
}
