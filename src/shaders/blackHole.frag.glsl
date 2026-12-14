uniform mat3 sensor;
uniform vec3 observerUnit;
uniform float lensPower;
uniform float haloPower;
uniform float coronaPower;
varying vec3 optic;
void main(){
  vec3 d=normalize(sensor*optic);
  vec3 eye=observerUnit;
  float c=dot(-eye,d);
  vec3 transverse=d+c*eye;
  float s=length(transverse);
  float beam=observerR*pixel;
  if(lensPower<=0. && (s*observerR>1.24*outerR || c<=0.))discard;
  vec3 tangent=transverse/max(s,1.e-8);
  Orbit ray=nullRay(c,s);
  vec3 h=cross(eye,tangent);
  float inclination=dot(h,pole);
  float phase=mod(atan(-dot(eye,pole),dot(tangent,pole)),PI);
  vec3 sum=vec3(0.);
  float transmission=1.;
  float cutoff=ray.end;
  float gap=abs(ray.b-bc);
  float footprint=beam/max(ray.b,.5);
  float deflection=beam/max(.0001,gap)*min(1.,bc/ray.b);
  // The first plane crossing need not be luminous. In particular, rays
  // through the inner gap can still see the far side after a half orbit.
  for(int i=0;i<4;i++){
    float phi=phase+float(i)*PI;
    if(phi>=ray.end||transmission<.003)break;
    float r=ray.b/max(1.e-9,geodesicQ(ray,phi));
    if(r<4.29||r>outerR*1.12)continue;
    vec3 p=eye*cos(phi)+tangent*sin(phi);
    float incidence=abs(dot(tangent*cos(phi)-eye*sin(phi),pole))*ray.b/r;
    float blur=footprint+(i==0?.0:.96)*deflection;
    vec4 disk=accretion(p,r,ray.b*inclination,incidence,min(.64,blur));
    if(disk.a>.68)cutoff=min(cutoff,phi);
    sum+=transmission*disk.rgb;
    transmission*=1.-disk.a;
  }
  float screen=1.-transmission*(1.-lensPower);
  screen*=min(1.,diskPower);
  vec3 radiance=sum*diskPower;
  if(lensPower>0.&&ray.escapes&&transmission>.002){
    vec3 source=eye*cos(ray.end)+tangent*sin(ray.end);
    float width=clamp(footprint*.27+pixel+.42*deflection,pixel,.1);
    radiance+=lensPower*transmission*skyThrough(source,width);
  }
  if(ray.b<55.&&coronaPower>0.){
    vec3 hot=corona(ray,eye,tangent,cutoff);
    float column=smoothstep(2.96,6.21,ray.b)*(1.-smoothstep(16.,51.,ray.b));
    radiance+=hot*coronaPower*column*.286;
  }
  // The unresolved higher-order images occupy an exponentially thin
  // layer at b_crit. Preserve integrated energy as it crosses a pixel.
  float width=max(.019,beam*.72);
  float line=exp(-gap*gap/(width*width))*.019/width;
  float dwell=exp(-gap*14.);
  float arc=pow(clamp(1./(1.+.297*inclination),.63,1.51),2.);
  radiance+=(vec3(2.6,1.72,.886)*line+vec3(.352,.131,.038)*dwell)*arc*haloPower;
  gl_FragColor=vec4(radiance,screen);
}
