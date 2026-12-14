uniform mat3 sidereal;
uniform vec3 guide;
uniform sampler2D galaxy;
uniform float skyLight;
uniform float colorDrift;
uniform float guidePower;
uniform float companionPower;

// A fixed stellar field on the celestial sphere. The same catalogue is
// evaluated once for each escaping direction. Counterimages, arcs and
// reversals of parity therefore require no extra screen-space sprites.
vec3 randomStar(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yxz+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
vec3 distantStars(vec2 uv,float tiles,float width){
  vec2 p=uv*vec2(tiles*2.,tiles);
  vec3 s=randomStar(floor(p));
  vec2 d=fract(p)-.5-(s.xy-.5)*.74;
  float r=dot(d,d);
  float bright=pow(s.z,8.);
  float spread=.00042+.00181*bright;
  float area=spread+width*width*tiles*tiles*.072;
  float flux=(.033+1.17*bright)*min(1.,spread/area);
  vec3 temp=mix(vec3(1.,.58,.334),vec3(.57,.781,1.),smoothstep(.11,.71,s.x));
  return temp*flux*(exp(-r/area)+.089*exp(-r/(area*5.2)));
}
vec3 companion(vec3 ray,vec3 background,float footprint){
  // From the inner flow, one unit of separation is over a million
  // gravitational radii. March the asymptote into the same donor as the
  // wide shot, refining both radius and local normal at the intersection.
  if(ray.x>-.854)return background;
  float r=.412;
  vec3 n=vec3(1.,0.,0.);
  vec4 m=vec4(0.);
  float h=length(ray.yz);
  for(int i=0;i<3;i++){
    float z=-ray.x-sqrt(max(0.,r*r-h*h));
    n=normalize(vec3(1.,0.,0.)+ray*z);
    m=profile(n);
    r=m.w;
  }
  float w=min(.035,max(.001,footprint));
  float edge=1.-smoothstep(r-w,r+w,h);
  float mu=clamp(-dot(normalize(m.xyz),ray),0.,1.);
  float lod=clamp(log2(230.*w),-.5,3.);
  vec3 blue=blueFire(n,mu,mix(3.6,1.1,pow(max(0.,n.x),7.)),lod);
  vec3 glow=vec3(.027,.138,.451)*exp(-32.*abs(r-h));
  return mix(background,blue*.47,edge*companionPower)+glow*companionPower;
}
vec3 skyThrough(vec3 ray,float footprint){
  vec3 d=sidereal*ray;
  vec2 uv=vec2(atan(d.z,d.x)/TAU+.5,asin(clamp(d.y,-1.,1.))/PI+.5);
  vec3 stars=textureLod(galaxy,uv,clamp(log2(footprint*943.),0.,6.)).rgb;
  float dust=dot(stars,vec3(.3,.58,.12));
  vec3 neb=pow(stars,vec3(2.25))*vec3(.23,.385,.67);
  vec3 mist=mix(vec3(.004,.011,.024),vec3(.031,.019,.034),colorDrift);
  vec3 col=vec3(.00044,.00105,.00215)+(neb+mist*smoothstep(.042,.26,dust)*.46)*skyLight;
  vec3 sparks=distantStars(uv,119.,footprint)+distantStars(uv.yx+.18,203.,footprint)*.59;
  float radius=length(d-guide);
  float w=.0016+.42*min(.014,footprint);
  float source=2.91*exp(-radius*radius/(w*w))+.29*exp(-radius*93.);
  sparks+=vec3(1.,.756,.442)*source*guidePower;
  return companion(ray,col+sparks*min(1.,skyLight*1.73),footprint);
}
