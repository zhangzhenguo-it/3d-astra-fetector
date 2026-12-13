import * as T from 'three'
import { loadMap } from './files'
import { type Finish } from './finishes'
import { Kit,metal } from './workshop'
import { pulse,V } from './math'
import fragmentShader from './shaders/record.frag.glsl?raw'

// Dimensions in metres. +Z points out of the blanket on the record bay.
export const recordCentre=V(0,-.009,.932)
const vertexShader=/* glsl */`
uniform float radius;
varying vec2 point;
varying vec3 eye;
void main(){
  point=position.xy/radius;
  vec4 world=modelMatrix*vec4(position,1.);
  eye=(cameraPosition-world.xyz)*mat3(modelMatrix);
  gl_Position=projectionMatrix*viewMatrix*world;
}`

export class GoldenRecord {
  readonly group=new T.Group()
  readonly reveal={value:0}
  readonly loaded:Promise<T.Texture[]>
  readonly lid:T.Mesh<T.RingGeometry,T.ShaderMaterial>
  readonly disc:T.Mesh<T.RingGeometry,T.ShaderMaterial>
  constructor(parent:T.Object3D,m:Finish){
    const root=this.group
    root.name='Golden Record'
    root.position.copy(recordCentre)
    parent.add(root)
    const k=new Kit()
    const honey=metal(0xe6a335,.84,.21)
    // Black gasket, recessed mounting well, rolled lip, and spindle.
    k.disc(m.black,[0,0,-.020],.165,.023,.168,144)
    k.disc(m.dark,[0,0,-.0096],.162,.004,.164,144)
    k.disc(m.copper,[0,0,-.0068],.1524,.0028,.1524,192)
    k.ring(honey,[0,0,-.0055],.15235,.00068,false,192)
    k.disc(m.black,[0,0,-.0038],.1566,.007,.1578,192,true)
    k.ring(m.dark,[0,0,-.0011],.1587,.0025,false,192)
    k.ring(honey,[0,0,-.0004],.1561,.00108,false,192)
    k.ring(m.gold,[0,0,-.00048],.1545,.00048,false,192)
    k.disc(m.black,[0,0,-.0038],.0049,.0064,.0049,40)
    k.disc(m.dark,[0,0,-.00045],.0041,.0008,.0043,40)
    k.disc(m.black,[0,0,.00002],.00328,.00029,.00333,40)
    k.ring(honey,[0,0,.00008],.00432,.00048)
    k.build(root)
    const layer=(cover:boolean,r:number,z:number)=>{
      const mat=new T.ShaderMaterial({
        defines:cover?{ENGRAVED_LID:1}:{},
        uniforms:{photograph:{value:null},radius:{value:r},reveal:this.reveal},
        transparent:cover,depthWrite:!cover,vertexShader,fragmentShader
      })
      const mesh=new T.Mesh(new T.RingGeometry(.0039,r,192),mat)
      mesh.position.z=z
      mesh.name=cover?'Etched aluminium cover':'The Sounds of Earth · Side 1'
      root.add(mesh)
      return mesh
    }
    this.disc=layer(false,.1524,-.0053)
    this.lid=layer(true,.1555,0)
    this.loaded=Promise.all([loadMap('voyager-cover'),loadMap('voyager-disc')]).then(maps=>{
      for(const [i,mesh] of [this.lid,this.disc].entries()){
        maps[i].wrapS=T.ClampToEdgeWrapping
        maps[i].anisotropy=8
        mesh.material.uniforms.photograph.value=maps[i]
      }
      return maps
    })
    this.update(0)
  }
  update(age:number){
    this.reveal.value=pulse(23.35,25.32,32.24,34.56,age)
    this.disc.visible=this.reveal.value>0
    this.lid.visible=this.reveal.value<1
  }
}
