// All structures use the same co-moving coordinates in light-years.
// The clock slows down as the local observation switches to kilometres.
uniform highp sampler3D turbulence;
uniform float years;
uniform float age;
uniform float lens;
uniform float level;
uniform float density;
uniform float focal;
uniform float scaleLy;
uniform float oxygen;
uniform float shock;
uniform float sheetLight;
uniform vec3 opening;
uniform vec3 echoCentre;
const float pi=3.14159265359;
vec4 flow3(vec3 p){return texture(turbulence,p*(1./72.));}
vec4 flow0(vec3 p){return textureLod(turbulence,p*(1./72.),0.);}
vec3 shear(vec3 p){
  return flow0(p).zww+flow0(p.zxy*2.13).wwz*.47-.735;
}
float bell(float d){return exp(-d*d);}
float band(float x,float a,float b){return smoothstep(a,b,x)*(1.-smoothstep(1.-b,1.-a,x));}
// Most scalings are chosen to keep the depth buffer near useful values.
// The projected depth here is only for the camera-local spacecraft.
#ifdef GAS_VERTEX
vec4 projectGas(vec3 p){
  vec4 q=projectionMatrix*vec4(p,1.);
  q.xy*=lens;
  q.z=max(q.z,q.w*.99956);
  return q;
}
#endif
