varying vec3 at;
// Quadrature along each ray near its closest approach. The photosphere
// occludes the far side. Sample the deformed radius along the entire path
// so that neither the bright rim nor the atmosphere stays spherical.
void main(){
  vec3 dir=normalize(at-observer);
  float closest=-dot(observer,dir);
  vec3 base=observer+dir*max(0.,closest);
  float impact=length(base);
  if(impact>1.23)discard;
  float lo=-min(.98,max(0.,closest));
  float blue=0.,white=0.;
  for(int j=0;j<13;j++){
    float s=(float(j)-6.)/6.5;
    float halfSpan=s<0.?-lo:.98;
    float ds=max(.032,abs(s))*halfSpan*.308;
    vec3 p=base+dir*(s*abs(s)*halfSpan);
    float r=length(p);
    vec3 d=p/max(.0001,r);
    float h=max(0.,r-profile(d).w);
    vec3 seed=d*(.43+.083*sqrt(h))-.0026*pulseTime*d;
    vec2 w=flow(seed,0.).ba;
    float f=flow(2.73*seed.zxy+d*(.15*h-pulseTime*.0075)+.028*w.y,0.).b;
    float clump=.17+smoothstep(.23,.96,.54*w.x+.42*w.y+.43*f);
    float wake=1.+1.93*pow(max(0.,d.x),12.);
    blue+=clump*(exp(-h*45.)*1.68+exp(-h*7.62)*.115*wake)*ds;
    white+=clump*exp(-h*350.)*ds;
  }
  vec3 c=vec3(.097,.351,1.027)*blue+vec3(.39,1.24,2.16)*white;
  gl_FragColor=vec4(c*detail*donorPower*(1.-smoothstep(1.,1.22,impact)),1.);
}
