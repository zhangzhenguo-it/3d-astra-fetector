// Ray trace the extended photosphere of A through the gravity of B.
// All angles are in units of the Einstein angle. The two images, their
// opposite parity and the ring at alignment follow from one lens equation.
varying vec2 angular;
uniform vec2 source;
uniform float sourceRadius;
uniform float opaque;
uniform float power;
uniform mat3 stellarFrame;
void main(){
  float r2=max(1.e-7,dot(angular,angular));
  vec2 beta=angular*(1.-1./r2);
  vec2 p=(beta-source)/sourceRadius;
  float rr=length(p);
  float aa=max(.00005,fwidth(rr)*.57);
  float visibility=smoothstep(-aa,aa,1.-rr);
  float mu=sqrt(max(0.,1.-dot(p,p)));
  vec3 normal=normalize(stellarFrame*vec3(p,mu));
  float footprint=max(length(dFdx(normal)),length(dFdy(normal)));
  if(r2<opaque*opaque||visibility<=0.)discard;
  gl_FragColor=vec4(photosphere(normal,mu,footprint)*power,visibility);
}
