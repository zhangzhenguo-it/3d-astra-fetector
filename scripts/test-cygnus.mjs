// No captured frames. Check the physical model independently, then
// measure the live shader's contribution to the graded framebuffer.
import assert from 'node:assert/strict'
import {cygnusLegLY,cygnusLY,cygnusPosition,lightYear} from '../src/astrometry.ts'
import {redFraming,redViews} from '../src/betelgeuseView.ts'
import {AU,stellarLegs,stellarTimeAtRange,stellarTransit,stops} from '../src/centauri.ts'
import {cygnus,donorSurface,gravityNormal,gravityRadius,hdeRadius,innerLagrange,jetPitch,
  jetSpeed,massFraction,pairGap,pairRadii,phaseAt,rochePotential} from '../src/cygnus.ts'
import {buildRayTable,captureSamples,criticalImpact,impactAt,impactColumn,integrateRayColumns,rayWidth,stepsPerRadian} from '../src/cygnusGravity.ts'
import {cygnusAxes,cygnusViews,cygnusFraming,cygnusWide} from '../src/cygnusView.ts'
import {halfH,rad,screen,TAU,V} from '../src/math.ts'
import {stellarCharts} from '../src/stellarChart.ts'

const close=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)
const sizes=[[320,568],[360,900],[390,844],[568,320],[844,390],[768,1024],[800,800],
  [1024,600],[1366,768],[1920,1080],[2520,1080],[3840,1080]]

