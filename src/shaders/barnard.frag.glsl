uniform sampler2D heights;
uniform float gain;
uniform vec2 stepUV;
varying vec2 tex;
varying vec3 eye;
varying vec3 q;
varying vec3 n;
float elevation(vec2 uv){return texture2D(heights,uv,-.29).r;}
// Sample mountains on the light-facing side of a point. Rising rays and
// the curvature of the surface both clear distant ridges. Filter the
// result across the finite angular radius of the illuminating dwarf.
float ridge(vec2 along,float h,float slope,float span){
  float height=(elevation(tex+span*along)-h)*gain;
  float delta=height-span*(slope+.5*span);
  return smoothstep(-.00032-.026*span,.00024+.026*span,delta);
}
void main(){
  vec3 p=normalize(q),N=normalize(n),V=normalize(eye);
  float sun=dot(N,light),mu=clamp(dot(N,V),0.,1.);
  float rim=pow(1.-mu,3.7);
  vec3 sampleRGB=texture2D(heights,tex,-.29).rgb;
  float h=sampleRGB.r,g=sampleRGB.g,b=sampleRGB.b;
  vec2 dx=max(stepUV,fwidth(tex)*.69);
  float east=elevation(tex+vec2(dx.x,0.)),west=elevation(tex-vec2(dx.x,0.));
  float north=elevation(tex+vec2(0.,dx.y)),south=elevation(tex-vec2(0.,dx.y));
  float latitude=max(.118,length(p.xz));
  vec2 metric=vec2(6.283185*latitude,3.141593);
  vec3 T=normalize(axes*vec3(p.z,0.,-p.x)),B=normalize(cross(N,T));
  vec2 slope=gain*vec2(east-west,north-south)/(2.*dx*metric);
  vec3 face=normalize(N-T*slope.x-B*slope.y);
  float cliff=1.-max(0.,dot(face,N));
  float occ=clamp(1.+1.79*(4.*h-north-south-east-west),.34,1.);
  float rough=strata(53.*p+g*1.19+2.55*h);
  float gravel=.5;
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  if(detail>.001){
    float speck=field(418.*p+rough*2.);
    float fine=field(836.*p+5.*speck);
    gravel+=detail*((speck-.5)*.74*(1.-smoothstep(.0014,.0034,footprint))
                   +(fine-.5)*.26*(1.-smoothstep(.00063,.0016,footprint)));
  }
  float relief=1.;
  if(detail>.001&&sun<.62&&sun>-.088){
    vec2 along=vec2(dot(T,light),dot(B,light))/metric;
    float near=ridge(along,h,sun,.0027);
    float middle=ridge(along,h,sun,.0063);
    float far=ridge(along,h,sun,.0146);
    float horizon=ridge(along,h,sun,.034);
    float shadow=max(max(near,middle),max(far,horizon));
    relief-=shadow*.825*detail;
  }
  float day=smoothstep(-.057,.046,sun);
  float lit=max(0.,dot(face,light));
  float diffuse=lit*(.55+.54/(.28+.46*mu+.43*lit))*day*relief;
  vec3 colour,reflectance,emission=vec3(0.);
  vec3 direct=vec3(1.851,1.026,.737);
  vec3 fill=vec3(.038,.059,.099);
  float specular=0.;
  #ifdef BASIN
    // Dark breccia and rays of lighter, freshly exposed rock on d.
    float metal=smoothstep(.22,.77,g+.19*(rough-.48));
    vec3 graphite=mix(vec3(.093,.091,.101),vec3(.286,.259,.227),metal);
    vec3 ejecta=mix(vec3(.361,.329,.293),vec3(.698,.648,.551),rough);
    reflectance=mix(graphite,ejecta,clamp(.08+1.17*b+.37*cliff,0.,1.));
    reflectance*=.51+.87*h+.29*rough;
    specular=.069*pow(max(0.,dot(face,normalize(V+light))),18.)*(.65+metal);
  #elif defined(CALDERA)
    // Weathered scoria, dark lava plains and sharp vents in a nested
    // caldera. Only the hot material inside the channels emits light.
    vec3 scoria=mix(vec3(.053,.035,.036),vec3(.294,.107,.051),smoothstep(.08,.67,g));
    float sulphur=smoothstep(.46,.85,.54*g+.51*h+.21*rough);
    reflectance=mix(scoria,vec3(.563,.367,.219),sulphur);
    vec3 origin=normalize(vec3(.082,-.023,1.));
    vec3 radial=p-origin;
    vec3 flow=radial*(115.+7.7*sin(.32*clock))+vec3(.32,-.18,.12)*clock;
    float crust=field(flow+field(flow*.29+.41*clock)*4.5);
    float wick=field(flow*1.973-crust*1.79-.42*clock);
    float heat=clamp(b*(.74+.46*wick+.33*crust),0.,1.);
    float lava=smoothstep(.128,.648,heat);
    float haze=texture2D(heights,tex,3.61).b;
    vec3 fire=mix(vec3(1.26,.076,.011),vec3(4.49,1.54,.235),heat*heat);
    emission=fire*(lava+.217*b)+vec3(.746,.099,.014)*haze*.82;
    specular=.27*pow(max(0.,dot(face,normalize(V+light))),73.)*(1.-g);
  #elif defined(MESA)
    // Thin beds at the canyon walls, shadowed by dust blowing above.
    float strataMask=smoothstep(.29,.72,.43*g+.47*b+.25*rough);
    reflectance=mix(vec3(.283,.088,.029),vec3(.708,.481,.259),strataMask);
    reflectance=mix(reflectance,vec3(.507,.241,.077),.64*cliff);
    reflectance*=.62+.65*h+.28*b;
    float veil=storm(normalize(p+localLight*.018/max(.168,sun)));
    diffuse*=1.-.71*veil;
    fill=vec3(.103,.064,.068);
    emission=vec3(1.04,.418,.074)*(.087+rim)*smoothstep(-.21,.45,sun)*.749;
  #else
    // A cold palette for the outermost world. Narrow seams interrupt
    // mineral flats and become visible almost edge-on in low sunlight.
    vec3 slate=mix(vec3(.044,.091,.162),vec3(.152,.241,.33),rough);
    vec3 salt=mix(vec3(.279,.405,.508),vec3(.653,.729,.79),smoothstep(.33,.73,h+.31*rough));
    reflectance=mix(slate,salt,smoothstep(.19,.795,g))*(1.-.846*b);
    fill=vec3(.031,.084,.197);
    direct=vec3(1.63,1.14,.932);
    specular=pow(max(0.,dot(face,normalize(light+V))),58.)*.38*g*(1.-b);
    float glow=exp(-70.*abs(p.y-.89))*(.35+.65*field(p*39.+clock*.188));
    emission=vec3(.008,.102,.139)*glow*(1.-day)+vec3(.051,.26,.751)*(.015+rim)*(.13+day);
  #endif
  reflectance*=clamp(.94+.35*(rough-.35)+.49*(gravel-.5)+.16*cliff,.53,1.65);
  vec3 bounce=fill*(.39+.79*max(0.,sun)+.22*rough+.65*rim);
  colour=(reflectance*(bounce+direct*diffuse)+direct*day*specular*relief)*occ;
  gl_FragColor=vec4(colour+emission,1.);
}
