// Integrate dust absorption, scattered blue light, and warm gas through
// each volume. World-space slices keep the structure fixed as the camera
// turns. Tangent filaments are resolved separately at the sensor pitch.
vec4 column(vec3 ray,vec4 axis,float arm){
  float slope=dot(ray,axis.xyz);
  if(abs(slope)<.16)return vec4(0.);
  float t=(axis.w-dot(eye,axis.xyz))/slope;
  // Cull only when the entire path, including the near face of a
  // grazing column, lies behind the observer.
  if(t+6./abs(slope)<=.35||t>=174.)return vec4(0.);
  float gate=smoothstep(.16,.53,abs(slope))*(1.-smoothstep(68.,174.,t));
  const float stepZ=12./float(DEPTH_SAMPLES);
  float ds=stepZ/abs(slope);
  vec3 light=vec3(0.);
  float pass=1.;
  for(int i=0;i<DEPTH_SAMPLES;i++){
    float off=(float(i)+.5)*stepZ-6.;
    float r=t+off/abs(slope);
    if(r<=.3)continue;
    vec3 p=eye+ray*r;
    float h=bank(p.xy,arm);
    if(h< -11.||h>20.||abs(p.x)>53.)continue;
    vec4 a,b;
    vec3 v=weather(flowAt(p,arm),a,b);
    vec4 c=eddies(v,0.);
    float z=off*sign(slope)-1.95*a.x;
    float d=h+relief(a,b,c)-.104*sq(z);
    float lobe=(1.-smoothstep(2.7,6.,abs(off)))*(1.-smoothstep(5.,17.,d));
    float through=ds*lobe*sunlight(p,arm)*smoothstep(.35,9.8,r)
      *smoothstep(-11.,-8.,h)*(1.-smoothstep(16.,20.,h));
    float clump=a.x+.87*b.z+.64*c.y;
    float density=exp2(3.56*clump);
    float body=smoothstep(-.86,1.16,d);
    float eddy=bell(.56*d);
    float tau=through*(.41*body+.092*eddy)*density;
    float shadow=exp(-.87*max(0.,d)*density);
    float skin=bell(.92*(d+.27));
    float blue=bell(.41*(d+1.84));
    float warm=exp(-.56*abs(d-.83));
    float flare=exp2(2.21*(a.y+b.w+.61*c.x));
    vec3 scatter=vec3(.0018,.0073,.015)*blue*max(.0,.58+.79*clump);
    vec3 copper=vec3(.042,.009,.003)*warm+vec3(.071,.023,.005)*skin;
    vec3 ember=mix(vec3(.0038,.0026,.0047),vec3(.062,.011,.0038),shadow);
    vec3 source=(copper*shadow+scatter)*flare*(.13+.87*density);
    light+=pass*(source*through*.33+ember*(1.-exp(-tau)))*exp(-.49*tau);
    pass*=exp(-tau);
  }
  return vec4(light*localLight,1.-pass)*gate;
}

void main(){
  vec3 ray=look();
  // A longer sightline samples a denser, warmer ridge of old stars.
  vec3 p=ray*28.+eye*.044;
  vec4 a=grain(.39*p),b=grain(p*.81+1.5*a.yzx);
  vec4 c=grain(p*2.19+1.86*b.zxy);
  float lane=ray.y+.397*ray.x+.21*a.x+.126*b.y+.054*c.z;
  float ridge=exp(-abs(lane)*3.2);
  float extinct=smoothstep(-.32,.53,a.y+.79*b.w+.57*c.z);
  vec3 clouds=mix(vec3(.013,.029,.065),vec3(.136,.058,.016),ridge);
  vec4 bg=vec4(clouds*(.045+ridge*.237)*(.076+extinct)*localLight,.48*(1.-extinct));
  // Optically thin light scattered around the hot central group.
  // Integrate a Gaussian along the half-ray to keep the glow in place
  // when the observer passes through the centre and looks back.
  vec3 core=vec3(0.,.53,0.)-eye;
  float reach=dot(core,ray);
  vec3 miss=core-ray*reach;
  float haze=exp(-.24*dot(miss,miss))*smoothstep(-3.3,3.3,reach);
  vec3 where=eye+ray*max(0.,reach);
  vec4 n=grain(where*1.33+age*vec3(.001,.002,.0003));
  float strands=grain(where*4.26+1.34*n.zxy).w;
  float light=haze*exp2(1.87*n.x+.97*strands)*localLight;
  bg.rgb+=vec3(.006,.021,.073)*light;
  vec4 gas=stack(ray,column(ray,north,1.),column(ray,south,-1.),column(ray,farBank,2.));
  gl_FragColor=over(gas,bg)*ambient;
}
