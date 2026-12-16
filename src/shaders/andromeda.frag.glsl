varying vec2 q;
uniform vec3 m31;
uniform mat3 inclined;
// M31 is a separate 3D system. Its sightline follows our position in
// Galactic coordinates throughout the turn. The scale here is 100 kly.
float spheroid(vec3 o,vec3 ray,vec3 axes){
  vec3 u=o/axes,v=normalize(ray/axes);
  vec3 foot=u-dot(u,v)*v;
  return pow(1.+dot(foot,foot),-1.5);
}
void main(){
  vec3 ray=inclined*(galactic*sight(q)),o=inclined*(diskEye-m31)*.5;
  float t=-dot(ray,o);
  vec3 foot=o+ray*t;
  if(t<=0.||dot(foot,foot)>2.56){gl_FragColor=vec4(0.);return;}
  float pixel=t/focal;
  float globe=spheroid(o,ray,vec3(.157,.13,.103));
  float core=spheroid(o,ray,vec3(.036,.034,.029));
  float disk=spheroid(o,ray,vec3(.478,.478,.061));
  float halo=spheroid(o,ray,vec3(.56,.56,.236));
  vec3 light=vec3(.027,.031,.042)*halo+vec3(.171,.157,.153)*disk+
    vec3(.76,.445,.218)*globe+vec3(2.07,1.61,.95)*core;
  // Star-forming rings crossing in front of the yellow bulge.
  if(abs(ray.z)>.06){
    vec2 p=foot.xy-ray.xy*(foot.z/ray.z);
    float r=length(p);
    if(r<1.21){
      vec4 a=eddy(vec3(p*8.1,17.),pixel*8.);
      vec4 b=eddy(vec3(p*23.,9.)+a.zwy,pixel*17.);
      vec4 c=eddy(vec3(p*75.,13.)+b.xyw,pixel*49.);
      float bend=.064*a.y+.042*b.x+.021*c.z;
      float angle=atan(p.y,p.x);
      float phase=14.6*(r+bend)+.42*sin(angle*2.+5.*r)+.17*sin(angle*4.+2.3*r);
      float spread=.09+pixel*13.;
      float ring=bell(sin(phase-.61)/(.53+spread));
      float lane=bell(sin(phase+.25)/(.096+spread));
      lane+=.31*bell(sin(phase-.14+.19*b.w)/spread);
      float density=exp2(3.1*a.x+2.96*b.z+2.54*c.y);
      float gas=(1.-smoothstep(.52,1.14,r))*smoothstep(.049,.24,r);
      float dust=gas*(.045+.99*lane)*exp2(2.71*a.z+2.35*b.w+1.77*c.x);
      vec3 knots=mix(vec3(.019,.046,.101),vec3(.204,.036,.064),smoothstep(.23,.67,b.z+c.x));
      vec3 young=gas*density*ring*knots+vec3(.008,.013,.027)*gas*exp2(.64*b.y);
      light=(light+young)*mix(vec3(1.),exp(-dust*vec3(.88,1.13,1.47)),.16+.76*smoothstep(-.02,.23,foot.z/ray.z));
      light*=exp2(1.11*c.z+.71*b.x+.28*a.w);
      light+=vec3(.23,.179,.096)*globe;
    }
  }
  float rim=1.-smoothstep(.94,1.56,length(foot));
  gl_FragColor=vec4(light*rim,sat(2.*light.g)*rim);
}
