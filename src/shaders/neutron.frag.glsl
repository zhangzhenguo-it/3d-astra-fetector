// Trace each ray in the meridional plane through the observer and
// the compact object. An opaque carbon atmosphere terminates every hit.
uniform sampler2D table;
uniform samplerCube remnantSky;
uniform sampler2D galaxy;
uniform highp sampler3D turbulence;
uniform vec3 eye;
uniform mat3 sensor;
uniform mat3 sidereal;
uniform vec3 reference;
uniform vec3 reference2;
uniform float age;
uniform float pixel;
uniform float r;
uniform float compactness;
uniform float limb;
uniform float lapse;
uniform float lensPower;
uniform float surfacePower;
uniform float skyLight;
uniform float nebula;
uniform float starLight;
uniform float shine;
varying vec3 optic;
const float pi=3.14159265359;
vec2 flight(float f){
  float col=clamp(f,0.,1.)*1023.;
  int i=min(1022,int(col));
  return mix(texelFetch(table,ivec2(i,0),0).rg,texelFetch(table,ivec2(i+1,0),0).rg,col-float(i));
}
// The finite observer correction is shared by incoming and outgoing
// rays. Quadrature in s with x=(1-s²)/r keeps the limb well conditioned.
float term(float s,float k,float u){
  float x=1.-s*s;
  return s*inversesqrt(max(1.e-9,1.-k*k*x*x*(1.-u*x)));
}
float correction(float k,float u){
  return k*(.17132449*(term(.03376524,k,u)+term(.96623476,k,u))+
    .36076157*(term(.16939531,k,u)+term(.83060469,k,u))+
    .46791394*(term(.38069041,k,u)+term(.61930959,k,u)));
}
vec3 hash3(vec2 p){
  vec3 c=fract(p.xyx*vec3(.1081,.1119,.0973));
  c+=dot(c,c.yzx+33.33);
  return fract((c.xxy+c.yzz)*c.zyx);
}
float bell(float d){return exp(-d*d);}
vec3 stars(vec2 uv,float side,float width){
  vec2 q=uv*vec2(2.,1.)*side;
  vec3 p=hash3(floor(q));
  vec2 diff=fract(q)-.5-.72*(p.xy-.5);
  float a=pow(p.z,9.);
  float s=.00043+.0018*a;
  float b=s+.125*width*width*side*side;
  vec3 tint=mix(vec3(1.16,.671,.34),vec3(.52,.75,1.18),p.x);
  return tint*(.033+1.7*a)*(s/b)*exp(-dot(diff,diff)/b);
}
float guide(vec3 d,vec3 star,float footprint){
  float a=length(d-star),w=.00168+.39*min(.027,footprint);
  return 4.2*bell(a/w)+.47*exp(-a*87.);
}
vec3 background(vec3 dir,float width){
  vec3 d=sidereal*dir;
  vec2 uv=vec2(.5+atan(d.z,d.x)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/pi);
  vec3 g=textureLod(galaxy,uv,clamp(log2(940.*width),0.,6.)).rgb;
  vec3 sky=pow(g,vec3(2.25))*vec3(.24,.381,.69)+
    vec3(.026,.018,.034)*smoothstep(.041,.25,dot(g,vec3(.3,.58,.12)))*.46;
  sky+=stars(uv,123.,width)+.47*stars(uv.yx+.314,213.,width);
  // These stationary background lights trace the actual magnification
  // and change of parity, with no ring or caustic painted on screen.
  sky+=starLight*(vec3(1.4,.618,.213)*guide(dir,reference,width)+
      vec3(.32,.74,1.24)*guide(dir,reference2,width));
  float lod=clamp(log2(width*float(textureSize(remnantSky,0).x)*.512),0.,7.);
  vec3 gas=textureLod(remnantSky,dir,lod).rgb;
  return vec3(.0005,.001,.0021)+sky*skyLight+gas*nebula;
}
vec4 thermal(vec3 p,float lod){
  return textureLod(turbulence,p/72.,max(0.,lod));
}
// Low-contrast temperature perturbations are deliberately enhanced in
// the false-colour channels. No measured spin, rotating hot spot or beam.
// Coordinates belong to the *bent* surface normal, including the far side.
vec3 carbon(vec3 n,float mu,float footprint){
  float t=(age-264.);
  vec3 shear=normalize(cross(vec3(.36,.866,-.319),n)+vec3(.0001));
  float lod=log2(footprint*128.);
  vec4 a=thermal(n*4.8+t*vec3(.014,-.008,.01),lod-4.);
  vec3 drift=(a.yzw-.5)*.093+.021*shear*sin(dot(n,vec3(8.,-4.,10.))+t*.117);
  vec3 p=n+drift;
  vec4 b=thermal(p*18.8+.061*t*shear,lod-2.3);
  vec4 c=thermal(p*57.+(b.zww-.5)*2.6+.11*t*shear,lod-.55);
  vec3 v=n+drift*.28+.013*(c.zww-.5);
  float wave=dot(v,vec3(-.46,.62,.38));
  vec4 d=thermal(v*124.+shear*(t*.14+.87*b.g)+2.1*b.yzw,lod+.46);
  vec4 e=thermal(v*317.+shear*t*.29+3.5*d.zww,lod+1.92);
  float hot=.39*(a.w-.5)+.33*(b.w-.5)+.25*(c.w-.5)+.13*(d.z-.5)+.084*(e.w-.5);
  float vein=bell((d.x+.074*(c.w-.5))*6.)+.46*bell(5.*e.x);
  float fine=1.-smoothstep(.38,2.01,lod);
  float ripples=sin(69.*wave+4.28*b.w+.19*t)*sin(31.*wave+2.4*c.z-t*.07);
  float map=hot*1.71+.046*ripples+.104*(vein-.5)*fine+.049*(d.w-.5);
  // Flat space: only mu>0 on the near hemisphere. Here mu is the
  // emission cosine at the true surface, not dot(n,eye).
  float dark=.13+.87*pow(mu,.61);
  float contrast=clamp(.46+map+.13*mu,0.,1.);
  vec3 deep=vec3(.041,.147,.483),mist=vec3(.241,.717,1.93);
  vec3 heat=mix(deep,mist,smoothstep(.02,.55,contrast));
  heat=mix(heat,vec3(1.62,2.04,2.76),smoothstep(.38,.924,contrast));
  heat+=vec3(.4,.73,.99)*max(0.,map+.12)*fine*vein*.53;
  float factor=pow(lapse*inversesqrt(1.-compactness/r),4.);
  vec3 outflow=heat*dark*factor*2.18;
  return outflow+vec3(.025,.126,.43)*bell(mu*16.);
}
void main(){
  vec3 direction=normalize(sensor*optic);
  float c=-dot(direction,eye);
  vec3 side=direction+eye*c;
  float s=length(side);
  vec3 tangent=side/max(s,1.e-9);
  float size=clamp(s/limb,0.,1.);
  float mu=sqrt(max(0.,(1.-size)*(1.+size)));
  float cut=correction(s*inversesqrt(1.-compactness/r),compactness/r);
  float angle=flight(mu).x-cut;
  float reverse=flight(limb/max(s,1.e-8)).y;
  float escape=c>0.?pi+reverse-cut:cut;
  vec3 outgoing=normalize(eye*cos(escape)+tangent*sin(escape));
  vec3 surface=normalize(eye*cos(angle)+tangent*sin(angle));
  float slope=max(.0000001,fwidth(s));
  float w=clamp(length(fwidth(outgoing))*.57,pixel*.56,.19);
  float footprint=min(.62,.59*length(fwidth(surface))+.14*pixel/limb);
  float disk=c>0.?1.-smoothstep(limb-.54*slope,limb+.54*slope,s):0.;
  float distance=max(0.,(s-limb)/max(limb,pixel));
  float brightness=(.22*exp(-distance*13.)+.026*exp(-distance*2.26))*(1.-disk);
  vec3 glow=vec3(.12,.519,1.61)*brightness*shine;
  vec3 bg=vec3(0.);
  if(disk<1.&&lensPower>.00001)bg=background(outgoing,w)*lensPower;
  vec3 face=vec3(0.);
  if(disk>0.)face=carbon(surface,mu,footprint);
  float weight=disk*surfacePower;
  gl_FragColor=vec4(mix(bg,face,weight)+glow,mix(lensPower,1.,weight));
}
