// All positional inputs are in AU in the orbital frame. Time is an
// unwrapped count of revolutions, including during slow-motion shots.
uniform mat3 sensor;
uniform vec3 eye,axis,primary,secondary;
uniform vec2 field;
uniform float focal,age,turns,pitch,angle,apex,bend,spread,radiusA,radiusB;
uniform float midIR,dustExposure,launchOrbit,closePass,nearWind,plume,reach,tag,traceRadius,traceRim,stageLight;
uniform highp sampler3D cells;
const float tau=6.28318530718;
const vec3 amber=vec3(1.,.394,.087);
const vec3 carbon=vec3(1.,.172,.033);
const vec3 hydrogen=vec3(.095,.53,1.);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float gauss(float x){return exp(-x*x);}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
vec4 eddy(vec3 p){return textureLod(cells,p/64.,0.)-.5;}
vec3 lineOfSight(vec2 uv){return normalize(sensor*vec3((2.*uv-1.)*field,-1.));}
vec3 toCamera(vec3 p){return (p-eye)*sensor;}
// A tesselated hollow bow. Sweep the launch azimuth back by the age
// of each streamline. Keep the rounding at the nose, where a pointed
// cone would cut through the OB wind. See sheetAt() in wr104Flow.ts.
float widthAt(float s){return sqrt(max(0.,sq(s*sin(spread))+2.*bend*s));}
vec3 outflow(float s,vec2 rim,float wave){
  float theta=angle+tau*s/pitch;
  vec3 dir=vec3(cos(theta),sin(theta),0.);
  vec3 across=vec3(-dir.y*rim.x,dir.x*rim.x,rim.y);
  return dir*(apex+s*cos(spread))+across*widthAt(s)*(1.+wave);
}
// A single moving overdensity, with a compact core and a long tail.
// The bright portion is attached to the same matter on every turn.
float clump(float s,vec2 rim){
  vec2 d=rim-vec2(cos(traceRim),sin(traceRim));
  float r=(s-traceRadius)/(.047+.017*s);
  return tag*exp(-36.*dot(d,d)-.58*r*r);
}
float dustAt(float s,float n){return smoothstep(24.,31.,s+3.9*n);}
float grazing(float c){return inversesqrt(.032+sq(c));}
// Thermal colour in a stretched infrared composite. The inner arc
// is incandescent. The old, cooler coils fade toward the red channel.
vec3 thermal(float s,float k){
  float a=max(0.,s/pitch);
  float inner=exp(-.64*a),outer=smoothstep(2.,21.,a);
  vec3 c=mix(vec3(1.,.31,.079),vec3(1.18,.78,.386),inner);
  c=mix(c,vec3(.56,.071,.053),outer);
  c=mix(c,vec3(.81,.153,.069),midIR*outer);
  return c+vec3(.018,.046,.072)*(1.-inner)+k*vec3(.041,.083,.052);
}
float cooling(float s){
  float a=s/pitch;
  // As the instrument pulls back, blend in longer wavelengths.
  // The faint outer halo emerges without brightening the binary.
  float sensitivity=1.+midIR*3.81*smoothstep(5.,23.,a);
  return dustExposure*sensitivity*(1.-smoothstep(23.8,30.,a))*pow(1.+.39*a,-1.68)*mix(1.,.35,smoothstep(3.,14.,a));
}
float rangeFade(float s){return 1.-smoothstep(.69*reach,reach,s);}
