varying vec2 coord;
varying vec3 pos;
varying vec3 normalV;
varying vec3 local;
uniform sampler2D atlas;
uniform sampler2D relief;
uniform sampler2D ring;
uniform vec3 sunlight;
uniform vec3 haze;
uniform vec3 axis;
uniform float atmo;
uniform float gain;
uniform float epoch;
uniform float fade;
uniform float bump;
uniform vec3 shadow;
uniform float shadowR;
#ifdef TERRAN
uniform sampler2D lights;
uniform sampler2D oceans;
uniform sampler2D vapour;
#endif

#ifdef GAS
uniform sampler2D currents;
float eddy(vec2 p){
  vec2 f=fract(p);
  return texture2D(currents,(floor(p)+f*f*(3.-2.*f)+.5)/256.,-1.).r-.5;
}
// Trace the wind on the sphere, so that streamlines close around the seam.
// Large-scale markings still come from the individual observation maps.
vec3 clouds(vec3 base,vec3 globe){
  float lat=globe.y;
  float time=epoch*.023;
  float zonal=dot(globe.xz,vec2(.83,.56));
  float crosswind=dot(globe.xz,vec2(-.56,.83));
  vec2 p=vec2(zonal*7.+time,lat*30.);
  float billow=eddy(p+crosswind*1.74);
  p+=.76*vec2(eddy(p*1.47),billow);
  float ridge=eddy(p*2.67+time*.81);
  float curl=eddy(p*5.23+.94*ridge+1.67*billow-time*.56);
  float strand=eddy(p*vec2(11.46,13.46)+1.28*curl+ridge*1.55);
  float fine=eddy(p*vec2(26.3,32.7)+3.36*strand+2.3*ridge+time);
  float swirls=billow+.72*ridge+.54*curl+.33*strand+.2*fine;
  float v=lat+.013*swirls;
  float bands=eddy(vec2(v*34.,27.))-eddy(vec2(v*77.,13.))*.46;
  float silver=smoothstep(.44,.881,swirls+strand*.67+fine*.44);
  #if defined(RINGED)
    // Cloud lanes, alternating jets and a subdued vortex at the pole.
    float jets=eddy(vec2(v*65.,19.))*.054+eddy(vec2(v*172.,61.))*.028;
    base*=vec3(1.013,1.,.986)*(.969+bands*.102+jets+.041*swirls);
    base+=vec3(.031,.034,.041)*silver;
    base+=vec3(.026,.014,-.019)*smoothstep(.08,.24,abs(v));
    float polar=length(globe.xz);
    float angle=atan(globe.x,globe.z);
    float hex=polar*cos(mod(angle+.523599,1.047197)-.523599)+.004*swirls;
    float cap=(1.-smoothstep(.202,.234,hex))*step(.0,lat);
    base=mix(base,base*vec3(.78,.85,.92),cap);
    base*=1.-.14*cap*(1.-smoothstep(.0,.046,polar));
  #elif defined(BODY_NEPTUNE)
    float white=smoothstep(.642,1.084,swirls+fine*.39+.34*curl);
    float jets=exp(-abs(abs(v)-.412)*7.7)+.66*exp(-abs(v+.703)*26.);
    base*=.97+bands*.127+(.088+jets*.037)*swirls+.031*strand;
    base+=vec3(.14,.17,.217)*white*(.14+.86*jets);
    base+=vec3(.031,.043,.066)*silver*jets;
  #elif defined(URANIAN)
    float winter=smoothstep(.41,.87,v);
    base*=vec3(.953,.985,.984)*(.998+.037*bands+.029*swirls);
    base=mix(base,vec3(.83,.901,.86),.38*winter);
    base+=vec3(.022,.035,.036)*silver*(1.-winter);
  #elif defined(BODY_TITAN)
    base*=1.+.019*swirls+.012*bands;
    base*=1.-.162*smoothstep(.53,.923,v);
    base+=vec3(.022,.012,.004)*silver;
  #elif defined(BODY_VENUS)
    base*=1.+.067*swirls+.018*strand;
    base+=vec3(.041,.039,.023)*silver;
  #endif
  return max(base,vec3(.0));
}
#endif
#ifdef BODY_JUPITER
  #include <jovian>
#endif

