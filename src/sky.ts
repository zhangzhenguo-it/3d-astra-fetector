import * as T from 'three'
import { loadMap } from './files'
import { halfH, rng, TAU, V } from './math'

const skyFrag=/* glsl */`
uniform float aspect;
uniform float field,rise;
uniform mat3 attitude;
uniform sampler2D galaxy;
uniform sampler2D dawn;
uniform float air;
uniform float plate;
uniform vec4 plateMove;
uniform float skyLight;
uniform float clock;
uniform vec3 sunPos;
uniform float solar;
uniform float colorDrift;
varying vec2 q;
void main(){
  vec2 p=q-.5;
  vec3 dir=normalize(attitude*vec3((p-vec2(0.,rise))*vec2(aspect,1.)*field*2.,-1.));
  vec2 uv=vec2(atan(dir.z,dir.x)*.159155+.5,asin(clamp(dir.y,-1.,1.))*.31831+.5);
  vec3 stars=texture2D(galaxy,uv).rgb;
  float dust=dot(stars,vec3(.3,.58,.12));
  vec3 neb=pow(stars,vec3(2.25))*vec3(.23,.385,.67);
  vec3 mist=mix(vec3(.004,.011,.024),vec3(.031,.019,.034),colorDrift);
  vec3 col=vec3(.00044,.00105,.00215)+
     (neb+mist*smoothstep(.042,.26,dust)*.46)*skyLight;
  float delta=length(vec3(p*vec2(aspect,1.),0.)-vec3(sunPos.xy*vec2(aspect,1.),0.));
  if(solar>.0001){
    float r=sunPos.z;
    float disc=1.-smoothstep(r-.0006,r+.0009,delta);
    col+=vec3(1.0,.80,.53)*solar*(disc*7.5+.0029/max(.0003,delta)*exp(-delta*4.2));
  }
  if(air>.00001){
    float h=clamp(q.y+(1.-air)*.38,0.,1.);
    vec3 atm=mix(vec3(.22,.45,.76),vec3(.018,.071,.20),sqrt(h));
    col=mix(col,atm*air*vec3(.76,.88,1.1),air);
    if(plate>.0){
      vec2 uv=p*plateMove.zw+plateMove.xy;
      vec3 cloud=texture2D(dawn,clamp(uv,.002,.998)).rgb;
      cloud=pow(cloud,vec3(2.42))*vec3(.735,.786,.83);
      cloud=mix(vec3(dot(cloud,vec3(.299,.587,.114))),cloud,.854);
      cloud+=smoothstep(.78,1.,cloud)*.65;
      float sky=1.-smoothstep(.89,1.03,uv.y);
      col=mix(col,cloud,sky*plate);
    }
  }
  gl_FragColor=vec4(col,1.);
}`

export class Sky {
  readonly u={
    aspect:{value:1},field:{value:halfH},rise:{value:0},
    attitude:{value:new T.Matrix3()},
    dawn:{value:null as T.Texture|null},galaxy:{value:null as T.Texture|null},
    air:{value:0},plate:{value:0},plateMove:{value:new T.Vector4(.5,.5,1,1)},
    skyLight:{value:1},clock:{value:0},solar:{value:0},sunPos:{value:V(0,0,.015)},colorDrift:{value:0},
    px:{value:1},baseline:{value:V()},
  }
  readonly ready:Promise<void>
  constructor(scene:T.Scene){
    const material=new T.ShaderMaterial({uniforms:this.u,depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 q; void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:skyFrag})
    const bg=new T.Mesh(new T.PlaneGeometry(2,2),material)
    bg.frustumCulled=false; bg.renderOrder=-20000
    scene.add(bg)
    const random=rng(34917)
    // Keep the original star directions and colors. Give each point an
    // illustrative depth, in light-years, independent of its twinkle.
    const depth=rng(813592)
    const points=[],c=[],s=[],inverseRange=[]
    const dir=V(),clr=new T.Color()
    for(let i=0;i<61500;i++){
      const h=2*random()-1, a=TAU*random(),r=Math.sqrt(1-h*h)
      dir.set(r*Math.cos(a),h,r*Math.sin(a))
      points.push(dir.x,dir.y,dir.z)
      inverseRange.push(1/(34+6200*depth()**1.65))
      const p=Math.pow(random(),9)
      s.push(.16+p*1.48+random()*.32,random(),1/(.45+random()))
      clr.setRGB(...(random()<.17?[1,.82,.56]:[.58+random()*.41,.75+random()*.23,1]) as [number,number,number])
      const intensity=(.24+p*1.64)*(random()*.5+.5)
      c.push(clr.r*intensity,clr.g*intensity,clr.b*intensity)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('size',new T.Float32BufferAttribute(s,3))
    g.setAttribute('shade',new T.Float32BufferAttribute(c,3))
    g.setAttribute('inverseRange',new T.Float32BufferAttribute(inverseRange,1))
    const starField=new T.Points(g,new T.ShaderMaterial({
      uniforms:this.u,
      vertexShader:/* glsl */`
      attribute vec3 size;
      attribute vec3 shade;
      attribute float inverseRange;
      uniform vec3 baseline;
      uniform mat3 attitude;
      uniform float px;
      uniform float field,rise;
      uniform float air;
      uniform float clock;
      uniform float skyLight;
      varying vec3 color;
      void main(){
        // Outside the Milky Way the local catalogue has zero flux, but
        // its 61,500 points project onto an ever smaller patch of sky.
        // Clip them before rasterization to avoid blending into that patch.
        if(skyLight==0.){
          gl_Position=vec4(0.,0.,2.,1.);
          gl_PointSize=1.;
          color=vec3(0.);
          return;
        }
        vec3 offset=baseline*inverseRange;
        vec3 view=(position-offset)*attitude;
        gl_Position=projectionMatrix*vec4(normalize(view)*140000.,1.);
        gl_Position.xy/=field*projectionMatrix[1][1];
        gl_Position.y+=2.*rise*gl_Position.w;
        float radius=(1.36+size.x*2.82)*px;
        gl_PointSize=max(1.3,radius);
        float t=clock*size.z+size.y*45.;
        float flux=1./(1.+dot(offset,offset)-2.*dot(position,offset));
        color=shade*flux*(.90+.1*sin(t))*(1.-smoothstep(.0,.54,air))*min(1.,skyLight)*min(1.,radius*radius*.1);
      }`,
      fragmentShader:/* glsl */`
      varying vec3 color;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float d=length(uv);
        float intensity=exp(-d*d*66.)+.068*exp(-d*d*12.);
        gl_FragColor=vec4(color*intensity,1.);
      }`,
      blending:T.AdditiveBlending,depthTest:true,transparent:true,depthWrite:false
    }))
    starField.frustumCulled=false
    starField.renderOrder=-2000
    scene.add(starField)
    this.ready=Promise.all([loadMap('galaxy').then(t=>this.u.galaxy.value=t),loadMap('dawn').then(t=>this.u.dawn.value=t)]).then(()=>{})
  }
  aim(aspect:number,height:number,t:number,yaw:number,pitch:number,roll:number,rise=0){
    this.u.rise.value=rise
    this.u.field.value=halfH
    this.u.aspect.value=aspect
    this.u.clock.value=t
    this.u.px.value=Math.max(.62,Math.min(1.72,height/992))
    this.u.attitude.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')))
  }
}
