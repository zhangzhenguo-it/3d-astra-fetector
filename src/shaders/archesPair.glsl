uniform mat3 orbit;
uniform vec2 field;
uniform vec3 originA,originB,apex,axis,observer;
uniform float age,nearPair,radiusA,radiusB,xray,gap,focal,orbitPhase;
uniform highp sampler3D cells;
float sq(float a){return a*a;}
float bell(float a){return exp(-a*a);}
float sat(float a){return clamp(a,0.,1.);}
vec4 eddy(vec3 p,float lod){return textureLod(cells,p/64.,max(0.,log2(max(.001,lod))))-.5;}
vec3 flatten(vec3 p,float strain){return p*(1.+.5*strain)-axis*(dot(p,axis)*1.5*strain);}
vec3 spin(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec4 projectPair(vec3 p){
  vec3 cam=(p-observer)*orbit;
  return vec4(cam.xy/field,-cam.z*.9996,-cam.z);
}
// Keep only material on the observer's side of an opaque photosphere.
float clearRay(vec3 p,vec3 star,float r,float strain){
  vec3 o=flatten(observer-star,strain),v=flatten(p-observer,strain);
  float t=sat(-dot(o,v)/max(dot(v,v),1.e-8));
  return smoothstep(.985*r,1.014*r,length(o+t*v));
}
float visibleGas(vec3 p){
  return clearRay(p,originA,radiusA,.052)*clearRay(p,originB,radiusB,.068);
}
