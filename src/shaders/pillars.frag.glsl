// Independent dense heads and a much wider, optically thinner molecular
// bank. Their transfer functions join before integration, so foreground
// fingers occult the illuminated walls and dissolve into trailing dust.
layout(location=1) out highp vec4 surface;
varying vec2 q;
uniform highp sampler3D bank;
uniform float pixel;
const vec3 bankLow=vec3(-88.,-109.,-80.);
const vec3 bankSize=vec3(176.,160.,192.);
vec2 interval(vec3 lo,vec3 hi,vec3 inv){
  vec3 a=(lo-eye)*inv,b=(hi-eye)*inv;
  vec3 m=min(a,b),n=max(a,b);
  float t=max(0.,max(m.x,max(m.y,m.z)));
  float end=min(n.x,min(n.y,n.z));
  return t<end?vec2(t,end):vec2(1.e7,-1.);
}
float least(vec4 a){return min(min(a.x,a.y),min(a.z,a.w));}
float greatest(vec4 a){return max(max(a.x,a.y),max(a.z,a.w));}
void main(){
  gl_FragColor=vec4(0.);
  surface=vec4(.5,0.,0.,0.);
  vec3 ray=toRay(q);
  vec3 inv=1./mix(min(ray,vec3(-1.e-7)),max(ray,vec3(1.e-7)),step(vec3(0.),ray));
  vec2 p1=interval(vec3(-25.,-30.,-29.75),vec3(6.5,48.9,-3.),inv);
  vec2 p2=interval(vec3(-24.,-14.,-8.),vec3(7.5,21.,14.5),inv);
  vec2 p3=interval(vec3(-12.,-30.9,9.),vec3(17.,39.,38.),inv);
  vec2 p4=interval(vec3(2.,-3.,43.),vec3(24.8,27.,64.8),inv);
  vec2 skirt=interval(bankLow,vec3(88.,24.,112.),inv);
  vec4 enter=vec4(p1.x,p2.x,p3.x,p4.x);
  vec4 leave=vec4(p1.y,p2.y,p3.y,p4.y);
  float t=min(least(enter),skirt.x),end=max(greatest(leave),skirt.y);
  if(t>=end)return;
  vec3 light=vec3(0.);
  float through=1.,depth=0.,samples=0.,lit=0.,haze=0.;
  float nearCore=1.-smoothstep(.5,5.,distance(eye,proto));
  float enclosing=smoothstep(.0,.37,inside);
  float illume=.06+.94*infrared;
  float close=innerView();
  float resolve=smoothstep(.48,5.,focal/max(range,1.));
  vec3 tint=mix(vec3(1.41,.536,.081),vec3(.92,.751,.432),infrared);
  vec3 plasma=mix(vec3(.057,.623,.936),vec3(.105,.318,.836),infrared);
  vec3 ash=mix(vec3(.011,.0035,.007),vec3(.031,.009,.006),infrared);
  vec3 umber=mix(vec3(.119,.025,.013),vec3(.37,.116,.023),infrared);
  float lastStep=0.;
  for(int i=0;i<288;i++){
    if(t>=end||through<.007)break;
    vec4 front=mix(enter,vec4(1.e7),lessThan(leave,vec4(t)));
    float nextHead=least(front);
    bool dense=t>=nextHead;
    bool diffuse=t>=skirt.x&&t<skirt.y;
    float next=min(dense?1.e7:nextHead,t<skirt.x?skirt.x:1.e7);
    if(!dense&&!diffuse){t=next;continue;}
    vec3 p=eye+ray*t;
    vec2 head=dense?shape(p):vec2(32.,0.);
    vec2 cloudlet=vec2(32.,0.);
    if(diffuse){
      vec2 raw=textureLod(bank,(p-bankLow)/bankSize,0.).rg;
      cloudlet=vec2((255.*raw.r-88.)/7.5,raw.g);
    }
    // The reference is closed for printing. Drop its underside inside
    // the extended cloud, including the low front half of the left pillar.
    float cap=1.-smoothstep(-20.,7.,p.y);
    float lower=1.-smoothstep(-6.,8.,p.y);
    float lip=smoothstep(-8.,-3.,p.z)*(1.-smoothstep(10.,15.,p.z));
    // The edge-on southern curtain is much thinner than the other two
    // pillars. Keep its dark wind shadow beneath the ionised skin.
    float curtain=smoothstep(40.,49.,p.z)*smoothstep(-3.,10.,p.y);
    head.x+=cap*1.57+lip*lower*3.48-.318*curtain;
    float fraction=sat(.5+.29*(head.x-cloudlet.x));
    vec2 shapeUV=mix(head,cloudlet,fraction);
    float d=shapeUV.x-1.72*fraction*(1.-fraction);
    float fall=1.+fraction*1.13+cap*.69;
    // A close pass can put the eye inside the volume. All rays then
    // share their first sample. Blend to the empty-space stride before
    // skipping it, keeping both the radiance and the next sample stable.
    float limit=mix(1.63,2.61-.62*fraction,smoothstep(.022,.14,shapeUV.y));
    float coarse=max(.44,(d-.84*fall)*.78);
    float empty=smoothstep(limit-.71,limit,d/fall);
    if(empty>=1.){
      lastStep=min(coarse,next-t);
      t+=lastStep;
      continue;
    }
    // Cold gas is stretched along the radiation field. Warp the channels
    // before adding fine erosion; an isotropic bump on the STL reads as
    // a solid, especially when the two left clouds separate.
    vec3 wind=normalize(cluster-p);
    vec3 tr=shadowSpace(p);
    float footprint=min(1.4,t*pixel);
    float level=clamp(log2(max(1.,footprint*4.2)),0.,4.);
    float spread=smoothstep(.21,1.,fraction);
    vec4 v=textureLod(stir,tumble*tr*.049,.5*level);
    vec3 ripple=tr+2.43*(v.zxy-.5);
    vec4 g=textureLod(stir,tumble*ripple*.193,.9*level);
    vec3 fine=ripple+.56*(g.yzx-.5);
    vec4 f=vec4(.5);
    if(fraction<.999)f=textureLod(stir,tumble*fine*.687,level);
    f=mix(f,.57*g.zyxw+.43*v.wxyz,spread);
    float variance=.42+.58*smoothstep(.67,4.1,distance(p,vec3(9.4,33.4,15.6)));
    float fold=(v.r-.5)*1.76+(g.r-.5)*.71+(f.g-.5)*.29;
    float channel=.33*(v.w-.5)+.44*(g.a-.5)+.23*(f.a-.5);
    float rho=d+fall*variance*(1.-.41*curtain)*(fold-.72*channel);
    float radius=abs(rho);
    float local=radius/fall;
    float stride=fall*min(2.86,max(.094+.28*min(.68,footprint/fall),.053+local*mix(.412,.643,smoothstep(.21,1.47,local))));
    stride=mix(stride,fall*min(3.7,.317+.56*local),spread);
    // Discrete sampling must not draw a lid at the entrance of a new
    // volume or over-integrate the first cell when the ray starts inside.
    // Beyond the summit, a sightline may still cross several translucent
    // tails. On that long final stretch progressively widen the footprint.
    stride*=1.+.82*smoothstep(114.,188.,float(i));
    stride=min(mix(stride,coarse,empty),max(.001,next-t));
    float lengthStep=.5*(stride+min(lastStep,stride*1.9))*(1.-empty);
    lastStep=stride;
    // At the infrared transition the lens crosses the emitting skin.
    // Give the nearest few cells a finite focal depth. A single cell
    // at the eye must never light the entire sensor in one exposure.
    lengthStep*=1.-.96*enclosing*(1.-smoothstep(.09,1.04,t));
    // Feather the bank using a three-dimensional optical taper. At the
    // remote rim it resolves into detached, translucent streaks.
    float side=length(vec3(p.x*.0136,min(0.,p.y+9.)*.015,(p.z-16.)*.0116));
    float edge=1.-smoothstep(.28,1.13,side+.27*(g.b-.5)+.16*(f.w-.5));
    float mist=mix(1.,sq(edge)*(.31+.72*smoothstep(-46.,7.,p.y)),fraction);
    float ob=sat(shapeUV.y*(.77+.51*g.g));
    float exposure=.106+.894*ob;
    float sheets=clamp(.31+1.55*v.g+.97*channel+.56*(f.x-.5),.08,2.1);
    float den=1.-smoothstep(-1.08,.46,rho/fall+.071-.35*channel);
    float mass=den*sheets*mist*mix(1.49,.36,infrared)*mix(1.,.235,fraction);
    mass*=1.+1.54*curtain*(1.-.67*infrared);
    // A narrow evacuated path on each side of the buried jet source.
    // It is less opaque in the infrared but still hides the nozzle.
    vec3 relative=p-engine;
    float zJet=dot(relative,axis);
    vec3 offset=relative-axis*zJet;
    float bore=exp(-dot(offset,offset)/sq(.21+.153*abs(zJet))-sq(zJet*.227));
    mass*=1.-bore*(.43+.49*infrared);
    float absorb=1.-exp(-mass*lengthStep);
    float shade=exposure*(.23+1.13*v.y)*(.64+.81*g.b)*(1.+.92*channel);
    float back=1.-smoothstep(-17.,29.,p.z);
    vec3 color=ash*(.4+.84*g.b)+umber*shade*(.57+.58*den);
    color+=vec3(.029,.028,.052)*back*(.28+.72*f.y)*(.48+.52*ob)*(1.-infrared);
    color*=1.-.53*curtain*(1.-infrared);
    color+=vec3(.066,.015,.004)*fraction*(.27+.83*g.r)*(.54+.75*ob);
    vec3 radiation=vec3(0.);
    float limb=0.;
    if(local<2.65&&ob>.002){
      // A thin amber dissociation front, then a broader, cooler layer
      // of ionised gas. Keep each line's integrated energy at distance.
      float width=fall*(.091+.047*g.w+.146*spread)+.49*footprint;
      // The thin warm front straddles the density transition. Keep its
      // projected energy at grazing angles as the ray stride increases.
      width=sqrt(sq(width)+.109*sq(lengthStep));
      limb=gauss((rho+.027*fall)/width)*(.137*fall/width);
      float outflow=gauss((rho/fall-.43)*1.18)*smoothstep(-.4,.25,rho/fall);
      vec4 wisps=vec4(.5);
      if(fraction<.999)wisps=textureLod(stir,tumble*(fine*vec3(.754,.361,.841)-wind*age*.027),level);
      wisps=mix(wisps,g.xzwy,spread);
      float escape=outflow*ob*(.21+1.14*wisps.w)*(.26+.97*g.a);
      float striae=.11+sq(sat(.27+channel+wisps.g*.93))*1.13;
      float litSkin=(.19+1.12*g.w)*(.49+f.x)*(.33+1.25*ob);
      float shoulder=gauss((rho/fall+.46)*2.1);
      radiation=plasma*escape*striae*mix(.075,.121,infrared);
      radiation+=tint*limb*ob*litSkin*mix(1.02,.68,infrared);
      radiation+=amber*shoulder*ob*(.057+.038*infrared);
      radiation*=mist*(.085+.915*resolve)*(1.-.42*curtain)/fall;
      haze+=through*lengthStep*escape*mist*(.368+.21*infrared)/fall;
    }
    // Each embedded source cuts a different cavity. Its lit walls stay
    // in place as the camera passes behind the finger.
    if(p.y>15.){
      float elevate=smoothstep(15.,19.,p.y);
      float a=dot(p-proto,p-proto),b=dot(p-newborn,p-newborn),c=dot(p-engine,p-engine);
      float pocket=(1.-smoothstep(.045,3.61,b))*(.94-.16*g.a);
      float buried=(1.-smoothstep(.45,6.,a))*infrared;
      radiation*=1.-.99*pocket-.8*buried;
      color*=1.-.66*pocket-.43*buried;
      float core=.191*illume/(.056+a);
      vec3 heated=vec3(1.04,.029+.046*g.y,.012)*core;
      heated+=vec3(1.,.259,.074)*(.159/(.15+b)+.18*illume/(.38+c));
      heated*=elevate*(.15+.85*f.r)*(.41+1.18*g.r);
      color+=heated*(.77+.37*nearCore);
      radiation+=heated*den*.081;
      radiation+=vec3(.41,.091,.017)*den*infrared*bore*(1.-bore)*(.21+.72*f.b);
    }
    light+=through*(radiation*lengthStep+absorb*color);
    float weight=sq(through)*(absorb+lengthStep*(.83*limb+.017*ob)*mist);
    samples+=weight;
    depth+=weight*(t-range);
    lit+=weight*ob;
    through*=1.-absorb;
    t+=stride;
  }
  float z=sat(.5+depth/(max(samples,.00001)*384.));
  surface=vec4(floor(z*depthSteps)/depthSteps,fract(z*depthSteps),sat(lit/max(.00001,samples)),sat(haze));
  float distant=(1.-close)*(.21+.23*(1.-resolve));
  vec3 dust=vec3(.108,.072,.101)*(1.-through);
  gl_FragColor=vec4(mix(light,dust,distant),(1.-through)*(1.-distant*.48));
}
