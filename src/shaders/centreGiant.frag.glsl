uniform vec3 stellarEye;
varying vec2 q;
vec3 surfacePoint(vec3 p,float a){
  vec3 axis=normalize(vec3(-.23,.91,.34));
  return p*cos(a)+cross(axis,p)*sin(a)+axis*dot(axis,p)*(1.-cos(a));
}
void main(){
  // Coordinates are already in stellar radii; the camera can cross
  // the limb without moving the surface beneath the convection cells.
  vec3 ray=sight(q);
  float range=length(stellarEye);
  float z=dot(-stellarEye,ray);
  vec3 impact=stellarEye+z*ray;
  float r=length(impact);
  if(z<0.||r>7.)discard;
  float px=range/focal;
  float t=age-268.;
  float mu=sqrt(max(0.,1.-r*r));
  vec3 n=normalize(impact-ray*max(.016,mu));
  vec3 p=surfacePoint(n,-t*.013);
  float size=px/max(.27,mu);
  // Oversized slow overturning cells contain networks of much smaller,
  // faster, hot upflows and cool molecular absorption troughs.
  vec3 drift=p*3.23+vec3(.021,.039,-.018)*t;
  vec4 a=eddy(drift,4.*size);
  vec4 b=eddy(rotateField*drift*2.33+1.33*a.xwz,9.*size);
  vec3 warped=normalize(p+.113*a.zxy+.044*b.wxy);
  vec4 c=eddy(16.*warped+1.4*b.xyz+vec3(.024,.059,.013)*t,21.*size);
  vec4 d=eddy(41.*warped+1.91*c.wyx-vec3(.043,.093,.014)*t,58.*size);
  vec4 e=eddy(104.*warped+1.56*d.yzw+vec3(.195,-.048,.071)*t,145.*size);
  vec4 f=eddy(227.*warped+1.86*e.yzx-t*vec3(.31,.085,-.11),328.*size);
  vec4 g=eddy(630.*warped+1.63*f.xwz,763.*size);
  float deform=.018*a.y+.012*b.w+.009*c.x+.004*d.w+.002*e.x;
  float edge=1.+deform;
  float aa=max(.0013,.71*px);
  float covered=1.-smoothstep(edge-aa,edge+aa,r);
  vec3 color=vec3(0.);
  float heat=a.w+.87*b.z+.66*c.w+.49*d.y+.317*e.z+.27*f.x+.19*g.y;
  if(covered>0.){
    float warm=.61;
    if(size<.03)warm=mix(lanes(52.*warped+1.46*c.ywz,.32*t),.61,smoothstep(.008,.03,size));
    float channel=bell(11.*(.62*b.x+.49*c.y+.32*d.w+.19*e.z+.104*f.z));
    float soot=.78+.58*warm+.293*e.y+.221*f.z+.168*g.z;
    float convection=lanes(p*4.16+.49*a.yzw+.26*b.xyw+.096*c.wyx,.138*t);
    float temp=sat(.427+.784*heat+.117*warm-.178*channel+.165*(convection-.62));
    vec3 rust=mix(vec3(.261,.013,.003),vec3(1.51,.161,.016),smoothstep(.01,.52,temp));
    vec3 fire=mix(rust,vec3(2.63,.661,.148),smoothstep(.44,1.,temp));
    float dark=.091+.929*pow(mu,1.04);
    float intensity=(1.04+.21*heat)*soot*exp2(.773*heat-.43*channel)*(.52+.6*convection);
    float exposure=mix(1.77,.558,smoothstep(.004,.142,1./range));
    color=fire*intensity*covered*dark*exposure;
  }
  // Rising regions push through the photosphere into a more tenuous,
  // textured atmosphere. Integrate both limbs of this translucent shell.
  float dr=max(0.,r-edge);
  float haze=(.22*exp(-17.*dr)+.067*exp(-3.1*dr)+.023*exp(-1.28*dr));
  float plume=0.;
  if(px<.1&&r>.77&&r<2.31){
    vec3 limb=normalize(impact+vec3(.0001));
    for(int j=0;j<5;j++){
      float w=float(j)*.18-.36;
      vec3 exterior=surfacePoint(normalize(limb+w*ray),-t*.013);
      vec3 seed=exterior*7.34+vec3(.038,.026,-.004)*t;
      vec4 layer=eddy(seed,px*9.);
      vec4 front=eddy(exterior*23.+1.94*layer.xyz+3.39*w+t*.041,px*31.);
      vec4 grain=eddy(exterior*67.+1.42*front.xyw+vec3(.09*t-dr*11.),px*93.);
      float up=layer.z+.87*front.y+.46*grain.w;
      float shell=length(impact+ray*w)-edge;
      float rib=bell(28.*(shell-.072-.18*up));
      plume+=exp2(3.39*up)*(.2+.63*rib)*exp(-7.9*abs(shell));
    }
    plume*=smoothstep(.77,.98,r)*(1.-smoothstep(1.23,2.22,r))*(1.-smoothstep(.016,.098,px));
  }
  color+=(vec3(1.86,.192,.047)*haze+vec3(.34,.036,.0063)*plume)*(1.-.76*covered);
  color+=vec3(.182,.034,.009)*exp(-37.*abs(r-edge))*exp2(.95*c.x);
  float gate=(1.-smoothstep(4.,7.,r))*(1.-smoothstep(.81,2.33,px));
  gl_FragColor=gate*vec4(color,covered);
}