function checkRays(){
  const a=buildRayTable()
  assert.ok(a.every(Number.isFinite))
  const staged=new Float32Array(a.length)
  for(let i=1;i<rayWidth;i+=128)integrateRayColumns(staged,i,Math.min(i+128,rayWidth))
  assert.deepEqual(staged,a)
  // At infinity the orbit starts radially at q=0. It either reaches
  // q=b/2 at the horizon or exits symmetrically at q=0. Check the
  // first integral (q')²+q²(1−2q/b)=1 at intermediate angles as well.
  for(let i=1;i<rayWidth;i++){
    const b=impactAt(i),captured=i<captureSamples,end=a[i]
    close(impactColumn(b),i,1e-7)
    assert.ok(captured?b<criticalImpact:b>criticalImpact)
    assert.ok(captured?end>a[i-1]:end>Math.PI&&end<a[i-1]||i===captureSamples)
    const ordinate=t=>{
      const x=t*stepsPerRadian,j=Math.floor(x),k=(j+1)*rayWidth+i
      return a[k]+(a[k+rayWidth]-a[k])*(x-j)
    }
    close(ordinate(end),captured?b/2:0,.000012)
    for(let j=2;j<end*stepsPerRadian-1;j+=11){
      const k=(j+1)*rayWidth+i,q=a[k],v=.5*stepsPerRadian*(a[k+rayWidth]-a[k-rayWidth])
      close(v*v+q*q*(1-2*q/b),1,.001)
      if(!captured)close(q,ordinate(end-j/stepsPerRadian),.0001)
    }
  }
  assert.ok(a[captureSamples-1]>2*TAU&&a[captureSamples]>2*TAU)
  const i=rayWidth-1
  close((a[i]-Math.PI)*impactAt(i),4,.004)
}
export function testCygnusGeometry(){
  checkRays()
  close(cygnusPosition.length(),cygnusLY)
  close(cygnusLegLY,6889.061,.001)
  close(gravityRadius,31.3,.01)
  close(jetSpeed,203859,.2)
  close(jetPitch*pairGap/jetSpeed,cygnus.period*86400)
  close(pairGap,36501087,3)
  close(phaseAt(36)-phaseAt(0),TAU)
  const surface=donorSurface(),nose=surface(1,0,0)
  assert.ok(nose<innerLagrange&&nose>surface(-1,0,0)*1.09)
  assert.ok(nose>1.22*surface(0,0,1))
  close(gravityNormal(innerLagrange,0,0).x,0)
  const potential=rochePotential(nose,0,0)
  let volume=0
  for(let i=0;i<4096;i++){
    const z=1-2*(i+.5)/4096,r=Math.sqrt(1-z*z),a=2.3999632297*i
    const p=V(r*Math.cos(a),r*Math.sin(a),z),d=surface(p.x,p.y,p.z)
    p.multiplyScalar(d)
    volume+=d**3
    close(rochePotential(p.x,p.y,p.z),potential,2e-7)
    assert.ok(gravityNormal(p.x,p.y,p.z).dot(p)>0)
  }
  close(Math.cbrt(volume/4096),hdeRadius/pairGap,.00002)
  const index=stellarLegs.findIndex(l=>l.to==='cygnus')
  const [voyage,local]=stellarLegs.slice(index,index+2)
  const [sky,map]=stellarCharts.slice(index,index+2)
  close(voyage.length/lightYear,cygnusLegLY)
  close(sky.bar/lightYear,1000)
  close(local.length,pairGap)
  assert.deepEqual([voyage.from,voyage.to,local.from,local.to],['betelgeuse','cygnus','hde','x1'])
  const start=stops.cygnusFlight,arrival=stops.cygnus
  const classic=stellarTimeAtRange('cygnus',50*AU)
  close(stellarTransit(classic).toKm/AU,50,1e-8)
  assert.ok(stellarTransit(classic-.01).toKm>50*AU&&stellarTransit(classic+.01).toKm<50*AU)
  assert.ok(classic>voyage.navigation[1]&&classic<voyage.navigation[2])
  assert.throws(()=>stellarTimeAtRange('cygnus',0),RangeError)
  for(const [w,h] of sizes){
    const ar=w/h,axes=cygnusAxes(ar)
    close(cygnusViews(classic,ar,axes,h).range*pairGap/AU,50,1e-8)
    const old=redViews(start,ar,axes.previous,h)
    const earlier=redFraming(start,ar,h),next=cygnusFraming(start,ar,h)
    for(const key in earlier)close(earlier[key],next[key])
    let prev=cygnusViews(start,ar,axes,h),spin=null,held=0,near=Infinity
    close(prev.sky.distanceTo(old.sky),0)
    close(prev.q.angleTo(old.q),0)
    close(prev.orange.x,old.star.x)
    close(prev.orange.y,old.star.y)
    for(let i=start*60+1;i<stops.casFlight*60;i++){
      const sec=i/60,t=sec-arrival,f=cygnusViews(sec,ar,axes,h)
      const {q,range,donor,hole,observer,star,black,pole}=f
      const speed=q.angleTo(prev.q)/rad*60
      const {x,y,z}=cygnusFraming(sec,ar,h)
      const ship=screen(x,y,z,ar),wing=Math.asin(6.05/ship.length())
      assert.ok(speed<21&&(spin===null||Math.abs(spin-speed)<.46),'Pan at '+t)
      if(t>=285)assert.ok(speed<2.6,'The sky follows the orbit on departure at '+t)
      assert.ok(Math.abs(x)<.42&&Math.abs(y)<.42&&Math.abs(Math.log(range/prev.range))<.019)
      close(donor.distanceTo(hole),1,1e-5)
      if(t>=0){
        const d=observer.length(),r=surface(observer.x/d,observer.y/d,observer.z/d)
        assert.ok(d>r+.02,'Inside Roche surface at '+t)
      }
      if(t>=0&&t<=36){
        assert.ok(Math.abs(black.x)<.49&&Math.abs(black.y)<.49&&
          Math.abs(star.x)+.6*star.d/ar<.5&&Math.abs(star.y)+.6*star.d<.5)
        assert.ok(ship.angleTo(screen(black.x,black.y,1,ar))>wing)
      }
      if(t>=112&&t<269){
        const eye=observer.clone().sub(V(1))
        near=Math.min(near,black.R)
        assert.ok(eye.normalize().dot(pole)>.071,'Disc collision '+t)
      }
      if(t>=147&&t<=253){
        const radius=Math.asin(criticalImpact*Math.sqrt(1-2/black.R)/black.R)*f.zoom
        const r=Math.tan(radius)/(2*halfH)
        assert.ok(Math.abs(black.x)+r/ar<.48&&Math.abs(black.y)+r<.48)
        assert.ok(ship.angleTo(screen(black.x,black.y,1,ar))>wing+radius,'Shadow occulted at '+t)
      }
      if(sec>=stops.toCygnus+26&&t<0){
        assert.ok(ship.angleTo(screen(star.x,star.y,1,ar))>wing+Math.atan(halfH*star.d))
        if(sec>=stops.toCygnus+35&&sec<stops.toCygnus+60){
          assert.ok(z>1180&&speed<.66&&star.d<1e-7&&cygnusWide(sec)>.999)
          held++
        }
      }
      const transit=stellarTransit(sec)
      if(transit){
        const {leg,u,toKm}=transit
        assert.ok(range<prev.range)
        close(toKm/(range*pairGap),1,1e-7)
        if(leg===local){
          const [a,b]=map.project(u,toKm)
          close(Math.hypot(a-map.b[0],b-map.b[1])/map.scale,toKm,.001)
          close(Math.hypot(a-map.a[0],b-map.a[1])/map.scale,donor.length()*pairGap,.001)
          close(black.R*gravityRadius,toKm,.001)
        }else if(f.hand===1){
          close(f.sky.distanceTo(axes.target)*lightYear/toKm,1,1e-7)
        }
      }
      prev=f
      spin=speed
    }
    close(near,22.8)
    assert.ok(held===25*60&&prev.range*pairGap>1.6*lightYear)
  }
  console.log('Cygnus X-1. Roche volume, orbit, 1,535 rays, two approaches, 25 s hold and complete shadow on',sizes.length,'viewports.')
}

