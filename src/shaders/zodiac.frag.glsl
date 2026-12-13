// Line integral of scattered sunlight through flattened dust populations.
// In ellipsoidal coordinates the kernel is (a² + b² + s²)^(-3/2).
// Its finite antiderivative is s / ((a²+b²) sqrt(a²+b²+s²)). This also
// works when the camera itself enters the diffuse outer population.
uniform sampler2D densityField;
uniform float fade;
varying vec3 source;
varying vec3 path;
float column(vec3 eye,vec3 d,float end,float thickness,float core,out vec3 nearest){
  vec3 warp=vec3(1.,1./thickness,1.);
  vec3 o=eye*warp;
  vec3 l=d*warp;
  float speed=length(l);
  float mid=-dot(o,l)/(speed*speed);
  nearest=eye+mid*d;
  vec3 b=nearest*warp;
  float c=core*core;
  float a=c+dot(b,b);
  vec2 t=speed*vec2(-mid,end-mid);
  vec2 k=t*inversesqrt(t*t+a);
  return max(.0,k.y-k.x)*c/(2.*speed*thickness*a);
}
float noise(vec2 p){
  vec2 f=fract(p);
  return texture2D(densityField,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r-.5;
}
void main(){
  float distanceToBack=length(path);
  vec3 d=path/distanceToBack;
  // Once the lens retreats beyond the cloud, integrate only the chord
  // inside it. Even a tangent ray now fades continuously to zero.
  vec3 back=source+path;
  float range=clamp(2.*dot(back,d),0.,distanceToBack);
  vec3 eye=back-d*range;
  vec3 nearPoint,midPoint,farPoint;
  float inner=column(eye,d,range,.146,11.8,nearPoint);
  float base=column(eye,d,range,.08,36.,midPoint);
  float outer=column(eye,d,range,.119,88.,farPoint);
  vec2 p=midPoint.xz;
  float r=length(p);
  float offset=noise(p*.077);
  float filaments=noise(p*.24+1.63*offset);
  float mist=noise(p*.61+filaments*2.2);
  float density=clamp(.931+.32*offset+.169*filaments+.073*mist,.51,1.29);
  float angle=dot(normalize(midPoint+vec3(0.,.01,0.)),d);
  float scattering=.78+.426*angle*angle-.24*angle;
  float footprint=abs(midPoint.y)*3.3+.31*fwidth(r);
  float band=(r-37.31+offset*.78)/(4.1+footprint);
  float rock=exp(-band*band)*4.1/(4.1+footprint);
  float edge=(length(farPoint.xz)-103.)*.061;
  float ice=exp(-edge*edge);
  vec3 warm=vec3(1.,.564,.251);
  vec3 neutral=vec3(.89,.699,.491);
  vec3 blue=vec3(.287,.52,.951);
  vec3 light=warm*inner*.079+neutral*base*(.0036+.017*rock);
  light+=blue*max(.0,outer-base)*(.0083+.011*ice);
  gl_FragColor=vec4(light*fade*density*scattering,1.);
}
