// Sagittarius A*: optically thin, geometrically thick, differentially
// rotating flow. All lengths here are GM/c². The two interleaved clocks
// let the shear pull a filament apart before its replacement is visible.
uniform vec3 observerUnit;
uniform float flare,phaseTime;
uniform mat3 equator;
vec3 plasma(vec3 d,float r,float dt,float width){
  float z=log(max(2.,r)*.125);
  float spin=dt*(.153*exp(-1.5*z)+.018);
  float a=spin-1.32*z;
  vec2 xy=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xy;
  // Give each generation a different turbulent field. A field is
  // exchanged only when its interpolation weight has fallen to zero.
  float birth=(phaseTime-dt)*.09731;
  vec3 p=vec3(2.64*xy,5.9*z+.037*spin+1.16*d.z)+birth*vec3(.93,-.72,1.32);
  vec4 fold=eddy(p+dt*vec3(.004,-.005,.018),width*11.);
  vec4 jet=eddy(rotateField*(p*1.92)+1.31*fold.yzx,width*23.);
  vec3 f=vec3(xy,(z+.011*spin)*3.71+1.83*d.z);
  f.z+=.178*fold.x+.139*jet.w;
  vec4 stream=eddy(f*vec3(7.7,7.7,10.)+fold.yzw+1.43*jet.wxy,width*57.);
  vec4 grain=eddy(f*vec3(19.,19.,36.)+1.78*stream.wzy+jet.wxy,width*196.);
  // Sheared, intermittent streaks on the photosphere of the flow.
  vec4 micro=eddy(f*vec3(41.,41.,92.)+1.84*grain.wyx+stream.zyw,width*462.);
  float fil=bell(14.*(.43*jet.z+.44*stream.g+.218*grain.y+.127*micro.z));
  fil+=.74*bell(18.*(.411*stream.z+.28*grain.y+.131*micro.w))*exp(-21.*width);
  return vec3(1.14*fold.z+.95*jet.x+.8*stream.w+.61*grain.y+.33*micro.x,
    .56*fold.y+.54*jet.w+.36*stream.z+.16*grain.x,fil);
}
vec3 flowDetail(vec3 d,float r,float width){
  float f=fract(phaseTime/26.);
  vec3 a=plasma(d,r,26.*(f-.5),width);
  vec3 b=plasma(-d,r,26.*(fract(f+.5)-.5),width);
  return mix(b,a,.5-.5*cos(TAU*f));
}
// A compact brightening at the foot of an arched, magnetized filament.
// Subsequent hotter knots follow at different radii, trailing in azimuth.
vec3 outburst(vec3 p,float r,float width){
  float dr=log(r/8.4);
  float age1=age-FLARE_TIME;
  float phi=-.434+age1*.126-dr*age1*.148;
  vec2 v=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*p.xy;
  float s=atan(v.y,v.x);
  if(abs(s)>1.7||abs(dr)>.63)return vec3(0.);
  vec3 local=vec3(5.*s,16.*dr,.12*age1);
  vec4 ed=eddy(local,width*18.);
  vec4 haze=eddy(rotateField*local*2.1+1.63*ed.xyz,width*39.);
  vec4 f=eddy(local.zxy*4.74+1.51*haze.ywz,width*84.);
  vec4 g=eddy(rotateField*local*10.9+1.34*f.xyw,width*184.);
  vec4 fine=eddy(local.yzx*24.1+1.5*g.xyw,width*406.);
  float wr=.041*ed.y+.023*haze.x+.012*f.w+.0065*g.x+.0027*fine.z;
  float tube=dr+.21*s+wr;
  float ions=.84*ed.w+.75*haze.y+.49*f.z+.32*g.z+.19*fine.w;
  float thin=.009+width;
  vec3 a=vec3(tube,tube-.024-.018*ed.z,tube+.045+.021*haze.w);
  vec3 band=exp(-abs(a)/thin)*(.009/thin);
  float knot=bell((s-.092+.06*ed.x)/(.074+width))*bell((dr+.12*s+wr)/(.052+width));
  float widthK=bell((s+.18)/.48);
  float stems=dot(band,vec3(1.,.61,.32))*widthK;
  float tail=bell(tube/(.082+width))*widthK;
  float pulse=.71+.29*cos(1.71*age1+9.*dr);
  vec3 gas=vec3(3.3,2.01,1.24)*knot+vec3(1.56,2.11,3.42)*stems+.16*vec3(1.81,1.02,.9)*tail;
  return flare*pulse*exp2(3.64*ions)*gas;
}
// Invert the incoming branch at the radius of a magnetic loop, then
// reflect the ray about periapsis for the light from the far side.
// Near a tangency use the same RK4 table as the equatorial flow.
float inboundPhase(Orbit ray,float r){
  float maxAngle=ray.escapes?.5*(ray.end-ray.start):ray.end;
  float low=0.,high=min(2.38,maxAngle);
  float threshold=ray.b/r;
  for(int i=0;i<9;i++){
    float mid=.5*(low+high);
    if(geodesicQ(ray,mid)<threshold)low=mid;else high=mid;
  }
  float q0=geodesicQ(ray,low),q1=geodesicQ(ray,high);
  return mix(low,high,sat((threshold-q0)/max(.000001,q1-q0)));
}
vec3 arch(vec3 p,float age1,float angle,float j,float width){
  vec2 v=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xy;
  if(v.x<.59||p.z<-.24||p.z>.83)return vec3(0.);
  float a=atan(v.y,v.x);
  float phase=1.71*a+.19;
  float height=.536-1.45*phase*phase+.074*j;
  if(height<-.24)return vec3(0.);
  vec3 x=vec3(7.9*a-.18*age1,9.2*p.z,.069*age1+.31*j);
  vec4 f=eddy(x,width*10.);
  vec4 g=eddy(rotateField*x*2.27+1.52*f.yzw,width*26.);
  vec4 h=eddy(x.yzx*5.28+1.31*g.wyx,width*53.);
  vec4 s=eddy(rotateField*x*11.19+1.54*h.xyz,width*118.);
  float gap=p.z-height+.092*f.x+.048*g.y+.022*h.x+.013*s.w;
  float sheet=f.y+.74*g.z+.5*h.w+.32*s.x;
  float sheath=exp(-14.*abs(gap));
  vec3 d=vec3(gap,gap+.055+.038*g.x,gap-.031+.039*h.z);
  float spread=.008+width*1.27;
  vec3 lines=exp(-abs(d)/spread)*(.008/spread);
  float fil=dot(lines,vec3(1.,.65,.46));
  float limb=smoothstep(-.14,.06,height)*smoothstep(-.15,.09,p.z);
  float hot=bell((a+.19-.024*age1-.046*j)/.093);
  float clump=exp2(3.59*sheet);
  vec3 tint=mix(vec3(.135,.329,1.43),vec3(1.33,1.47,2.41),hot);
  vec3 fire=tint*(.13*sheath+.84*fil)*(.67+.64*hot);
  return limb*clump*fire*(.71+.29*cos(1.37*age1-17.*a));
}
vec3 flareLight(Orbit ray,vec3 cam,vec3 tangent,float beam,float warp){
  vec3 light=vec3(0.);
  float age1=age-FLARE_TIME;
  for(int i=0;i<3;i++){
    float j=float(i)-1.;
    float r=8.4+.52*j;
    float cut=r*inversesqrt(1.-2./r);
    if(ray.b>cut)continue;
    float t=inboundPhase(ray,r);
    float angle=-.434+age1*(.126-.011*j)+.045*j;
    vec3 near=cam*cos(t)+tangent*sin(t);
    float width=beam/r;
    vec3 glow=arch(near,age1,angle,j,width);
    if(ray.escapes){
      float b=ray.end-t;
      vec3 far=cam*cos(b)+tangent*sin(b);
      glow+=.64*arch(far,age1,angle,j,width+.38*warp);
    }
    light+=glow*(1.-smoothstep(.956,1.,ray.b/cut))*(1.-.58*abs(j));
  }
  return flare*light*1.34;
}
vec3 redshifted(vec3 d,float r,float h,float textureHeat){
  // Circular speed outside 6M with a continuous taper into the plunge.
  // h is the signed axial angular momentum of the back-traced ray.
  float shift=sqrt(max(.107,1.-3./r)/(1.-2./observerR))/max(.46,1.+h*inversesqrt(r*r*r));
  shift=clamp(shift,.36,1.71);
  float temp=clamp(shift*pow(6.4/r,.43)+.13*textureHeat,0.,1.48);
  vec3 gold=mix(vec3(.285,.021,.033),vec3(1.71,.311,.046),smoothstep(.25,.77,temp));
  gold=mix(gold,vec3(1.69,.86,.259),smoothstep(.78,1.22,temp));
  gold=mix(gold,vec3(1.23,1.34,1.39),smoothstep(1.17,1.52,temp));
  return gold*pow(shift,2.47);
}
// Trace primary and higher-order images of the corrugated bright layers
// on the same null orbit. Saturate path lengths at a grazing incidence.
vec3 sheets(Orbit ray,vec3 cam,vec3 tangent,float beam,float warp){
  float phase=mod(atan(-cam.z,tangent.z),PI);
  float h=ray.b*cross(cam,tangent).z;
  vec3 light=vec3(0.);
  for(int j=0;j<4;j++){
    float a=phase+float(j)*PI;
    if(a>=ray.end)break;
    float r=ray.b/max(.00001,geodesicQ(ray,a));
    if(r<3.13||r>73.)continue;
    vec3 p=cam*cos(a)+tangent*sin(a);
    float width=min(.63,beam/max(3.,r)+(j==0?0.:.53*warp));
    float hit=abs(tangent.z*cos(a)-cam.z*sin(a))*ray.b/r;
    vec3 tex=flowDetail(p,r,width);
    float w=log(r*.142857);
    float inside=smoothstep(3.3,6.02,r+.52*tex.y);
    float radial=exp(-max(w,0.)*2.36)*(1.-smoothstep(26.,72.,r));
    float broken=exp2(3.61*tex.x+1.67*tex.y)*(.21+1.13*tex.z);
    float hotRegion=bell((w-.44*tex.y+.09*tex.x)*1.8);
    broken*=.36+hotRegion;
    float side=inside*radial*(.21+.79*smoothstep(.005,.12,hit))/(.43+hit);
    vec3 fire=redshifted(p,r,h,tex.x);
    light+=fire*side*broken*.109;
    light+=vec3(.036,.107,.236)*side*tex.z*smoothstep(.17,.72,-tex.x)*(.42+hotRegion);
    if(flare>.0001)light+=outburst(p,r,width)*mix(1.,.37,float(j>0));
  }
  return light;
}
// Integrate emission through a volume above and below the midplane.
// Sample in polar angle along the geodesic. A path approaching b_crit
// naturally spends longer in the inner volume and forms multiple images.
vec3 envelope(Orbit ray,vec3 cam,vec3 tangent,float beam){
  float h=ray.b*cross(cam,tangent).z;
  float span=min(ray.end,6.28);
  float da=span/float(GAS_STEPS);
  vec3 sum=vec3(0.);
  for(int i=0;i<GAS_STEPS;i++){
    float a=(float(i)+.5)*da;
    float r=ray.b/max(.00001,geodesicQ(ray,a));
    if(r>57.||r<2.52)continue;
    vec3 p=cam*cos(a)+tangent*sin(a);
    float d=log(r/8.);
    float width=beam/max(r,3.);
    float flow=phaseTime*.143-d*1.68;
    vec2 xy=mat2(cos(flow),-sin(flow),sin(flow),cos(flow))*p.xy;
    vec3 loc=vec3(xy*2.46,d*3.7+p.z*3.84+.012*phaseTime);
    vec4 f=eddy(loc,width*8.);
    vec4 g=eddy(rotateField*loc*2.73+1.73*f.zxy,width*24.);
    float v=p.z+.137*f.w+.069*g.y;
    float thick=exp(-35.6*v*v);
    vec4 folds=eddy(rotateField*loc.zxy*6.1+g.xzy*1.34,focal>500.?width*63.:width*78.);
    float heat=1.15*f.x+.81*g.z+.72*g.w+.64*folds.x;
    float clumps=exp2(3.76*heat);
    float shell=exp(-abs(d)*1.91)*smoothstep(2.76,5.06,r)*(1.-smoothstep(28.,57.,r));
    float ds=min(6.,da*r*r/max(.05,ray.b));
    vec3 color=redshifted(p,r,h,heat);
    vec3 smoke=mix(vec3(.029,.025,.091),vec3(.216,.045,.014),thick);
    vec3 source=smoke*.009+color*thick*.0063;
    float boundary=bell((abs(v)-.314-.108*f.y-.021*g.w)*24.);
    source+=vec3(.0031,.0075,.018)*boundary*sat(.39-g.x+folds.y);
    sum+=source*shell*clumps*ds;

  }
  return sum;
}
