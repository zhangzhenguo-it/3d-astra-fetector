// The terrain, winds and magnetic field share the rotating planet frame.
// At close range one texture sample spans less than a projected pixel.
uniform mat3 axes;
uniform vec3 light;
uniform vec3 localLight;
uniform sampler2D grain;
uniform float clock;
uniform float detail;
float field(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 uv=(i.xy+vec2(17.,83.)*i.z+f.xy+.5)/256.;
  return mix(texture2D(grain,uv,-12.).r,texture2D(grain,uv+vec2(17.,83.)/256.,-12.).r,f.z);
}
float strata(vec3 p){
  return .54*field(p)+.263*field(p*2.04+5.3)+.131*field(p*4.13-8.16)+.066*field(p*8.35+7.7);
}
#ifdef MESA
// Differential winds advect the broad clouds and the wind streaks over
// the canyons at different rates. Sample the same field along the sun ray.
float storm(vec3 p){
  float t=clock*.039;
  float a=.77*t+.44*sin(8.*p.y-t*.41)+.2*sin(12.*p.y+.31*t);
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  float wave=strata(3.31*p+vec3(.2*t,.26,-.07*t));
  float vortex=strata(8.7*p+2.15*wave-t*.44);
  vec3 stripe=vec3(27.,93.,27.)*p+vortex*3.78+wave*4.57;
  float wind=strata(stripe+vec3(t*1.79,t*.1,t*.46));
  float bank=smoothstep(.436,.77,.44*wave+.42*vortex+.23*wind);
  return bank*(.43+.57*wind);
}
#endif
