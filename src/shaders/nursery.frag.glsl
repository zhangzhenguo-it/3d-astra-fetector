// AU throughout. A rotating, flared disk with an optically thick cold
// midplane, translucent scattering surfaces and a cleared inner cavity.
varying vec2 q;
uniform vec3 diskEye;
uniform mat3 disk;
uniform float forming,diskTravel;
uniform vec4 tubes[7];
const float radius=stellarRadius;
const float envelope=155.;
const vec3 copper=vec3(1.,.271,.042);
const vec3 pearl=vec3(1.,.792,.486);

// Interleave two short advection windows. Value and velocity match at
// each handoff even on a random seek. Differential rotation would otherwise
// wind the grain down below a pixel over a long approach.
vec4 advect(vec2 direction,float height,float k,float omega,float level){
  float phase=(age-244.)*.112;
  vec4 flow=vec4(0.);
  for(int j=0;j<2;j++){
    float f=fract(phase+.5*float(j))-.5;
    float dt=f*8.93;
    vec2 v=turn(omega*dt)*direction;
    float a=k+.007*dt;
    // Thin radial structures move much faster than the broad spirals.
    // Filter each family by its own projected width in a single exposure.
    vec4 swell=textureLod(stir,vec3(v*.863,a*1.31)+height*vec3(.033,.039,.011),level*.61);
    vec4 warp=textureLod(stir,vec3(v*1.89,a*5.77)+swell.yzx*.28+height*.041,level);
    flow+=vec4(swell.rg,warp.b,warp.a)*smoothstep(0.,1.,1.-2.*abs(f));
  }
  return flow;
}

vec4 material(vec3 p,float r,float u,out vec4 coords){
  float k=log(r);
  float kepler=.064*pow(25./r,1.5);
  float omega=.012+kepler/(1.+kepler/.177);
  float pixel=length(diskEye)/(focal*r);
  float motion=460.*diskTravel+1.58*omega;
  float limit=clamp(log2(max(1.,max(motion,pixel*423.)))+.44*smoothstep(.03,.17,omega),0.,3.3);
  vec2 v=p.xz/r;
  vec4 field0=advect(v,u,k,omega,limit);
  float phi=atan(v.y,v.x);
  float wrinkle=.038*(field0.z-.5)+.094*(field0.g-.5);
  float ring=k+wrinkle;
  float spiral=2.*phi+5.43*ring+.127*(age-244.)+1.04*(field0.x-.5);
  float arm=gauss(2.54*sin(.5*spiral));
  float sheet=gauss(3.2*sin(.5*spiral+.238+wrinkle*4.1));
  float gap=(1.-.86*gauss((ring-3.84)*15.))*(1.-.65*gauss((ring-2.96)*19.));
  float band=.76+.145*sin(21.*ring-.09*age)+.105*sin(43.*ring+.62*field0.z)+.61*arm;
  float raised=.44*(field0.g-.5)+.151*arm+.16*sin(3.*phi+2.06*k-age*.067);
  float h=u+raised;
  float lane=abs(h);
  float grain=.19+1.09*field0.w+.54*field0.b;
  float optical=gap*band*grain*gauss(.96*h)*(.88+.72*arm);
  float warmth=1.-smoothstep(-3.1,4.8,k);
  float furnace=1.-smoothstep(.065,.34,r);
  float scattering=smoothstep(.06,1.36,lane);
  float sunlit=gauss((lane-1.14)*1.66);
  float open=smoothstep(.11,.82,field0.r+.23*sheet+.19*arm);
  float shadow=1.-.79*gauss((lane-.28)*2.48);
  vec3 warm=mix(vec3(.149,.036,.024),copper,.28+.47*warmth+.22*arm);
  warm=mix(warm,pearl,.76*furnace+.17*warmth);
  vec3 cool=mix(vec3(.016,.019,.041),vec3(.094,.123,.231),sunlit);
  float swirl=pow(.18+1.24*field0.a,1.61)*(.47+.88*field0.z);
  float ignition=(.41+.63*arm+.91*sheet+.3*warmth+.24*furnace)*open;
  float backlit=.34+.77*sq(sat(.5-.5*dot(v,(diskEye*disk).xz/max(.001,length(diskEye)))));
  vec3 heat=warm*(.096+1.28*sunlit*backlit+.17*scattering)*swirl*ignition;
  vec3 rad=heat*shadow+cool*(.07+.74*scattering)*(.96-.73*warmth)*(.17+.93*(1.-open));
  rad+=warm*(.069+.16*warmth)*scattering*grain;
  rad+=vec3(.87,.19,.025)*gauss((r-.071)*65.)*sunlit*grain;
  rad*=1.+.93*smoothstep(-1.3,3.54,k)+.49*arm;
  rad+=vec3(.026,.063,.178)*sunlit*(1.-warmth)*gauss((lane-1.48)*2.7)*swirl;
  // On the near face, keep fine, stretched striations at full resolution.
  coords=vec4(vec3(v*1.92,k*4.23)+field0.gbr*.064,h);
  return vec4(rad,optical);
}

