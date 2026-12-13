// Surface shader for the group portrait. A globe may span only a few dozen
// pixels. Filter by the actual footprint and retain broad albedo differences.
varying vec2 coord;
varying vec3 normalV;
varying vec3 pos;
uniform sampler2D atlas;
uniform vec3 sunlight;
uniform vec3 axis;
uniform vec3 haze;
uniform float density;
uniform float polarRatio;
uniform float sizeOverRange;
uniform vec3 blocker;
uniform float blockerRadius;
uniform float gain;
uniform float time;
uniform float resolve;
#if defined(TOPO) || defined(MAPPED)
uniform sampler2D relief;
#endif
#ifdef TERRAN
uniform sampler2D vapour;
uniform sampler2D oceans;
uniform sampler2D lights;
#endif
#ifdef SATURN
uniform sampler2D rings;
#endif
#ifdef JUPITER
uniform sampler2D pj07;
uniform vec4 storm;
#endif
#if defined(SATURN) || defined(NEPTUNE) || defined(URANUS)
uniform sampler2D weather;
// Sweep narrow, intermittent cloud streaks along parallels. Test the
// angular pixel footprint before adding structure near the limb.
vec2 stormDeck(vec3 n){
  float lat=dot(n,axis);
  float frequency=fwidth(lat);
  float longitude=coord.x+time*.0018*sin(lat*17.);
  vec2 flow=vec2(cos(6.2831853*longitude),sin(6.2831853*longitude));
  vec2 q=vec2(2.53*flow.x,lat*12.+flow.y*.65);
  float bank=texture2D(weather,(q+31.5)/256.).r-.5;
  vec2 p=vec2(10.*flow.y,lat*68.+bank*.69+flow.x*1.17);
  float wind=texture2D(weather,(p+18.5)/256.,.2).r-.5;
  float fine=texture2D(weather,(p*2.+65.5)/256.,.26).r-.5;
  float jet=sin(lat*38.+2.*bank)+.61*cos(lat*67.+bank*1.1);
  float cloud=smoothstep(.17,.54,bank*.56+wind*.78+fine*.47);
  return vec2(jet+.38*wind,cloud)*(1.-smoothstep(.023,.118,frequency));
}
#endif
const vec3 weights=vec3(.237,.677,.086);

vec3 surface(vec2 uv,float amount){
  vec3 fine=texture2D(atlas,uv,-.45).rgb;
  vec3 body=texture2D(atlas,uv,1.67).rgb;
  return clamp(fine+amount*(fine-body),.015,1.);
}

#ifdef JUPITER
vec3 cloudBelts(){
  float phi=(coord.y-.5)*3.14159265;
  vec2 uv=vec2(coord.x,.5+atan(polarRatio*sin(phi),cos(phi))*.31830989);
  vec2 q=(uv-storm.xy)/storm.zw;
  // At this scale the jets are subpixel, but a tiny drift along each band
  // keeps the edge of the storm moving relative to the surrounding clouds.
  float r=dot(q,q);
  uv.x+=time*.00044*(.8*sin(59.*uv.y)+.31*sin(163.*uv.y))*smoothstep(.9,4.,r);
  vec3 belt=surface(uv,.74);
  belt=(belt-.66)*1.34+vec3(.604,.569,.532);
  float angle=-time*(.021+.048*smoothstep(.09,1.,r))*(1.-smoothstep(1.,2.34,r));
  float s=sin(angle),c=cos(angle);
  vec2 scan=.5+mat2(c,s,-s,c)*q*vec2(7.32/32.,4.42/24.);
  vec3 cloud=texture2D(pj07,scan,-.39).rgb;
  float pigment=smoothstep(.12,.71,cloud.r);
  vec3 spot=mix(vec3(.717,.668,.614),vec3(.787,.373,.18),pigment);
  spot+=(cloud.g-.5)*vec3(.62,.58,.53)+(cloud.b-.5)*.236;
  return clamp(mix(belt,spot,1.-smoothstep(.96,2.47,r)),.095,1.);
}
#endif

