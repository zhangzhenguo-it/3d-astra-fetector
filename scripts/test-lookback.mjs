import assert from 'node:assert/strict'
import {Line3} from 'three'
import {V,halfH,TAU} from '../src/math.ts'
import {planets} from '../src/charts.ts'
import {states} from '../src/epoch.ts'
import {readings} from '../src/observations.ts'
import {locationOf,sourceTime,lookbackStart} from '../src/voyage.ts'
import {members,solarRadius,systemPose,systemScale,eclipse,ringExtent} from '../src/lookback.ts'

export function testSystemGeometry(){
  const sun={id:'sun',position:V(),radius:solarRadius}
  const major=members.filter(m=>m.path)
  assert.deepEqual(major.map(m=>m.id),planets)
  assert.deepEqual([sun,...members].map(m=>m.id).sort(),Object.keys(states).sort())
  for(const m of members){
    const parent=members.find(b=>b.id===m.host)??sun
    const p=locationOf(m.id).sub(locationOf(parent.id))
    const transformed=V(p.x,p.z,-p.y).setLength(m.range).add(parent.position)
    assert.ok(transformed.distanceTo(m.position)<1e-8,m.id+' direction')
    assert.ok(m.range>m.radius+parent.radius*(ringExtent[parent.id]??1),
      m.id+' intersects '+parent.id+' or its rings')
    for(const other of members){
      if(other===m)continue
      assert.ok(m.position.distanceTo(other.position)>m.radius+other.radius,m.id+' intersects '+other.id)
    }
    const period=readings[m.id].rotationHours/.2
    assert.ok(Math.abs(m.angle(487+period)-m.angle(487)-TAU)<1e-9,m.id+' spin')
    if(!m.path)continue
    // Check the polyline between samples, including its closing segment.
    let nearest=Infinity
    const point=V()
    for(const [i,b] of m.path.entries()){
      new Line3(m.path.at(i-1),b).closestPointToPoint(m.position,true,point)
      nearest=Math.min(nearest,point.distanceTo(m.position))
    }
    assert.ok(nearest<m.radius*.001,m.id+' has drifted away from its orbit')
  }
  const neptune=major.find(m=>m.id==='neptune')
  const triton=members.find(m=>m.id==='triton')
  const shadow=eclipse(neptune)
  assert.ok(shadow.offset.clone().multiplyScalar(neptune.radius).add(neptune.position).distanceTo(triton.position)<1e-7)
  const sizes=[[3840,2160],[2560,1080],[1366,768],[1024,768],[820,1180],[800,600],
    [844,390],[640,320],[720,720],[390,844],[375,667],[320,568]]
  const targets=[sun,...major]
  for(const [w,h] of sizes){
    const aspect=w/h,focal=h/(2*halfH)
    let prev
    // Include both the close framing and the retreat to all eight ellipses.
    for(let frame=0;frame<=720;frame++){
      const seconds=lookbackStart+6.5+frame/60
      const {origin,rotation,span,visibility}=systemPose(sourceTime(seconds),aspect,h)
      const view=p=>p.clone().applyEuler(rotation).multiplyScalar(systemScale).add(origin)
      assert.equal(visibility,1)
      const discs=targets.map(({position,id,radius})=>{
        const p=view(position)
        const bound=radius*systemScale*(ringExtent[id]??1)
        // Angular tangent of an off-centre sphere, for each frustum plane.
        const project=(q,r)=>focal*(q*(-p.z)+r*Math.sqrt(q*q+p.z*p.z-r*r))/(p.z*p.z-r*r)
        const x=project(p.x,0),y=project(p.y,0)
        const right=project(Math.abs(p.x),bound),top=project(Math.abs(p.y),bound)
        const r=Math.max(right-Math.abs(x),top-Math.abs(y))
        assert.ok(right<w*.47&&top<h*.47,id+' is clipped at '+w+'×'+h+' '+seconds)
        return {x,y,r,id}
      })
      for(const [i,p] of discs.entries()){
        if(prev){
          const last=prev.discs[i]
          assert.ok(Math.hypot(p.x-last.x,p.y-last.y)<.009*h&&Math.abs(span/prev.span-1)<.013,
            p.id+' jumps at '+seconds)
        }
        for(const q of discs.slice(0,i)){
          assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r,p.id+' covers '+q.id+' at '+seconds)
        }
      }
      if(seconds>=780&&frame%15===0){
        for(const m of major)for(const p of m.path){
          const q=view(p)
          assert.ok(q.z<0&&Math.max(Math.abs(q.x)/aspect,Math.abs(q.y))<-.94*q.z*halfH,
            'Clipped '+m.id+' orbit on '+w+'×'+h+' at '+seconds)
        }
      }
      prev={discs,span}
    }
  }
  console.log('Solar system. Checked 20 positions, 8 orbits, silhouettes and camera continuity across',sizes.length,'viewports.')
}

