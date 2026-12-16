precision highp sampler3D;
uniform sampler3D turbulence;
uniform sampler3D cells;
uniform vec3 eye;
uniform mat3 sensor;
uniform float scale;
uniform float zoom;
uniform float age;
uniform float detail;
uniform float resolved;
uniform float pulse;
uniform vec4 event; // height, heat, cooling, condensation

vec4 eddy(vec3 p){return textureLod(turbulence,p,0.)-.5;}
vec4 bulk(vec3 p){return textureLod(cells,p,0.);}
float centreOf(vec2 w){
  return .42*smoothstep(.015,.54,w.x)+.58*w.y;
}
// Evolve the large cells slowly. Their rims break up as faster material
// shears past. Sample in 3-D to avoid a seam at the edge of the disc.
vec3 flowDomain(vec3 n){
  float t=age*.00234;
  vec3 p=n*.46+vec3(t,-.68*t,.23*t);
  vec3 curl=eddy(p).rgb;
  vec3 inner=eddy(n.yzx*1.14+curl*.115+vec3(.18,.4,-t*1.96)).gbr;
  return n+.254*curl+.086*inner;
}
float rise(vec3 n,vec3 p){
  float t=age*.0017;
  vec4 waves=eddy(p*.245+vec3(.13,.91,-t));
  vec2 a=bulk(.316*p+vec3(.52,.126,t)).rg;
  vec2 b=bulk(.954*p.yzx+vec3(.7,-t*1.6,.29)).rg;
  float uplift=.067*(centreOf(a)-.403)+.025*(centreOf(b)-.486)+dot(waves.rgb,vec3(.073,.049,-.036));
  float vent=exp(-max(0.,1.-n.z)*26.);
  return .012*pulse+.077*tanh(uplift*12.6)+.019*eddy(p*2.37+vec3(t,-1.4*t,.2)).a+vent*(.044*event.y-.023*event.z);
}
#ifdef SURFACE_VERTEX
vec4 projectLocal(vec3 p){
  vec4 clip=projectionMatrix*vec4(((p-eye)*sensor)*scale,1.);
  clip.xy*=zoom;
  return clip;
}
#endif