#ifdef TERRAN
// Intersect the sight line and the incident ray with the cloud deck
// independently. The offset is relative to the local east/north basis.
vec2 layerOffset(vec3 ray,vec3 east,vec3 north,vec3 n){
  float mu=max(.045,dot(ray,n));
  float height=.0062;
  float distance=2.*height/(mu+sqrt(mu*mu+2.*height));
  return distance*vec2(dot(ray,east),dot(ray,north))*vec2(.159155,.31831);
}
vec3 home(vec3 n,vec3 L,vec3 V,float mu,float view){
  vec3 east=normalize(cross(axis,n)),north=cross(n,east);
  vec2 uv=coord;
  vec2 wind=vec2(.00083*time,0.);
  vec2 sky=uv+wind+layerOffset(V,east,north,n);
  vec2 casting=uv+wind+layerOffset(L,east,north,n);
  float vapourMask=texture2D(vapour,sky,-.53).r;
  float cloud=smoothstep(.065,.876,vapourMask);
  float shadow=texture2D(vapour,casting).r;
  float water=texture2D(oceans,uv,-.33).r;
  vec3 land=pow(surface(uv,.63),vec3(2.05))*vec3(.96,.956,.73);
  vec3 sea=vec3(.002,.019,.064)+vec3(.002,.028,.073)*land.b;
  float sun=max(0.,dot(reflect(-L,n),V));
  sea+=vec3(.92,.812,.667)*(.72*pow(sun,113.)+.19*pow(sun,15.));
  vec3 ground=mix(land,sea,water)*(1.-.68*shadow);
  vec3 cloudTop=vec3(.777,.84,.926)*(.74+.39*vapourMask);
  float dusk=1.-smoothstep(-.24,.087,mu);
  vec3 city=texture2D(lights,uv,-.45).rgb;
  float night=pow(max(.0,city.r-.026),1.42);
  vec3 amber=vec3(1.,.52,.212)*night*(1.-.85*cloud);
  vec3 light=mix(vec3(1.,.43,.16),vec3(1.,.988,.97),smoothstep(-.038,.25,mu));
  vec3 daylight=mix(ground,cloudTop,cloud)*light*1.07*pow(max(0.,mu+.034),.97);
  vec3 scatter=vec3(.006,.069,.231)*(.114+1.13*pow(1.-view,2.46));
  scatter+=vec3(.328,.156,.058)*exp(-abs(mu)*14.)*pow(1.-view,2.);
  return daylight+scatter*(1.-dusk)+dusk*(1.28*amber+vec3(.00065,.002,.006));
}
#endif