// Compare only the projected region around each body. Freeze the camera,
// post-process and film grain so a change must come from the scene itself.
export async function testLookback(page){
  const sec=lookbackStart+11
  const stats=await page.evaluate(async ({sec,t,planets})=>{
    await astra.frame(sec)
    const f=stage.journey.frontier,system=f.system,c=stage.cinema
    const gl=c.renderer.getContext(),{x:w,y:h}=c.resolution
    const node=name=>system.getObjectByName(name)
    const globe=id=>node(id+' surface')
    if(!system.visible||!node('prominences')||stage.journey.voyager?.root.visible)
      throw Error('Missing or overlapping scene at '+sec)
    const sample=(id,scale=1)=>{
      const body=id==='sun'?node('photosphere'):globe(id)
      const pos=body.position.clone().setFromMatrixPosition(body.matrixWorld).applyMatrix4(c.camera.matrixWorldInverse)
      const radius=body.matrixWorld.getMaxScaleOnAxis()*h*c.camera.projectionMatrix.elements[5]/(-2*pos.z)
      pos.applyMatrix4(c.camera.projectionMatrix)
      const x=Math.round((pos.x+1)*w*.5),y=Math.round((pos.y+1)*h*.5)
      const r=Math.ceil(radius*scale)
      if(r<=0||x-r<0||y-r<0||x+r>w||y+r>h)throw Error(id+' is out of view')
      const bytes=new Uint8Array(16*r*r)
      gl.readPixels(x-r,y-r,r*2,r*2,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL readback on '+id)
      return bytes
    }
    const delta=(a,b)=>{
      let max=0,sum=0,changed=0
      if(a.length!==b.length)throw Error('Framing changed')
      for(let i=0;i<a.length;i+=4){
        const diff=Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))
        max=Math.max(diff,max)
        sum+=diff
        if(diff>=8)changed++
      }
      return {max,mean:sum*4/a.length,changed}
    }
    const atlases=planets.map(id=>globe(id).material.uniforms.atlas.value.name)
    const captures=()=>[sample('jupiter'),sample('earth'),sample('sun'),sample('neptune'),sample('saturn',2.32)]
    // Check the first draw independently. Firefox can round a few pixels
    // differently on first use, even when redrawing without advancing time.
    const first=captures()
    c.draw(sec)
    const base=captures(),startup=base.map((bytes,i)=>delta(first[i],bytes))
    const cast=globe('neptune').material.uniforms.blockerRadius
    const original=cast.value,ring=node('saturn rings')
    cast.value=0
    ring.visible=false
    c.draw(sec)
    const shadow=delta(base[3],sample('neptune')),rings=delta(base[4],sample('saturn',2.32))
    // The physical ring and its shadow are independent. With the mesh
    // already hidden, removing the opacity profile must still light the globe.
    const shaded=sample('saturn'),profile=globe('saturn').material.uniforms.rings
    const ice=profile.value
    profile.value=null
    c.draw(sec)
    const ringShadow=delta(shaded,sample('saturn'))
    profile.value=ice
    cast.value=original
    ring.visible=true
    f.bodies.update(t+2,system,h)
    f.sun.update(t+2,h*node('sun').scale.x*system.scale.x*c.camera.projectionMatrix.elements[5]/(-2*system.position.z))
    c.draw(sec)
    const motion=['jupiter','earth','sun'].map((id,i)=>delta(base[i],sample(id)))
    // Leave the whole group, including its light field, then seek back.
    await astra.frame(sec+24)
    if(system.visible)throw Error('Solar system still on screen in interstellar space')
    await astra.frame(sec)
    const repeat=captures().map((bytes,i)=>delta(base[i],bytes).max)
    return {atlases,startup,shadow,rings,ringShadow,motion,repeat}
  },{sec,t:sourceTime(sec),planets})
  const {atlases,startup,shadow,rings,ringShadow,motion,repeat}=stats
  assert.equal(new Set(atlases).size,8,'Each planet needs its own survey')
  assert.ok(startup.every(v=>v.changed===0&&v.mean<.02),'Unstable first draw '+JSON.stringify(startup))
  assert.ok(shadow.changed>=2&&shadow.max>24,'Triton shadow '+JSON.stringify(shadow))
  assert.ok(rings.changed>=32&&rings.max>24,'Saturn rings '+JSON.stringify(rings))
  assert.ok(ringShadow.changed>=3&&ringShadow.max>12,'Missing ring shadow '+JSON.stringify(ringShadow))
  assert.ok(motion.every(v=>v.mean>1&&v.changed>=6),'No surface motion '+JSON.stringify(motion))
  assert.ok(Math.max(...repeat)<=2,'Changing lookback after replay '+repeat)
  console.log('Locked solar system. Maximum change from Triton shadow',shadow.max,'rings',rings.max,'ring shadow',ringShadow.max,
    'surface motion',motion.map(m=>m.mean.toFixed(1)).join('/'),'replay error',Math.max(...repeat))
}