// Differentiate in view space so that small-scale relief follows the actual terminator.
vec3 reliefNormal(vec3 p,vec3 N,float h){
  vec3 px=dFdx(p),py=dFdy(p);
  vec3 r1=cross(py,N),r2=cross(N,px);
  float det=dot(px,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(N-g/max(abs(det),1.e-10));
}

#if defined(MAPPED) || defined(TOPO)
vec3 tangentNormal(vec3 p,vec3 N){
  vec3 q1=dFdx(p),q2=dFdy(p);
  vec2 st1=dFdx(coord),st2=dFdy(coord);
  vec3 T=normalize(q1*st2.t-q2*st1.t);
  vec3 B=normalize(-q1*st2.s+q2*st1.s);
  vec3 map=texture2D(relief,coord).xyz*2.-1.;
  #ifdef TOPO
    map.xy-=vec2(.00392);
    map.z=sqrt(max(.005,1.-dot(map.xy,map.xy)));
    #ifdef MARS
      return normalize(mat3(T,B,N)*vec3(map.xy*.816,map.z));
    #else
      return normalize(mat3(T,B,N)*vec3(map.xy*1.12,map.z));
    #endif
  #else
    return normalize(mat3(T,B,N)*vec3(map.xy*bump,map.z));
  #endif
}
#endif

void main(){
  vec3 N=normalize(normalV);
  vec3 V=normalize(-pos);
  vec3 L=normalize(sunlight);
  float nl=clamp(dot(N,L),-1.,1.);
  float nv=clamp(dot(N,V),0.,1.);
  float rim=pow(1.-nv,3.);
  vec2 uv=coord;
  #if defined(GAS) && !defined(BODY_JUPITER)
    uv.x+=.0009*sin(uv.y*98.+epoch*.28)+.00031*cos(uv.y*302.-epoch*.32);
  #endif
  #ifdef BODY_JUPITER
    vec3 albedo=jovianClouds(uv,N,V,L);
  #else
    vec3 albedo=texture2D(atlas,uv).rgb;
  #endif
  #ifdef BODY_VENUS
    float w=texture2D(atlas,fract(uv*5.37+albedo.b*.381)).g;
    albedo*=.86+w*.214;
    albedo=pow(albedo,vec3(1.11,1.18,1.39));
  #endif
  #ifdef BODY_TITAN
    albedo*=vec3(1.12,.896,.83);
    albedo+=vec3(.071,.043,.018)*sin(uv.y*9.3);
  #endif
  #if defined(GAS) && !defined(BODY_JUPITER)
    albedo=clouds(albedo,normalize(local));
  #endif
  #ifdef BODY_ARROKOTH
    albedo*=vec3(.93,.635,.491);
  #endif
  #ifdef BODY_TRITON
    float frost=smoothstep(.31,.39,abs(uv.x-.48))+smoothstep(.53,.78,uv.y);
    vec3 ice=texture2D(atlas,vec2(.51,.31)+vec2(.143,.11)*sin(uv*21.)).rgb;
    albedo=mix(albedo,ice*.79,clamp(frost,0.,1.));
  #endif
  vec3 col;
  #ifdef TERRAN
    float sea=texture2D(oceans,uv).r;
    vec2 cuv=uv+vec2(.000115*epoch,0.);
    float cloud=texture2D(vapour,cuv).r;
    cloud=smoothstep(.014,.98,cloud);
    vec2 delta=vec2(.0009*L.x,.00076*L.y);
    float cloudShadow=texture2D(vapour,cuv+delta).r;
    float cloudFine=texture2D(vapour,cuv*4.18).r;
    float cloudRidge=texture2D(vapour,cuv-delta*.13,-.5).r;
    vec3 city=texture2D(lights,uv).rgb;
    float noon=smoothstep(-.13,.31,nl);
    float day=pow(max(.0,nl+.06),.75);
    float airlight=smoothstep(-.19,.18,nl);
    float night=1.-smoothstep(-.21,.035,nl);
    float sunset=pow(1.-smoothstep(.0,.32,abs(nl)),2.);
    vec3 sunColor=mix(vec3(1.,.45,.18),vec3(1.,1.,1.),smoothstep(-.035,.26,nl));
    vec3 land=pow(albedo,vec3(2.15))*vec3(.83,.97,1.15);
    vec3 water=vec3(.002,.021,.067)+vec3(.018,.062,.135)*albedo.b;
    vec3 terrain=mix(land,water,sea);
    float dawnScatter=.22*sunset*airlight;
    float occl=1.-min(.56,cloudShadow*.62);
    float glint=max(0.,dot(reflect(-L,N),V));
    float reflection=pow(glint,138.)*1.45+pow(glint,19.)*.22;
    terrain+=reflection*sea*vec3(1.,.89,.68)*(.72-.24*cloudFine);
    terrain*=occl;
    vec3 warm=vec3(1.,.57,.19);
    vec3 sunlitCloud=vec3(.95,.986,1.06)*clamp(.9+1.28*(cloud-cloudRidge)+.16*cloudFine,.36,1.4);
    float cloudCover=clamp(pow(cloud,.78)*1.16,0.,1.);
    float distanceFog=pow(1.-nv,2.35);
    vec3 surface=mix(terrain,sunlitCloud,cloudCover);
    col=surface*(day*1.24*sunColor+vec3(.012,.032,.075)*noon);
    col+=vec3(.012,.047,.155)*(.22+distanceFog*2.64)*airlight;
    col+=vec3(.28,.083,.020)*dawnScatter*cloud;
    vec3 nocturnal=vec3(.00052,.0015,.0049)+vec3(.007,.011,.024)*cloudCover;
    float cityBright=pow(max(.0,(city.r-.042)),1.61);
    vec3 urban=cityBright*mix(vec3(1.,.36,.075),vec3(1.,.78,.38),cityBright)*.96;
    nocturnal+=urban*(1.-cloudCover*.65);
    col+=nocturnal*night;
    col+=rim*mix(vec3(.016,.076,.22),vec3(.045,.285,.77),airlight)*(.2+.8*smoothstep(-.4,.12,nl));
    col+=pow(1.-nv,12.)*vec3(.3,.76,1.32)*(.26+airlight*.96);
    col+=vec3(.98,.35,.10)*sunset*pow(1.-nv,6.)*.67;
    col*=gain;
  #else
    float light=nl;
    #ifdef ROCK
      float h=dot(albedo,vec3(.26,.64,.1));

      vec3 perturbed=reliefNormal(pos,N,h*bump);
      light=dot(L,perturbed);
    #endif
    #if defined(MAPPED) || defined(TOPO)
      light=dot(L,tangentNormal(pos,N));
    #endif
    float shadowing=1.;
    #ifdef RINGED
      // Project the light ray onto the equatorial ring plane.
      float plane=-dot(N,axis)/dot(L,axis);
      float r=length(N+L*plane);
      if(plane>0.&&r>1.12&&r<2.32){
        float obscured=texture2D(ring,vec2((r-1.12)/1.20,.5)).a;
        shadowing=1.-obscured*.84;
      }
    #endif
    #ifdef BODY_JUPITER
      if(shadowR>0.){
        // Invert the ellipsoid's normal map before intersecting the
        // light ray. Its position and its normal differ away from the equator.
        vec3 point=N-axis*((1.-polarScale*polarScale)*dot(N,axis));
        point*=inversesqrt(dot(point,N));
        vec3 occluder=shadow-point;
        float d=length(cross(occluder,L));
        float penumbra=shadowR*.169+fwidth(d)*.66;
        if(dot(occluder,L)>0.)shadowing*=.052+.948*smoothstep(shadowR-penumbra,shadowR+penumbra,d);
      }
    #endif
    vec3 s=pow(max(albedo,vec3(0.)),vec3(2.06));
    #if defined(GAS) && !defined(BODY_JUPITER)
      float density=.986+.006*sin(uv.y*358.+sin(uv.x*54.)*.32)+.004*cos(uv.y*813.);
      s*=density;
    #endif
    float diff=pow(max(0.,light),.82);
    diff*=smoothstep(-.045,.047,nl);
    #if defined(ROCK) || defined(MOON)
      diff=mix(diff,2.*max(0.,light)/(max(0.,light)+nv+.18)*smoothstep(-.046,.02,nl),.53);
    #endif
    float ambient=.0046+.004*clamp(-nl,0.,1.);
    col=s*(ambient*vec3(.71,.87,1.12)+diff*shadowing)*gain;
    #ifdef MARS
      // On the sunlit hemisphere, soft sky light returns to shaded slopes.
      col+=s*vec3(.132,.096,.082)*smoothstep(-.06,.45,nl)*(1.-smoothstep(0.,.53,diff));
    #endif
    col+=haze*atmo*(rim*.46+pow(1.-nv,7.)*.38+.019)*(.043+1.1*smoothstep(-.16,.3,nl))*shadowing;
    col+=haze*atmo*pow(1.-abs(nl),6.)*.023;
    col+=vec3(.00052,.00075,.00145);
  #endif
  gl_FragColor=vec4(col*fade,1.);
}
