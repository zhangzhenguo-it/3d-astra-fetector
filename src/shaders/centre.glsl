uniform mat3 sensor;
uniform vec3 eye;
uniform vec2 field,resolution;
uniform highp sampler3D cells;
uniform float age,focal,level,localLight,rise,cluster;
const mat3 rotateField=mat3(.80,.00,.60,-.36,.80,.48,-.48,-.60,.64);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
vec4 cloud(vec3 p){return textureLod(cells,p/64.,0.)-.5;}
vec4 eddy(vec3 p,float width){
  return textureLod(cells,p/64.,max(0.,log2(max(width,.1))))-.5;
}
vec3 sight(vec2 uv){return normalize(sensor*vec3((2.*(uv-vec2(0.,rise))-1.)*field,-1.));}
vec4 frame(vec3 ray){
  vec3 view=ray*sensor;
  return vec4(view.xy/field-vec2(0.,2.*rise*view.z),-view.z*.9997,-view.z);
}
