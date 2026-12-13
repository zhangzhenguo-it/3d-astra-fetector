// A moving, stratified atmosphere on the Jovian ellipsoid.
// Cassini ISS supplies the band structure, PJ07 the vertical columns and
// PIA23606 the distant turbulent wake. All follow the same wind field.
uniform sampler2D juno;
uniform sampler2D pj07;
uniform sampler2D jets;
uniform sampler2D motion;
uniform sampler2D jetsByLat;
uniform vec4 storm;
uniform float polarScale;
uniform vec2 extent;
uniform float speedScale;
uniform float transport;
const vec3 intensity=vec3(.247,.664,.089);

vec2 turn(vec2 p,float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c)*p;
}
float footprint(vec2 p){
  vec2 dx=dFdx(p),dy=dFdy(p);
  return .5*log2(max(1.,max(dot(dx,dx),dot(dy,dy))));
}
vec2 unpackFlow(vec4 data){
  return data.rg+data.ba/255.-.5;
}
vec2 sourceColumn(vec2 q){
  vec2 edge=abs(q)/extent;
  vec4 global=texture2D(jetsByLat,vec2(.5,storm.y+q.y*storm.w));
  float dx=-2.*unpackFlow(global).x*speedScale*transport;
  vec4 flow=texture2D(motion,.5+.5*q/extent);
  vec2 localFlow=unpackFlow(flow)*5.6;
  return q+mix(localFlow,vec2(dx,0.),smoothstep(.844,1.,max(edge.x,edge.y)));
}

// Pigment index, integrated opacity variation, local condensation.
const vec2 resolutionPJ=vec2(3584.,2688.);
const vec2 swath=vec2(7.32/32.,4.42/24.);
vec2 instrument(vec2 p){
  return .5+swath*p;
}
float coverage(vec2 s){
  // The off-axis scans see farthest into the wake. Feather before any
  // ray can reach the unobserved corners of the swath.
  float side=smoothstep(-1.7,-.28,s.x);
  float limbs=1.-smoothstep(1.034,1.29,s.x-.064*s.y);
  float south=1.-smoothstep(1.41,1.91,-s.y+.37*max(0.,s.x+.13));
  float north=1.-smoothstep(1.09,1.54,s.y+.22*s.x);
  float wake=smoothstep(-1.92,-1.22,s.x);
  return wake*limbs*south*north*(1.-.28*side*smoothstep(1.13,1.47,length(s)));
}

// The upper deck is sheared against the deeper, ochre cloud field.
// Small convective structures evolve in material coordinates, so neither
// the noise nor the specular edges are glued to the camera.
vec2 upperFlow(vec2 p,float time){
  float r=length(p);
  float edge=smoothstep(.11,1.,r)*(1.-smoothstep(1.,1.69,r));
  vec2 s=turn(p,(-.008-.017*edge)*time);
  s.x+=.0072*time*sin(4.8*s.y+.37)*smoothstep(1.,1.85,r);
  return s;
}
vec2 filaments(vec2 p){
  // Wrap the fibres around the anticyclone. Outside it they follow the
  // azimuthal jets. The periods match at the longitude seam.
  float rr=dot(p,p);
  vec2 ribbon=turn(p,1.82*exp(-.92*rr));
  return (ribbon*storm.zw+storm.xy)+vec2(.132,0.);
}
vec3 belts(vec2 s,vec2 uv){
  vec3 photo=texture2D(atlas,uv,-.48).rgb;
  vec3 clump=texture2D(atlas,uv,2.28).rgb;
  vec3 band=texture2D(atlas,uv,4.2).rgb;
  photo+=.61*(photo-clump)+.22*(photo-band);
  photo=(photo-.68)*1.26+vec3(.573,.538,.513);
  photo=mix(vec3(dot(photo,intensity)),photo,.91);
  // Only use the plume trails to the west of the vortex from this pass.
  vec2 j=vec2(.802,.414)+s*vec2(.145,.221);
  float blend=smoothstep(.005,.19,j.x)*(1.-smoothstep(.572,.71,j.x))
    *smoothstep(.007,.257,j.y)*(1.-smoothstep(.67,.946,j.y));
  float lod=footprint(j*vec2(2793.,1156.));
  if(blend>0.){
    vec3 high=textureLod(juno,j,max(1.86,lod-.31)).rgb;
    vec3 mid=textureLod(juno,j,max(3.69,lod+.27)).rgb;
    vec3 broad=textureLod(juno,j,max(5.63,lod+1.3)).rgb;
    vec3 colour=high+.72*(high-mid)+.52*(high-broad);
    colour*=1.+.44*smoothstep(.45,1.,j.x)-.294*(j.y-.46);
    colour=(colour-.66)*1.08+vec3(.578,.547,.518);
    photo=mix(photo,colour,blend*.93);
  }
  return photo;
}

