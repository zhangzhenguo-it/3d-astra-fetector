import * as T from 'three'
import { V, rng, smooth, pulse } from './math'
import type { World } from './worlds'
import ejectaVertex from './shaders/ejecta.vert.glsl?raw'

export class Eruption {
  readonly group=new T.Group()
  readonly u={
    age:{value:0},ice:{value:1},opacity:{value:0},pixel:{value:1000},
    tangent:{value:V()},axis:{value:V()},depth:{value:V()}
  }
  constructor(scene:T.Scene){
    const seed=[],speed=[],r=rng(28731)
    for(let i=0;i<23348;i++){seed.push(r(),r(),r());speed.push(r(),r(),r(),r())}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(seed,3))
    g.setAttribute('seed',new T.Float32BufferAttribute(speed,4))
    const material=new T.ShaderMaterial({
      uniforms:this.u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:ejectaVertex,
      fragmentShader:/* glsl */`
      varying vec3 lum;
      void main(){
        vec2 p=gl_PointCoord-.5;
        gl_FragColor=vec4(lum*exp(-dot(p,p)*13.),1.);
      }`
    })
    const points=new T.Points(g,material)
    points.frustumCulled=false
    points.renderOrder=-4
    this.group.add(points)
    this.group.visible=false
    scene.add(this.group)
  }
  update(t:number,body:World|undefined,h:number){
    const io=t<300
    const amount=io?pulse(253,257.8,262.4,265.7,t):pulse(335.7,341,348.8,352.9,t)
    if(!body||!body.group.visible||amount<.001){this.group.visible=false;return}
    this.group.visible=true
    const center=body.group.position,r=body.group.scale.x
    const v=center.clone().normalize().negate()
    const a=io?-1.09+smooth(254,263,t)*.302:-3.153-smooth(342,349,t)*.385
    const p=V(Math.sin(a),Math.cos(a),0).projectOnPlane(v).normalize()
    const q=Math.min(.95,r/center.length()+.026)
    const axis=p.multiplyScalar(Math.sqrt(1-q*q)).addScaledVector(v,q).normalize()
    this.group.position.copy(center).addScaledVector(axis,r)
    this.group.scale.setScalar(r*(io?.671:1))
    this.u.age.value=t
    // Unresolved ice grains must not pile up into a bright point while
    // the whole disc is still only a few pixels wide.
    this.u.opacity.value=amount*(io?.89:1.42*smooth(.018,.11,r/center.length()))
    this.u.pixel.value=h*r/center.length()*1.26
    this.u.ice.value=io?0:1
    this.u.axis.value.copy(axis)
    this.u.tangent.value.crossVectors(axis,v).normalize()
    this.u.depth.value.crossVectors(this.u.tangent.value,axis).normalize()
  }
}
