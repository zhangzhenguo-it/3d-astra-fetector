varying vec2 q;
// Solve the ray intersection in a tidally stretched frame. Tides and
// illumination track the instantaneous axis, while cells spin underneath.
vec4 disc(vec3 ray,vec3 centre,float radius,float wn,out float distance){
  float strain=mix(.068,.052,wn);
  vec3 from=(centre-observer)/radius;
  float pixel=length(from)/focal;
  float mask=1.-smoothstep(1.6,3.4,pixel);
  vec3 c=flatten(from,strain);
  vec3 v=flatten(ray,strain);
  float scale=length(v);
  v/=scale;
  float z=dot(c,v);
  distance=z/scale*radius;
  if(z<=0.||mask<.0001)return vec4(0.);
  vec3 impact=v*z-c;
  float r=length(impact);
  if(r>8.)return vec4(0.);
  float t=age-250.;
  float phase=6.283185*orbitPhase+t*mix(.015,.008,wn);
  float radial=max(0.,r-1.);
  float mu=sqrt(max(0.,1.-r*r));
  vec3 normal=normalize(impact-v*max(.028,mu));
  vec3 p=spin(normal,-phase);
  float px=pixel/max(mu,.236);
  float life=t*mix(.39,.58,wn);
  vec3 flow=p*4.19+vec3(-.017,.063,.038)*life+wn*16.71;
  vec4 a=eddy(flow,4.*px);
  vec4 b=eddy(flow*2.31+1.43*a.yzw,11.*px);
  vec4 f=eddy(p*31.+b.yzw*1.93+vec3(0.,.052*life,0.),34.*px);
  float textureWind=a.w+.72*b.z+.43*f.x;
  vec3 hot=mix(vec3(.299,.699,1.48),vec3(.59,.54,1.174),wn);
  vec3 high=mix(vec3(.718,.962,1.32),vec3(.82,.80,1.29),wn);
  float limb=1.+mix(.004,.029,wn)*textureWind;
  float aa=max(.001,.69*pixel);
  float cover=1.-smoothstep(limb-aa,limb+aa,r);
  vec3 flux=vec3(0.);
  if(cover>0.){
    distance=(z-mu)/scale*radius;
    vec3 warp=normalize(p+.083*a.zwx+.047*b.xyz+.011*f.yzw);
    vec4 w=eddy(warp*69.+1.94*f.zwy+vec3(-.09*life,0.,0.),83.*px);
    vec4 dust=eddy(warp*214.+2.1*w.ywx,220.*px);
    float cell=.62;
    if(wn<.5&&px<.021)cell=mix(lanes(92.*warp+.56*f.xyz,.36*life),.62,smoothstep(.003,.021,px));
    float cracks=bell(9.*(.59*b.y+.36*f.w+.27*w.z+.14*dust.y));
    float temp=.52*a.x+.55*b.x+.46*f.z+.31*w.w+.247*dust.z;
    float heat=.602+.64*cell+.197*cracks+.29*dust.y;
    if(wn>.5){
      // The WNh photosphere is in its accelerating outflow. Dense
      // clumps shear into finer filaments as they pass the bright front.
      vec3 shear=cross(warp,vec3(-.18,.27,1.));
      vec3 drift=shear*(.34*b.x+.19*f.y+.088*w.w);
      vec4 gas=eddy(112.*warp+6.2*drift+.96*w.yzw-vec3(.0,.27,.06)*life,151.*px);
      vec4 haze=eddy(327.*warp+17.*drift+1.6*gas.xyz+.56*dust.yzw,463.*px);
      float filaments=.32*b.w+.41*f.y+.34*w.y+.19*gas.y+.096*haze.z;
      float fine=bell(12.*filaments)+.44*bell(21.*(filaments-.106));
      float crest=bell(8.*(.59*a.y+.54*b.w+.36*f.y+.135*w.y));
      float plume=.74+.29*crest+.32*fine+.22*cracks+.091*dust.w;
      temp+=.38*gas.z+.24*haze.x+.13*w.x;
      heat=plume*exp2(.58*temp);
    }
    heat*=exp2(1.97*temp);
    float face=sat(dot(normal,axis*(wn*2.-1.)));
    float limbDark=.26+.72*pow(mu,.78)+.19*face*face;
    vec3 sphere=mix(hot,high,sat(.51+.97*temp+.15*mu))*heat;
    float iris=mix(1.,.412,smoothstep(.004,.21,radius*focal/length(centre-observer)*.001));
    flux+=cover*sphere*limbDark*(iris+.21)*(1.-.24*xray);
  }
  // Integrate sheared wind strata tangent to the apparent limb. The
  // opaque nitrogen star blends into a much thicker clumpy photosphere.
  if(pixel<.36&&r<5.5&&r>.52){
    vec3 tangent=normalize(impact+.0001);
    float scatter=0.;
    for(int i=0;i<3;i++){
      float k=float(i)-1.;
      vec3 radialDir=spin(normalize(tangent+v*.218*k),-phase+.23*log(1.+radial));
      vec3 adv=vec3(.4,.1,.78)*(life-3.72*log(1.+radial))+3.47*k;
      vec4 layer=eddy(12.*radialDir+adv,pixel*14.);
      vec4 detail=eddy(48.*radialDir+adv*1.73+1.7*layer.yzw,pixel*58.);
      scatter+=exp2(2.91*(layer.y+.62*detail.x))*.306;
    }
    float density=.36*exp(-11.*radial)+.16*exp(-2.75*radial)+.016*exp(-.85*radial);
    // A tangential column exists only near the limb. Extending it to
    // the disc centre lays a bright radial veil over the photosphere.
    float path=(1.-smoothstep(.01,.36,pixel))*smoothstep(.52,1.,r);
    flux+=hot*scatter*density*path*(.23+.77*wn)*(1.-.59*cover)*(1.-smoothstep(3.,5.5,r));
  }
  float veil=.21*exp(-12.*radial)+.047*exp(-3.46*radial)+.016/(.127+sq(r));
  flux+=hot*veil*(1.-cover*.965)*(1.-smoothstep(4.,8.,r));
  return vec4(flux,cover)*mask;
}
void main(){
  vec3 ray=normalize(orbit*vec3((q*2.-1.)*field,-1.));
  float za,zb;
  vec4 a=disc(ray,originA,radiusA,1.,za);
  vec4 b=disc(ray,originB,radiusB,0.,zb);
  gl_FragColor=za<zb?a+(1.-a.a)*b:b+(1.-b.a)*a;
}
