precision highp sampler3D;
uniform sampler3D gasField;
uniform sampler2D donorShape;
uniform vec3 observer;
uniform float pulseTime;
uniform float resolved;
uniform float detail;
uniform float zoom;
uniform float donorPower;
uniform float windPower;
uniform vec2 atlasStep;

vec4 profile(vec3 d){
  vec2 uv=vec2(atan(d.y,d.x)*.159154943,asin(clamp(d.z,-1.,1.))*.318309886)+.5;
  vec4 m=textureLod(donorShape,uv+atlasStep*.5,0.);
  return vec4(m.xyz*2.-1.,.36+m.w/6.);
}
vec4 flow(vec3 p,float lod){return textureLod(gasField,p,lod);}
vec3 shear(vec3 d){
  vec3 p=d*1.56;
  float t=pulseTime*.0032;
  vec2 a=flow(d*.126+vec3(.5,t,-t),0.).ba-.5;
  vec2 b=flow(d.zxy*.23+vec3(.3,t*1.41,t),0.).ba-.5;
  // Superpose wave trains propagating at two latitudes. The cells on
  // the low-gravity side run out into the base of the focused wind.
  p.y+=.017*sin(13.*d.z+9.*d.x+t*66.);
  p.x-=.031*sin(10.*d.y-7.*d.x-t*32.);
  p+=.094*vec3(a.x-b.y,a.y+b.x,b.y-a.y)+.026*vec3(b,a.x);
  return p;
}
float corrugation(vec3 d){
  vec3 p=shear(d);
  vec2 a=flow(p,0.).rg;
  vec2 b=flow(p.yzx*2.7-pulseTime*.002,0.).rg;
  return .00125*(a.x+a.y-.89)+.00063*(b.x+b.y-.89);
}
// The blue-white continuum is brightest at the high-gravity poles.
// Larger bright patches, travelling waves and the fast-changing web of
// fine structure use different spatial and temporal frequencies.
vec3 blueFire(vec3 d,float mu,float gravity,float lod){
  vec3 p=shear(d);
  vec3 drift=vec3(-.7,.43,1.)*pulseTime*.0061;
  vec4 n=flow(p,lod);
  vec2 m=flow(p.yzx*2.7-pulseTime*.002,lod+.45).rg;
  vec2 curl=flow(p.zxy*.54+drift,lod).ba-.5;
  vec3 f=p+.036*vec3(curl,curl.x-curl.y);
  vec4 r=flow(f*7.42+drift,lod+1.3);
  vec4 micro=flow((f+.004*(r.b-.5))*21.8-2.1*drift,lod+2.05);
  vec2 hot=flow(f.zxy*3.01+drift*.48,lod+.7).ba-.5;
  float down=1.-smoothstep(.028,.229,n.r+.068*hot.x+.075*curl.x);
  float bulk=.29*n.r+.17*n.g+.16*m.r+.10*m.g+.12*r.r+.10*micro.g;
  float froth=.27*dot(hot,vec2(.94,1.))+.28*dot(curl,vec2(.85,1.))+
    .21*(r.b+r.a+micro.b-1.5);
  float surface=.21+bulk+froth-.167*down;
  float temp=mix(.69,surface,detail)*(.61+.39*sqrt(clamp(gravity*.27,0.,1.2)));
  vec3 tint=mix(vec3(.032,.09,.234),vec3(.475,1.076,2.51),smoothstep(.095,.755,temp));
  tint=mix(tint,vec3(2.17,3.34,4.52),smoothstep(.62,1.18,temp));
  vec3 limb=mix(vec3(.17,.265,.439),vec3(1.),pow(clamp(mu,0.,1.),.68));
  return tint*limb+vec3(.135,.52,1.24)*exp(-mu*39.)*(.4+r.g);
}