vec3 stellarSurface(vec3 n,vec3 ray,float pixels){
  float mu=sat(-dot(n,ray));
  vec3 p=n;
  p.xz=turn(-stellarSpin())*p.xz;
  float angular=1./max(.25,pixels*max(.21,mu));
  float filterWidth=max(angular,.00151);
  float level=clamp(log2(80.*filterWidth),-4.8,6.);
  vec4 cells=textureLod(stir,tumble*p*1.39+vec3(0.,age*.006,0.),max(0.,level+.47));
  vec3 stream=tumble*(p+.046*(cells.brg-.5));
  vec4 curl=textureLod(stir,stream*4.17+vec3(age*.009,0.,0.),max(0.,level+2.21));
  vec4 hot=textureLod(stir,tumble*stream*12.63+.28*curl.rgb,max(0.,level+3.84));
  float granulation=.61;
  if(pixels>64.){
    vec3 tile=stream*42.+(curl.xyz-.5)*.56+hot.xyz*.11;
    float grains=lanes(tile,age*1.24);
    float resolved=(1.-smoothstep(.079,.298,42.*filterWidth))*smoothstep(.039,.26,mu);
    granulation=mix(granulation,grains,.83*resolved);
  }
  vec3 pole=normalize(vec3(.38,.89,-.19));
  float magnetic=abs(dot(p,pole));
  float hit=0.,aureole=0.;
  for(int i=0;i<7;i++){
    vec4 tube=tubes[i];
    vec3 foot=accretionDirection(tube,1.,asin(sqrt(radius/tube.y)));
    vec3 delta=p-foot+.029*(curl.xyz-.5)+.013*(hot.gbr-.5);
    // Gas fans out after the impact. A pulse that reaches x=1 in the
    // funnel shader lights its footprint at that exact same phase.
    float d=length(delta+cross(pole,p)*dot(delta,pole)*.78);
    float pulse=inflowPhase(tube.w,1.);
    float flash=gauss(3.31*sin(pulse*pi));
    hit+=(exp(-sq(12.9*d))+.152*exp(-sq(5.7*d)))*(.67+1.95*flash)*(.34+1.21*hot.g);
    aureole+=gauss((d-.12)*18.)*gauss(2.7*sin((pulse-d*3.85)*pi));
  }
  float scale=.64*cells.g+.22*curl.r+.14*hot.x;
  float spots=smoothstep(.519,.78,scale)*smoothstep(.37,.74,magnetic);
  float dark=smoothstep(.677,.809,scale+.041*hot.g);
  float thermal=.55*cells.r+.25*curl.g+.2*hot.w;
  float contrast=.31+1.36*granulation;
  float flux=(.18+2.22*thermal*thermal)*contrast;
  vec3 surface=mix(vec3(1.08,.206,.037),vec3(2.25,1.41,.669),sat(.84*flux));
  surface*=flux*(.176+.824*pow(mu,.63));
  surface*=1.-.87*spots;
  surface*=1.-.81*dark;
  surface+=vec3(1.12,.243,.033)*aureole*(.074+.36*hot.w);
  surface+=hit*vec3(1.67,2.26,3.04)*smoothstep(.0,.18,mu);
  return surface;
}
// Intersect the two sides of a cone bounding the flared disk. Along a
// shallow ray, the empty region between the two crossings must be skipped
// before integrating the far side. Distances are relative to the closest
// point on the ray, avoiding cancellation over several orders of scale.
vec2 diskGap(vec3 p,vec3 dir,inout float first,inout float last){
  const float slope2=.314*.314;
  float a=sq(dir.y)-slope2*dot(dir.xz,dir.xz);
  float b=p.y*dir.y-slope2*dot(p.xz,dir.xz);
  float c=sq(p.y)-slope2*dot(p.xz,p.xz);
  float disc=b*b-a*c;
  if(disc>0.){
    float root=-b-(b<0.?-1.:1.)*sqrt(disc);
    float x=root/(a>=0.?max(1.e-9,a):min(-1.e-9,a)),y=c/root;
    if(a<0.)return vec2(min(x,y),max(x,y));
    first=max(first,min(x,y));
    last=min(last,max(x,y));
  }else if(a>=0.)last=first;
  return vec2(1.e5);
}
void main(){
  vec3 ray=toRay(q)*disk,ro=diskEye*disk;
  float eyeR=length(ro);
  float along=-dot(ray,ro);
  vec3 nearest=ro+along*ray;
  float miss=length(nearest);
  float threshold=eyeR/focal;
  float pixels=radius/threshold;
  float x=sqrt(max(0.,sq(envelope)-sq(miss)));
  float first=max(-along,-x),last=x;
  float mask=0.;
  vec3 sun=vec3(0.);
  if(along>0.&&miss<radius+threshold&&pixels>.31){
    float halfDepth=sqrt(max(0.,radius*radius-miss*miss));
    vec3 n=normalize(nearest-ray*max(.000001,halfDepth));
    mask=(1.-smoothstep(radius-threshold*.65,radius+threshold*.65,miss))*smoothstep(.32,2.,pixels);
    sun=stellarSurface(n,ray,pixels)*mask;
    if(mask>.5)last=-halfDepth;
  }
  vec3 color=vec3(0.);
  vec4 focus=vec4(0.);
  float through=1.,transmission=1.,strongest=0.;
  vec2 gap=diskGap(nearest,ray,first,last);
  float stepScale=min(.114,.038/(.058+abs(ray.y)));
  float t=first;
  if(miss<envelope)for(int i=0;i<192;i++){
    if(t>=gap.x&&t<gap.y)t=gap.y;
    if(t>=last||through<.014)break;
    vec3 p=nearest+ray*t;
    float r=length(p.xz);
    if(r<.042){
      // Jump to the far wall of the magnetically cleared central hole.
      float a=max(.0000001,dot(ray.xz,ray.xz)),b=dot(p.xz,ray.xz);
      t+=max(.00001,(sqrt(max(0.,b*b+a*(.042*.042-r*r)))-b)/a);
      continue;
    }
    float end=t<gap.x?min(last,gap.x):last;
    float next=min(end,t+stepScale*r);
    float stride=next-t;
    p+=stride*ray*.5;
    r=max(.001,length(p.xz));
    float h=(.044+.064*pow(r/envelope,.42))*r;
    float u=p.y/h;
    if(abs(u)<2.88&&r<144.){
      vec4 at;
      vec4 gas=material(p,r,u,at);
      float mass=gas.w*smoothstep(.042,.1,r)*(1.-smoothstep(83.,144.,r))*(1.-smoothstep(2.26,2.88,abs(u)));
      float tau=mass*stride/h*(1.29+1.49/(1.+.1*r));
      float weight=1.-exp(-tau);
      // A weighted first scattering position avoids picking a different
      // bright sample on every frame when the camera crosses the plane.
      float contribution=weight*through*through;
      strongest+=contribution;
      focus+=at*contribution;
      color+=through*weight*gas.rgb;
      through*=1.-weight;
      if(t<0.)transmission=through;
    }
    t=next;
  }
  if(strongest>.0001){
    vec3 p=focus.xyz/strongest;
    float shift=log2(max(1.,diskTravel*324.));
    vec4 w=texture(stir,p-vec3(0.,0.,.024*age),.52*shift);
    vec4 strands=texture(stir,tumble*(p*vec3(2.34,2.34,4.12)+.26*w.xyz),shift);
    color*=exp2(.69*(w.g-.5)+.81*(strands.a-.5));
    // At grazing incidence two very different heights can have almost
    // the same polar coordinates. Resolve the illuminated upper and
    // lower rims in the local scattering layer, above a dark midplane.
    // The thin streaks merge during the fastest part of the inward dolly.
    float resolvedRim=smoothstep(48.,161.,eyeR)*(1.-smoothstep(.00068,.00205,diskTravel));
    if(resolvedRim>0.){
      float height=focus.w/strongest;
      float outer=resolvedRim*smoothstep(.017,.24,strongest);
      float speed=.014+.034*(1.-smoothstep(10.,19.,p.z));
      vec2 az=turn((age-260.)*speed)*p.xy;
      vec3 lane=vec3(az*1.38,p.z*1.73+height*.67);
      vec4 shear=texture(stir,lane+vec3(.0,.0,.048*age),shift);
      vec3 filament=vec3(az*4.91,p.z*6.83+height*2.12)+.32*(shear.yxz-.5);
      vec4 dust=texture(stir,tumble*filament,shift);
      float streak=sat(.51*shear.g+.37*dust.b+.12*w.w);
      float crest=gauss((abs(height)-1.36+.37*(shear.y-.5))*3.34);
      float fleck=gauss((streak-.601)*22.);
      color*=exp2(outer*(1.16*(shear.a-.5)+1.04*(dust.a-.5)+.56*(streak-.5)));
      color+=vec3(.245,.096,.031)*outer*crest*fleck*(.33+1.15*dust.g);
    }
  }
  color*=mix(.57,1.,smoothstep(.077,.74,eyeR));
  if(along>0.){
    float sep=miss/max(radius,threshold*1.24);
    float disc=smoothstep(.39,4.1,pixels);
    vec3 point=vec3(4.63,2.81,1.28)*gauss(sep*.82)*(1.-disc);
    float rim=max(0.,sep-1.);
    float limb=.48*exp(-rim*8.6)+.19*exp(-rim*1.79)+.087*exp(-rim*.264);
    vec3 corona=vec3(1.72,.389,.068)*limb;
    if(pixels>12.&&sep<5.){
      vec3 radial=normalize(nearest+vec3(.0000001));
      radial.xz=turn(-stellarSpin())*radial.xz;
      vec4 plume=texture(stir,tumble*radial*2.86+vec3(.0,age*.031,.46));
      vec4 f=texture(stir,tumble*radial*12.74+plume.xzy*.28+vec3(.11,-age*.084,rim*.42));
      float wisps=gauss((sep-.998)*22.)*(.39+.72*f.w)+exp(-rim*4.1)*sq(plume.g)*(.32+1.28*f.r);
      corona+=vec3(1.26,.294,.041)*wisps*smoothstep(12.,72.,pixels);
    }
    float lamp=1./(1.+miss/(eyeR*.024+radius*1.27));
    color+=transmission*(sun+point+corona*(1.-mask)+vec3(.26,.077,.019)*sq(lamp));
  }
  gl_FragColor=vec4(color,1.-through*(1.-mask))*forming;
}