export async function testCygnus(page){
  const {width:w,height:h}=page.viewportSize(),ar=w/h
  const v=cygnusViews(stops.cygnus+175,ar,cygnusAxes(ar),h)
  const shadow=Math.asin(criticalImpact*Math.sqrt(1-2/v.black.R)/v.black.R)
  const eye=v.hole.clone().negate().normalize()
  const dividingLine=v.pole.clone().applyQuaternion(v.camera.clone().invert()).cross(eye).normalize()
  const split=cygnusViews(stops.cygnus+202,ar,cygnusAxes(ar),h).black
  const report=await page.evaluate(async ({s,shadow,zoom,bx,by,halfH,side,split})=>{
    const start=s.cygnus
    await astra.frame(s.cygnusFlight-.5)
    await astra.frame(start-43)
    const {cinema:c,journey:j,craft}=stage
    const g=j.cygnus,u=g.u,gl=c.renderer.getContext()
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const pixels=t=>{
      c.draw(t)
      const a=new Uint8Array(w*h*4)
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Cygnus shader failure')
      return a
    }
    const change=(a,b)=>{
      let peak=0,total=0,count=0
      for(let i=0;i<a.length;i+=4){
        const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
        total+=delta
        peak=Math.max(peak,delta)
        if(delta>=5)count++
      }
      return [peak,Number((total/w/h).toFixed(3)),count]
    }
    let base,time
    const sample=async t=>{
      time=start+t
      await astra.frame(time)
      if(!g.root.visible||j.betelgeuse?.root.visible||j.arcturus?.root.visible)throw Error('Double exposure')
      base=pixels(time)
    }
    const hidden=obj=>{
      if(!obj.visible)throw Error(obj.name+' hidden at '+time)
      obj.visible=false
      const diff=change(base,pixels(time))
      obj.visible=true
      return diff
    }
    const replace=(uniform,n)=>{
      const previous=uniform.value
      uniform.value=n
      const diff=change(base,pixels(time))
      uniform.value=previous
      return diff
    }
    await sample(-43)
    const beacons=[hidden(craft.root),hidden(g.beacon.mesh),hidden(g.field)]
    let previous,step=0,disc=0,point=0,maxFlare=0
    for(let i=s.cygnusFlight*60;i<start*60+2*60;i++){
      stage.start()
      j.draw(i/60)
      const flare=c.flares[1].z,light=c.exposure,star=u.resolved.value
      const dot=g.beacon.mesh.visible?g.beacon.mesh.material.uniforms.strength.value:0
      if(!Number.isFinite(flare+light+star+dot))throw Error('Invalid stellar flux')
      maxFlare=Math.max(maxFlare,flare)
      if(previous){
        step=Math.max(step,Math.abs(flare-previous.flare),Math.abs(light-previous.light))
        disc=Math.max(disc,Math.abs(star-previous.star))
        if(i/60>start-55)point=Math.max(point,Math.abs(dot-previous.dot))
      }
      previous={flare,light,star,dot}
    }
    await sample(61)
    const blue=[hidden(g.photosphere),hidden(g.atmosphere),hidden(g.wind),replace(u.pulseTime,u.pulseTime.value+1.64)]
    await sample(87)
    const inflow=hidden(g.captured)
    await sample(96)
    const jet=hidden(g.jets)
    await sample(175)
    // Measure the actual capture region in angular units. The lens centre
    // is off axis, so even the shadow outline is not a screen-space circle.
    let core=0,shadowN=0,outer=0,outerN=0,clip=0,approach=0,approachN=0
    const cx=bx*c.camera.aspect*2*halfH/zoom,cy=by*2*halfH/zoom,len=Math.hypot(1,cx,cy)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const px=(x+.5-w/2)*2*halfH/(h*zoom),py=(y+.5-h/2)*2*halfH/(h*zoom)
      const r=Math.acos(Math.min(1,(1+cx*px+cy*py)/(len*Math.hypot(1,px,py))))/shadow
      const k=4*(w*y+x)
      if(r<.42){core+=Math.max(base[k],base[k+1],base[k+2]);shadowN++}
      if(r>1.23&&r<1.77){
        outer+=base[k+1];outerN++
        if(px*side[0]+py*side[1]-side[2]<0){approach+=base[k+1];approachN++}
      }
      if(Math.min(base[k],base[k+1],base[k+2])>248)clip++
    }
    const dark=Math.round(core/shadowN),bright=Math.round(outer/outerN)
    const sides=[Math.round(approach/approachN),Math.round((outer-approach)/(outerN-approachN))]
    const detail={dark,bright,sides,clip:clip/w/h,ring:replace(u.haloPower,0),
      plasma:replace(u.gasTime,u.gasTime.value+.77),corona:replace(u.coronaPower,0)}
    const locked=base
    await sample(194)
    const images=replace(u.guidePower,0)
    // After alignment a single source should form two separate images
    // on opposite sides, at unequal distances from the lens centre.
    await sample(202)
    const power=u.guidePower.value
    u.guidePower.value=0
    const withoutStar=pixels(time)
    u.guidePower.value=power
    const peaks=Array.from({length:36},()=>[0,0])
    for(let i=0;i<base.length;i+=4){
      const light=base[i]-withoutStar[i]
      if(light<50)continue
      const x=(i/4)%w+.5-w*(.5+split.x),y=Math.floor(i/4/w)+.5-h*(.5+split.y)
      const k=Math.floor(18*(Math.atan2(y,x)/Math.PI+1))%36
      if(light>peaks[k][0])peaks[k]=[light,Math.hypot(x,y)/Math.min(w,h)]
    }
    const counterimage=peaks.slice(0,18).some(([light,r],i)=>{
      const [opposite,other]=peaks[i+18]
      return Math.min(light,opposite)>65&&Math.abs(other-r)>.032
    })
    await sample(220)
    const arcs=replace(u.companionPower,0)
    await sample(244)
    const launch=hidden(g.jets)
    await sample(255)
    const funnel=hidden(g.jets)
    await sample(293)
    const radio=hidden(g.jets),bend=replace(u.pitch,1e8)
    await sample(175)
    const replay=change(locked,base)
    await sample(s.casFlight-start-1/60)
    if(!craft.root.visible||!craft.plume.visible)throw Error('Missing departure')
    await astra.frame(s.casFlight)
    if(g.root.visible||!j.cassiopeia?.root.visible||!craft.plume.visible)throw Error('Invalid Cas A handover')
    await astra.frame(s.arcturus+25)
    if(g.root.visible||j.cassiopeia.root.visible||!j.arcturus.root.visible)throw Error('Leaking view on seek')
    return {beacons,step,disc,point,maxFlare,blue,inflow,jet,detail,images,counterimage,arcs,launch,funnel,radio,bend,replay}
  },{s:stops,shadow,zoom:v.zoom,bx:v.black.x,by:v.black.y,halfH,side:dividingLine.toArray(),split})
  console.log('Cygnus X-1. Glints, flow, shadow, lens, plasma, radio, replay',JSON.stringify(report))
  const {beacons,step,disc,point,maxFlare,blue,inflow,jet,detail,images,arcs,radio,bend,replay}=report
  assert.ok(beacons.every(([peak])=>peak>23))
  assert.ok(step<.024&&disc<.051&&point<.09&&maxFlare>.42)
  assert.ok([...blue,inflow,jet,arcs,report.launch,report.funnel,radio,bend].every(([peak,,n])=>peak>8&&n>75))
  assert.ok(detail.dark<30&&detail.bright>65&&detail.clip<.08)
  assert.ok(detail.sides[0]>detail.sides[1]+12,'Doppler asymmetry')
  assert.ok(report.counterimage,'Missing stellar counterimage')
  assert.ok(detail.ring[0]>38&&detail.plasma[1]>2&&detail.corona[0]>23&&images[0]>10)
  assert.ok(replay[0]<4)
}

