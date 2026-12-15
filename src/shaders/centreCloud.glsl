// Local CMZ canyon. Light-years about the dynamical centre. The
// emitting surfaces and the absorbing column use one shearing field.
uniform float zone;
const vec3 nest=vec3(3.17,1.37,31.61);
const vec3 west=vec3(-7.9,2.32,40.2);
vec3 foldAt(vec3 p){
  return rotateField*(p*vec3(.84,1.27,1.)+age*vec3(.004,.002,-.0014));
}
vec3 curlAt(vec3 p,out vec4 a,out vec4 b,out vec4 c){
  a=cloud(p*.148);
  vec3 q=rotateField*p*.347+1.38*a.yxz;
  b=cloud(q);
  q=rotateField*q*2.25+1.62*b.zwx;
  c=cloud(q);
  return rotateField*q*2.21+1.44*c.wzx;
}
// Heights measured into the cold cloud, positive on its dark side.
// Alternating near and far folds leave a corridor through the two banks.
vec2 banks(vec3 p){
  float z=p.z;
  float k=sin(.249*z+.14*p.x);
  float shear=.351*p.x+.49*sin(p.x*.39-z*.22);
  float lo=-p.y+shear+.84*k-2.84-.032*sq(z-50.3);
  float hi=p.y-.175*p.x-.94*k-2.68-.022*sq(z-43.3);
  float ridge=-p.y-.271*p.x-2.31+.91*sin(.43*p.x+.14*z)-.046*sq(z-34.);
  float crest=p.y+shear-3.67+1.96*sin(p.x*.19)-.033*sq(z-30.9);
  return max(vec2(lo,hi),vec2(ridge,crest));
}
float hollow(vec3 p){
  vec3 d=(p-nest)*vec3(.98,1.32,.91);
  return length(d)-2.74+.41*sin(2.1*p.z+p.y)+.29*sin(p.x*2.74+p.y);
}
float distanceToGas(vec3 p,vec4 a,vec4 b,vec4 c){
  vec2 hills=banks(p);
  float fin=smoothstep(.02,.53,a.w+.82*b.z-.59*c.x);
  float height=max(hills.x,hills.y)+4.38*a.z+2.42*b.y+1.03*c.z+
    1.57*fin*fin+.96*abs(b.x)-.28;
  return min(height,hollow(p)+1.22*b.x+.6*c.w);
}
float columnWeight(vec3 p,float range){
  return smoothstep(21.3,26.,p.z)*(1.-smoothstep(56.5,61.,p.z))*smoothstep(.21,4.62,range);
}
vec3 incidence(vec3 p){
  vec3 a=p-nest,b=p-west;
  return vec3(1./(1.+.055*dot(a,a)),1./(1.+.067*dot(b,b)),.17+.62*bell((p.z-54.)*.16));
}