void main(){
  vec3 n=normalize(normalV);
  vec3 V=normalize(-pos);
  // Invert the surface-normal field of the oblate spheroid. The same
  // equatorial plane and pole govern the silhouette and the cast shadow.
  vec3 point=n-axis*((1.-polarRatio*polarRatio)*dot(n,axis));
  point*=inversesqrt(max(.001,dot(n,point)));
  vec3 L=normalize(sunlight-sizeOverRange*point);
  float view=clamp(dot(n,V),0.,1.);
  float mu=clamp(dot(n,L),-1.,1.);
  float edge=1.-view;
  float lit=smoothstep(-.174,.23,mu);
  float direct=1.;
  #ifdef SATURN
    float denom=dot(L,axis);
    float t=-dot(point,axis)/(denom>=0.?max(denom,.001):min(denom,-.001));
    float x=(length(point+t*L)-1.12)/1.20;
    float absorption=texture2D(rings,vec2(clamp(x,.0,1.),.5),.26).a;
    float penumbra=smoothstep(.0,.023,abs(denom));
    direct=1.-step(.0,t)*step(.0,x)*step(x,1.)*absorption*.885*penumbra;
  #endif
  if(blockerRadius>0.){
    vec3 occluder=blocker-point;
    float distanceToAxis=length(cross(occluder,L));
    float depth=dot(occluder,L);
    float pen=.013*max(.0,depth)+.65*fwidth(distanceToAxis)+.003;
    float visible=smoothstep(blockerRadius-pen,blockerRadius+pen,distanceToAxis);
    if(depth>.0)direct*=.024+.976*visible;
  }
  #ifdef TERRAN
    vec3 col=home(n,L,V,mu,view);
  #else
    #ifdef JUPITER
      vec3 base=cloudBelts();
    #else
      vec3 base=surface(coord,.53);
    #endif
    #if defined(SATURN) || defined(NEPTUNE) || defined(URANUS)
      vec2 air=stormDeck(n);
    #endif
    #ifdef SATURN
      base=(base-.74)*1.37+vec3(.619,.616,.641);
      base*=1.-.172*smoothstep(.61,.95,abs(dot(n,axis)));
      base*=1.+.034*air.x+.066*air.y;
    #elif defined(URANUS)
      float cap=smoothstep(.47,.91,dot(n,axis));
      base=mix(base*vec3(.654,.861,.912),vec3(.742,.829,.846),cap*.84);
      base*=1.+.017*air.x+.066*air.y;
    #elif defined(NEPTUNE)
      base=mix(base,vec3(dot(base,weights)),.32)*vec3(.68,.98,1.);
      base+=vec3(.044,.086,.064);
      base*=1.+.024*air.x;
      base+=vec3(.31,.26,.22)*air.y;
    #elif defined(VENUS)
      base=pow(base,vec3(1.04,1.10,1.12))*vec3(.876,.88,.974);
    #elif defined(TITAN)
      base=base*vec3(.81,.754,.697)+vec3(.03,.038,.062);
    #elif defined(MARS)
      base=mix(base,vec3(dot(base,weights)),.209)*vec3(.968,.974,.97);
    #elif defined(ARROKOTH)
      base*=vec3(.93,.635,.491);
    #endif
    vec3 albedo=pow(max(base,vec3(.018)),vec3(2.1));
    float incidence=mu;
    #ifdef TOPO
      vec3 east=normalize(cross(axis,n)),north=cross(n,east);
      vec2 slope=texture2D(relief,coord,-.5).rg*2.-1.00392;
      vec3 normal=normalize(n+1.18*(slope.x*east+slope.y*north));
      incidence=dot(normal,L);
    #elif defined(MAPPED)
      // The shape scan has an unwrapped UV atlas, not a longitude grid.
      vec3 p1=dFdx(pos),p2=dFdy(pos);
      vec2 t1=dFdx(coord),t2=dFdy(coord);
      vec3 tangent=normalize(p1*t2.y-p2*t1.y);
      vec3 bitangent=normalize(p2*t1.x-p1*t2.x);
      vec3 slope=texture2D(relief,coord).xyz*2.-1.;
      vec3 normal=normalize(mat3(tangent,bitangent,n)*slope);
      incidence=dot(normal,L);
    #endif
    #ifdef GAS
      // Local slopes in units of planet radius, independent of screen size.
      float height=dot(base,weights);
      vec3 px=dFdx(point),py=dFdy(point);
      vec3 tx=cross(py,n),ty=cross(n,px);
      float det=dot(px,tx);
      vec3 gradient=(dFdx(height)*tx+dFdy(height)*ty)*sign(det)/max(1.e-8,abs(det));
      float slope=dot(gradient,L);
      incidence-=clamp(slope*.0052,-.076,.076)*resolve;
      // Limb darkening through a deep cloud deck. At low incidence a
      // longer path through the haze cuts the outgoing radiance too.
      #ifdef JUPITER
        float diff=pow(max(0.,incidence+.021),.98)*(.48+.52*pow(view,.74));
      #else
        float diff=pow(max(0.,incidence+.017),1.33)*(.29+.71*pow(view,.92));
      #endif
      vec3 reflected=albedo*(.017+.027*view)*lit;
    #else
      float directRay=max(.0,incidence);
      float diff=mix(directRay,1.72*directRay/(directRay+view+.236),.51);
      vec3 reflected=albedo*vec3(.071,.055,.04)*lit;
    #endif
    float terminator=smoothstep(-.059,.05,mu);
    vec3 key=vec3(1.036,.99,.948)*(diff*terminator*albedo+reflected);
    vec3 col=(key*direct+albedo*vec3(.0032,.0057,.011))*gain;
    #ifdef SATURN
      // Diffuse return from the illuminated belt of ice, strongest at
      // mid-latitudes on the hemisphere facing the same side of the rings.
      float lat=dot(axis,n);
      float ringLight=smoothstep(-.08,.29,lat*sign(dot(axis,L)))*(1.-smoothstep(.41,.96,abs(lat)));
      col+=albedo*vec3(.094,.084,.073)*ringLight*(1.-.85*lit);
    #endif
  #endif
  // Forward scattering is strongest on the sunward limb. Preserve the dark
  // hemisphere even as the two sides fall into the same pixel on departure.
  float grazing=pow(edge,3.44);
  float scatter=density*(.18*grazing+.56*pow(edge,11.))*(.021+lit)*direct;
  col+=haze*(scatter+.011*density*lit*direct);
  col+=vec3(.00041,.0008,.00167);
  gl_FragColor=vec4(col,1.);
}
