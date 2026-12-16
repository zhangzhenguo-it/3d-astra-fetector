varying vec3 line;
float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// A finite cloud in the rest frame of the eruption. Advance hot gas
// through a ragged rising front. Let the outer parcels turn opaque as
// the deeper layers cool. One optical integral for all viewing angles.
void main(){
  vec3 ray=normalize(line);
  float growth=event.x,hot=event.y,cool=event.z,dust=event.w;
  float height=.071+.436*growth;
  float expansion=smoothstep(.46,1.21,growth);
  float crest=1.+height;
  vec3 centre=vec3(.022*growth,.06*growth,crest-.13);
  float opening=smoothstep(.056,.67,growth);
  vec3 axes=vec3(.293+.173*opening+.61*expansion,.27+.17*opening+.38*expansion,.256+.26*growth);
  // Tight local bounds matter on the close limb shot.
  vec3 a=(eye-centre)/axes,b=ray/axes;
  float j=dot(a,b),k=dot(b,b);
  float disc=j*j-k*(dot(a,a)-1.);
  if(disc<=0.){gl_FragColor=vec4(0.);return;}
  float root=sqrt(disc),lo=max(0.,(-j-root)/k),hi=(-j+root)/k;
  float along=-dot(eye,ray),impact=length(eye+along*ray);
  if(impact<.995)hi=min(hi,along-sqrt(.995*.995-impact*impact));
  if(hi<=lo){gl_FragColor=vec4(0.);return;}
  float delta=(hi-lo)/float(PLUME_STEPS);
  float shift=.07+.86*noise(gl_FragCoord.xy);
  vec3 sum=vec3(0.);
  float transmission=1.;
  float t=age-95.;
  float head=1.+height*.84;
  float ageScale=smoothstep(0.,.83,growth);
  float veil=smoothstep(.51,1.14,growth);
  float lift=smoothstep(82.,99.,age)*(1.-smoothstep(207.,235.,age));
  float depth=.061+.106*smoothstep(0.,.71,growth)+height*.13;
  float spread=.099+.191*ageScale+.408*expansion;
  float opacityDust=dust*dust*dust;
  for(int i=0;i<PLUME_STEPS;i++){
    vec3 p=eye+ray*(lo+delta*(float(i)+shift));
    vec3 local=p-centre;
    float h=length(p)-1.;
    if(h<.012)continue;
    float taper=1.-smoothstep(.75,1.,length(local/axes));
    vec3 q=vec3(p.xy,p.z-head);
    vec2 drift=vec2(.058*sin(5.1*h-.063*t),.046*cos(8.8*h-.052*t));
    q.xy-=drift*ageScale+vec2(.047,.112)*growth;
    vec3 s=vec3(q.xy/spread,q.z/depth);
    float ridge=length(s.xy);
    float flare=exp(-2.56*abs(ridge-.64));
    s.z+=.39*flare*(1.-.54*expansion)-.32*s.x+.13*s.y;
    // Counter-rotating eddies around the rising core. Follow the material
    // instead of sliding a screen-aligned noise pattern through a cone.
    vec3 flow=vec3(s.x,s.y,s.z*.629);
    flow.xy+=.24*sin(s.z*2.37-.23*t)*vec2(s.y,-s.x);
    flow.z+=sin(4.45*s.x+.7*s.y+.076*t)*.21;
    flow.z-=.012*t;
    vec4 roll=eddy(.146*flow+vec3(.531,.258,.706));
    vec3 warped=flow+.64*roll.rgb;
    vec4 fold=eddy(warped.zxy*.347+vec3(.42,.0021*t,.1));
    vec3 curl=warped+.247*fold.bgr;
    vec4 fray=eddy(curl.yzx*.87-vec3(.24,.46,.003*t));
    float ridges=roll.a*.61+fold.r*.41+fold.a*.34+fray.a*.41;
    vec3 swept=s+.68*roll.rgb+.245*fold.gbr+.123*fray.rgb;
    float core=length(swept*vec3(.96,1.19,1.03));
    float arc=length((swept-vec3(-.57,.1,-.51))*vec3(1.33,1.51,1.08));
    float front=min(core,arc+.24);
    float neck=length(swept.xy)*1.73+.62*abs(swept.z+.86);
    float rim=min(front,mix(neck,2.,veil));
    // Both remaining octaves are bounded by ±0.5. Skip empty voxels
    // only when even their maximum contribution cannot affect density.
    if(rim-1.23*(ridges+.5*(.317+.224))>=1.31)continue;
    vec4 wisp=eddy((curl+.12*fray.rgb)*2.37);
    float lace=eddy((curl+.12*fray.rgb+.038*wisp.rgb)*6.29).a;
    ridges+=wisp.a*.317+lace*.224;
    if(rim-1.23*ridges>=1.31)continue;
    float density=(1.-smoothstep(.57,1.31,rim-1.23*ridges))*taper*smoothstep(.012,.112,h);
    float current=smoothstep(.123,.43,ridges+.16*roll.b);
    float shade=smoothstep(-.039,.26,ridges+.21*fold.a);
    float smoky=opacityDust*smoothstep(-.23,.24,q.z+.19+.111*roll.r);
    float crestLine=exp(-abs(rim-.81-.52*ridges)*10.);
    float edge=abs(fold.g+.46*fray.r+.19*wisp.a+.31*roll.b);
    float fracture=exp(-edge*23.);
    float plume=.13+2.12*shade*shade+.72*crestLine+1.26*fracture;
    float tau=plume*density*delta*lift*(1.92+7.87*smoky);
    float opacity=1.-exp(-tau);
    float shell=exp(-abs(rim-.79-.36*ridges)*7.6);
    float bottom=exp(-max(0.,h)*4.6);
    vec3 gas=mix(vec3(.57,.012,.004),vec3(3.19,.447,.046),current);
    gas+=vec3(3.1,1.33,.49)*(shell+.76*fracture)*current;
    gas*=(.43+1.23*hot)*(.51+1.43*bottom)*(.18+1.08*shade);
    float rimLight=exp(-abs(rim-.96-.39*ridges)*5.8)*(.27+current);
    vec3 ash=vec3(.033,.004,.0016)*(.21+current+bottom*3.);
    ash+=vec3(.52,.061,.011)*rimLight*(.09+.91*(1.-smoky));
    ash+=vec3(.72,.178,.031)*(.46+current)*fracture*bottom;
    vec3 colour=mix(gas,ash,clamp(cool*.71+smoky*.53,0.,1.));
    colour*=1.-.74*smoothstep(-.04,.38,roll.r+.38*fold.b+.46*fray.g)*smoothstep(.15,.51,h);
    sum+=transmission*opacity*colour;
    transmission*=1.-opacity;
    if(transmission<.005)break;
  }
  gl_FragColor=vec4(sum,1.-transmission);
}