vec3 redClouds(vec3 observed){
  float pigment=clamp((observed.r-.091)*1.334,0.,1.);
  float density=observed.g-.5;
  float depth=observed.b-.5;
  vec3 ice=vec3(.678,.646,.603);
  vec3 red=mix(vec3(.826,.529,.318),vec3(.655,.347,.214),pigment);
  vec3 tint=mix(ice,red,smoothstep(.031,.771,pigment));
  // Low, cooler gaps between the buff streamers show the darker deck.
  float clefts=smoothstep(.112,.36,-density)*(1.-pigment);
  tint-=clefts*vec3(.087,.054,.013);
  tint+=density*vec3(.53,.49,.421)+depth*vec3(.204,.193,.173);
  return tint;
}

// Tangled, long-lived cloud banks underneath shorter-lived condensation.
// Advect the ice crystals relative to the deeper, slower ribbons.
float upperIce(vec2 uv,vec2 offset,float t){
  vec2 u=uv+offset;
  vec3 h=texture2D(jets,u*vec2(6.,4.)+vec2(.65+.006*t,.28),-.37).rgb-.5;
  vec3 f=texture2D(jets,(u+h.rg*.00053)*vec2(15.,9.)+vec2(.25,.04-t*.002),-.31).rgb-.5;
  float lift=dot(h,vec3(.45,.61,.18))+dot(f,vec3(.41,.25,.23));
  return smoothstep(.058,.459,lift);
}

// A ray starting at the cloud reference level, intersecting a shell a
// height h higher. Use the conjugate root for stable grazing intersections.
vec2 raySlope(vec3 dir,vec3 N,vec3 east,vec3 north){
  float h=.00137;
  float mu=max(.067,dot(N,dir));
  float distance=(2.*h+h*h)/(sqrt(mu*mu+2.*h+h*h)+mu);
  return distance*vec2(dot(dir,east),dot(dir,north))*vec2(7.85,12.46);
}

float condensate(vec2 p,float altitude,float lod,float phase){
  vec3 radiance=textureLod(pj07,instrument(p),lod).rgb;
  vec2 a=filaments(p);
  vec2 updraft=vec2(.0011,-.0006)*altitude;
  float eddy=textureLod(jets,(a+updraft)*vec2(8.,6.)+vec2(.46,.57),lod).g-.5;
  vec2 curl=vec2(eddy,-eddy)*.00039;
  float granule=textureLod(jets,(a+curl+updraft*.38)*vec2(18.,14.)+vec2(.31,.69+phase*.0031),lod+.53).b-.5;
  float water=dot(radiance.gb-.5,vec2(.69,.83))+.19*eddy+.21*granule;
  float ceiling=.367+water*.81+granule*.19;
  float fill=smoothstep(.047,.372,water)*smoothstep(-.138,.179,ceiling-altitude);
  return fill*(1.-.47*smoothstep(.23,.77,radiance.r));
}

// Integrate extinction and in-scattering over the upper cloud deck.
// Sunward samples attenuate the beams reaching the lower material.
vec3 atmospherePJ(vec3 base,vec2 s,vec2 eyeRay,vec2 sunRay,float sun,float view,float lod){
  #ifdef LIGHT_CLOUDS
    const int count=3;
  #else
    const int count=5;
  #endif
  const float layer=1./float(count);
  vec3 light=vec3(.98,.954,.91)*(.88+.12*sun);
  float path=layer/max(.43,view);
  vec2 p=upperFlow(s,transport);
  float attenuation=0.;
  vec3 glow=vec3(0.);
  float transmittance=1.;
  for(int k=0;k<count;k++){
    float z=1.-(float(k)+.5)*layer;
    float density=condensate(p+eyeRay*z,z,lod,transport);
    float shadowMass=condensate(p+sunRay*z,z,lod,transport);
    attenuation+=shadowMass*layer;
    float optical=exp(-1.04*density*path);
    float incoming=exp(-.97*attenuation/max(.34,sun));
    glow+=transmittance*(1.-optical)*light*(.25+.75*incoming);
    transmittance*=optical;
  }
  vec3 diffuse=base*(.39+.61*exp(-.83*attenuation/max(.32,sun)));
  return diffuse*transmittance+glow;
}