// Project the actual off-axis critical cone into the same CSS pixels as
// the HUD. The outline on the image plane is generally an ellipse.
function shadowOutline({hole,black,zoom},width,height){
  const r=Math.tan(Math.asin(criticalImpact*Math.sqrt(1-2/black.R)/black.R))
  const d=hole.clone().normalize(),right=V().crossVectors(d,V(0,1,0)).normalize()
  const up=V().crossVectors(d,right)
  return Array.from({length:64},(_,i)=>{
    const a=TAU*i/64
    const ray=d.clone().addScaledVector(right,r*Math.cos(a)).addScaledVector(up,r*Math.sin(a))
    const k=zoom*height/(2*halfH*ray.z)
    return [width/2-k*ray.x,height/2+k*ray.y]
  })
}

export async function testCygnusLayout(page){
  const initial=page.viewportSize()
  const issues=[]
  try{
    for(const [width,height] of [...sizes.slice(0,9),[375,667],[480,830],[800,600],[960,600]]){
      await page.setViewportSize({width,height})
      const ar=width/height,axes=cygnusAxes(ar)
      const samples=[-60,-54,-41,-30,-24,-15,-6,-3,2,9,17,22,24,37,46,53,62,69,
        87,94,101,115,121,131,145,148,152,162,170,176,181,188,195,206,213,218,219,224,245,259,268,277,284,289]
      const data=samples.map(offset=>{
        const t=stops.cygnus+offset
        const view=cygnusViews(t,ar,axes,height)
        const {star,black}=view
        const target=offset<0?star:offset>112&&offset<151?black:null
        const outline=offset>=151&&offset<=245?shadowOutline(view,width,height):
          offset>=0&&offset<=24?[[(.5+black.x)*width,(.5-black.y)*height]]:[]
        return [t,offset,target?.x,target?.y,outline]
      })
      const clashes=await page.evaluate(async data=>{
        await document.fonts.ready
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const report=[]
        const panel=document.getElementById('observation'),titles=document.querySelector('.titles')
        const {cinema,craft}=stage,draw=cinema.draw
        // The matrix updates, DOM layout and both chart canvases are
        // live. The plasma itself has a separate framebuffer test.
        cinema.draw=()=>{}
        try{
          for(const [t,offset,tx,ty,outline] of data){
            await astra.frame(t)
            const ship=craft.root.position.clone().project(cinema.camera)
            const x=(1+ship.x)*innerWidth*.5,y=(1-ship.y)*innerHeight*.5
            const bad=key=>report.push(key+'@'+offset)
            if(tx!=null){
              const dial=document.getElementById('star-chart').getBoundingClientRect()
              const nav=document.getElementById('navigation').getBoundingClientRect()
              const scale=dial.width/450,k=nav.width/655
              for(const [u,v,id] of [[x,y,'probe'],[(.5+tx)*innerWidth,(.5-ty)*innerHeight,'star']]){
                const dx=(u-dial.left)/scale-225,dy=(v-dial.top)/scale-168
                if(!astra.state.navDrawn||Math.hypot(dx,dy)<111||Math.abs(dx)<82&&Math.abs(dy-129)<11||
                  u>nav.left+110*k&&u<nav.left+432*k&&v>nav.top+123*k&&v<nav.top+280*k)bad(id+'/chart')
              }
            }else{
              const info=panel.getBoundingClientRect(),caption=titles.getBoundingClientRect()
              if(panel.hidden||panel.querySelectorAll('dd').length!==7)bad('panel')
              if(info.left<caption.right&&info.top<caption.bottom)bad('overlap')
              if(panel.scrollWidth>panel.clientWidth+1||info.right>innerWidth+.5||info.top<0)bad('overflow')
              if(x>=info.left&&y>=info.top||x<=caption.right&&y>=caption.top)bad('probe/labels')
              if(outline.some(([u,v])=>u>=info.left&&v>=info.top||u<=caption.right&&v>=caption.top))bad('shadow/labels')
              for(const row of panel.querySelectorAll('.reading-numbers')){
                const cells=row.querySelectorAll('dd')
                if(cells[0].getBoundingClientRect().right>cells[1].getBoundingClientRect().left)bad('data')
              }
            }
          }
        }finally{cinema.draw=draw}
        return report
      },data)
      if(clashes.length)issues.push([width,height,clashes.join(' ')])
    }
  }finally{await page.setViewportSize(initial)}
  assert.deepEqual(issues,[],'Cygnus labels and framing '+JSON.stringify(issues))
}
