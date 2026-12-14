// R32F with nearest filtering. Manual interpolation also works on mobile
// WebGL 2 implementations without linear floating-point sampling.
uniform highp sampler2D rays;
uniform float observerR;
const float PI=3.14159265359;
const float TAU=6.28318530718;
const float bc=5.19615242271;
struct Orbit {
  float b;
  float start;
  float end;
  float column;
  bool inward;
  bool escapes;
};
float rayValue(float col,int row){
  int i=int(col);
  return mix(texelFetch(rays,ivec2(i,row),0).r,texelFetch(rays,ivec2(i+1,row),0).r,fract(col));
}
// Transform the inbound integral by sin(psi) = (R/r)*sin(theta).
// The apparent singularity at a tangential view cancels analytically.
float radialElement(float psi,float sinTheta){
  float s=sin(psi),s2=s*s;
  float ratio=1.+s2*(1.-s/sinTheta)/max(1.-s2,1e-6);
  return inversesqrt(1.-2.*ratio/observerR);
}
Orbit nullRay(float cosTheta,float sinTheta){
  Orbit o;
  float s=max(sinTheta,1e-7);
  float theta=atan(s,abs(cosTheta));
  o.inward=cosTheta>=0.;
  o.b=observerR*s*inversesqrt(1.-2./observerR);
  o.escapes=!o.inward||o.b>=bc;
  float d=o.b/bc-1.;
  float g=clamp(log(max(1e-6,abs(d))),-13.81551056,6.90775528);
  o.column=d<0.?clamp(g*(-511./13.81551056),0.,511.):
    clamp(512.+(g+13.81551056)*(1023./20.72326584),512.,1534.9998);
  float fromInfinity=theta*((5./18.)*(radialElement(.112701665*theta,s)+radialElement(.887298335*theta,s))
                           +(4./9.)*radialElement(.5*theta,s));
  o.start=fromInfinity;
  float stopAngle=o.b>bc*1001.?PI+4./o.b+11.78097245/(o.b*o.b):rayValue(o.column,0);
  // The radial ray at b=0 has no angular grid. A near-radial expansion
  // through the first few columns keeps r finite at the shadow centre.
  if(o.b<.3)stopAngle=o.b*(.5+o.b*o.b/192.);
  o.end=o.inward?stopAngle-o.start:o.start;
  return o;
}
// Inverse radius times impact parameter. At large b the first-order
// weak field solution matches the outer edge of the integrated grid.
float geodesicQ(Orbit o,float phi){
  float angle=o.start+(o.inward?phi:-phi);
  if(o.b<.3)return angle+angle*angle*angle*(.25*angle/o.b-1./6.);
  if(o.b>bc*1001.){
    float x=1.-cos(angle);
    return sin(angle)+x*x/o.b;
  }
  float t=clamp(angle*48.,0.,864.);
  int row=1+int(t);
  return mix(rayValue(o.column,row),rayValue(o.column,row+1),fract(t));
}