vec3 jovianClouds(vec2 st,vec3 N,vec3 V,vec3 L){
  float lat=(st.y-.5)*3.14159265;
  vec2 uv=vec2(st.x,.5+atan(polarScale*sin(lat),cos(lat))*.31830989);
  vec2 q=(uv-storm.xy)/storm.zw;
  vec2 s=sourceColumn(q);
  float mask=coverage(s);
  vec2 photoUv=s*storm.zw+storm.xy+vec2(.132,0.);
  vec3 colour=belts(s,photoUv);
  vec2 sensor=instrument(s);
  float lod=footprint(sensor*resolutionPJ);
  float visible=1.-smoothstep(3.8,7.35,lod);
  vec3 scan=texture2D(pj07,sensor,-.22).rgb;
  colour=mix(colour,redClouds(scan),mask);
  vec2 p=filaments(s);
  vec3 wide=texture2D(jets,p*vec2(4.,3.)+vec2(.07,.2),-.38).rgb-.5;
  p+=vec2(.0009,.0012)*wide.gr;
  vec3 banks=texture2D(jets,p*vec2(9.,6.)+vec2(.37,.47),-.32).rgb-.5;
  vec3 wisps=texture2D(jets,p*vec2(23.,15.)+vec2(.6,.129),-.33).rgb-.5;
  vec3 grain=texture2D(jets,p*vec2(46.,29.)+vec2(.12,.08),-.22).rgb-.5;
  float detail=dot(wide,vec3(.38,.24,.11))+dot(banks,vec3(.39,.45,.13))+
    dot(wisps,vec3(.31,.4,.16))+dot(grain,vec3(.24,.21,.11));
  float polar=1.-smoothstep(.326,.489,abs(uv.y-.5));
  colour+=polar*detail*mix(.192,.044,mask)*vec3(.947,1.,1.064);
  float sun=clamp(dot(N,L),0.,1.),view=clamp(dot(N,V),0.,1.);
  vec3 east=normalize(cross(axis,N)),north=cross(N,east);
  vec2 viewSlope=raySlope(V,N,east,north),sunSlope=raySlope(L,N,east,north);
  // Approximate the deformation gradient across a ray path at cloud-top
  // height, then shade it in the original material coordinates.
  vec2 eyeRay=sourceColumn(q+viewSlope)-s;
  vec2 sunRay=sourceColumn(q+sunSlope)-s;
  float veil=upperIce(p,eyeRay*storm.zw,transport);
  float occlusion=upperIce(p,sunRay*storm.zw,transport);
  float depth=polar*(1.-.84*mask)*visible;
  colour*=1.-depth*(.19-.061*sun)*occlusion;
  colour=mix(colour,vec3(.92,.9,.876),veil*depth*.239);
  float volumeWeight=mask*visible*smoothstep(.01,.23,sun);
  if(volumeWeight>.001){
    vec3 volume=atmospherePJ(colour,s,eyeRay,sunRay,sun,view,max(.23,lod-.19));
    colour=mix(colour,volume,volumeWeight);
  }
  // Cloud-top normals in kilometres relative to the actual sun direction.
  // Limit grazing relief to avoid the specular look of solid terrain.
  float h=dot(colour,intensity)+mix(.151,.021,mask)*detail+.081*mask*(scan.b-.5);
  vec3 x=dFdx(pos),y=dFdy(pos);
  vec3 tx=cross(y,N),ty=cross(N,x);
  float det=dot(x,tx);
  vec3 g=(dFdx(h)*tx+dFdy(h)*ty)*sign(det)/max(1.e-6,abs(det));
  float slope=dot(g,L)*polar;
  colour-=clamp(.36*slope,-.054,.063)*(.48+.52*(1.-sun));
  return clamp(colour,.055,1.06);
}
