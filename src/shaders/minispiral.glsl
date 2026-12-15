// Three eccentric, non-coplanar streams in the central few light-years.
// x across the orbital plane, y above it; s is the eccentric anomaly.
uniform mat3 basis[3];
uniform vec4 shape[3];
uniform vec2 angles[3];
uniform float ion;
const float tau=6.28318530718;
float envelopeAt(float t,float k){
  float fade=mix(.135,.231,step(1.5,k));
  return smoothstep(.0,fade,t)*(1.-smoothstep(1.-.73*fade,1.,t));
}
float current(float s,float a,float e){
  // Mean anomaly is linear in time. Equal phase increments move gas
  // faster at pericentre. Compress a long interval into the transit.
  return (s-e*sin(s))*a-(age-492.)*.0047*inversesqrt(a/3.);
}
vec2 sweep(float x,float k){
  vec4 b=cloud(vec3(x*.47,k*17.3,3.27));
  vec4 c=cloud(vec3(x*1.66,k*11.4,12.7)+b.zxy);
  return b.xy*1.71+c.zw*.94;
}
float breadth(float t,float k){
  return 1.01+.47*sq(sin(t*6.+k*2.))+.41*sq(sin(t*12.7-1.2*k))-.28*t;
}
vec3 dye(float k,float hot,float bar){
  vec3 south=mix(vec3(.817,.10,.062),vec3(1.23,.564,.33),hot);
  vec3 north=mix(vec3(.079,.208,.554),vec3(.496,1.21,1.32),hot);
  vec3 arc=mix(vec3(.69,.112,.041),vec3(1.21,.568,.187),hot);
  vec3 light=k<.5?north:k<1.5?south:arc;
  return mix(light,vec3(1.36,.365,.142)+hot*vec3(.17,.51,.42),.91*bar);
}
float ionEnergy(float x,float u,float k){
  vec3 pos=vec3(x*1.78,8.41*k,1.05);
  vec4 a=cloud(pos);
  vec4 b=cloud(pos*2.91+a.xyz);
  float surge=.95*a.w+.47*b.y+.19*a.y;
  return .26+.86*smoothstep(-.26,.37,surge)+.34*bell(11.*(u-.87));
}
float barAt(float k,float u){
  return k<1.5?smoothstep(.685,.932,u):0.;
}
