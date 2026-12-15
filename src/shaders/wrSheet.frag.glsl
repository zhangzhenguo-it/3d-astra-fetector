centroid varying vec3 localPosition;
centroid varying vec3 arrival;
#ifdef WR_DUST_ONLY
const bool mature=true;
#else
const bool mature=false;
#endif
// Multi-band emissivity, evaluated in the frame of the ejected gas.
// Filter out detail below the pixel footprint, especially when a thin
// distant fold turns parallel to the line of sight.
vec4 grainAt(vec3 uvw,float footprint){
  return textureLod(cells,uvw/64.,max(0.,log2(max(footprint,.01))))-.5;
}
void main(){
  float s=clamp(arrival.x,0.,reach);
  vec2 rim=arrival.yz*inversesqrt(max(.01,dot(arrival.yz,arrival.yz)));
  vec3 ray=localPosition-eye;
  vec3 dx=dFdx(localPosition),dy=dFdy(localPosition);
  vec3 normal=cross(dx,dy);
  float incidence=sat(abs(dot(normal,ray))*inversesqrt(max(1.e-34,dot(normal,normal)*dot(ray,ray))));
  float dist=length(ray);
  float rimPx=max(length(dFdx(rim)),length(dFdy(rim)));
  float radialPx=fwidth(s);
  float c=mature?0.:clump(s,rim);
  float a=s/pitch;
  float shell=mature?1.:smoothstep(11.,52.,s);
  float vis=plume*rangeFade(s)*smoothstep(.003,.025,dist);
  if(vis<.00006)discard;

  // Advect the density along a streamline. In the first few AU retain
  // the fine ripples of the unstable layer just downstream of the bow.
  float birth=s-pitch*(turns-launchOrbit);
  float rate=.122;
  float freq=2.07;
  float detail=1.-smoothstep(2.,19.,s);
  float old=smoothstep(.4,12.,a);
  vec3 uvw=vec3(birth*rate,freq*rim);
  float fp=radialPx*rate+rimPx*freq;
  vec4 g=grainAt(uvw,fp);
  vec4 e=grainAt(uvw*2.37+g.wxy*.69,fp*2.8);
  if(shell<1.){
    vec3 small=vec3(birth*1.43,5.4*rim);
    float footprint=radialPx*1.43+rimPx*5.4;
    vec4 h=grainAt(small,footprint);
    g=mix(h,g,shell);
    e=mix(grainAt(small*2.37+h.wxy*.69,footprint*2.8),e,shell);
  }
  vec3 u=uvw*vec3(5.9,8.1,8.1)+1.27*g.xyz+1.58*e.yzw;
  vec4 f=grainAt(u,fp*8.);
  vec4 n=grainAt(u*2.52+f.wxy,fp*21.);
  vec4 fine=grainAt(u*6.74+f.yzw*2.06+n.wxy,fp*59.);
  float density=dot(vec4(g.x,e.y,f.z,n.w),vec4(.8,.64,.49,.23))+.15*fine.z;
  float filaments=gauss((g.y+.64*e.z+.38*f.x+.22*n.x+.097*fine.x)*8.);
  float spindrift=gauss((g.z+.54*e.x+.36*f.w+.16*n.y)*14.);
  float fog=exp2(density*2.74);
  float rimLight=grazing(incidence);
  float ridge=pow(abs(rim.x),10.);
  float glow=1.+1.68*c;
  float dust=mature?1.:dustAt(s,density);
  float contrast=1.-.57*old;
  float opacity=0.;
  vec3 result=vec3(0.);
  if(dust>0.){
    // Young dust outlines the two limbs of a thin, hollow shell. In
    // projection the limbs overlap into a single luminous spiral.
    float strands=(.21+.48*filaments+.26*spindrift+.51*fog);
    float leading=smoothstep(-.77,.82,rim.x);
    float emissivity=mix(.73,strands,contrast)*(.105+.895*ridge)*(.61+.71*leading);
    float decay=cooling(s);
    if(midIR>0.){
      float clouds=eddy(.19*localPosition/pitch).x;
      decay*=mix(1.,.97+.83*clouds,midIR*old);
    }
    float ash=dust*glow*emissivity*rimLight*decay;
    float front=mature?0.:gauss((s+2.5*density-29.)/3.);
    vec3 color=thermal(s,density);
    result+=color*ash*(.189+.096*front);
    opacity+=.069*ash;
  }
  if(dust<1.){
    vec3 v=vec3(birth*15.9,10.*rim);
    float scale=radialPx*15.9+rimPx*10.;
    vec4 ed=grainAt(v+g.xyz*.84,scale),frost=grainAt(v*3.71+ed.yzw,scale*4.7);
    float knots=gauss(7.7*(ed.x+.61*frost.z+.32*e.x+.16*n.x));
    float light=.32+.73*filaments+.37*spindrift+.37*fog+
      detail*(.48*knots+.24*ed.x+.31*frost.z);
    float front=exp(-s*2.3);
    float shock=exp(-sqrt(s)*.55);
    float turbulence=sat(.5+.71*g.y+.74*e.w+.53*f.y+.31*n.y);
    vec3 hot=mix(vec3(.052,.39,.97),vec3(1.,.283,.044),turbulence);
    hot+=vec3(.44,.58,.78)*filaments*shock+vec3(.33,.41,.57)*front;
    vec3 mixGas=mix(hot,vec3(.812,.172,.077)+vec3(.011,.091,.25)*knots,smoothstep(6.,28.,s));
    // Near a star the exposure follows the photosphere. At the apex
    // retain the thin bright tangent while suppressing face-on haze.
    float head=1.-smoothstep(.24,1.84,s);
    float filament=mix(.58,1.19,filaments)+.19*knots;
    float tangent=1.-smoothstep(.04,.79,incidence);
    float energy=light*(.031+.054*shock+.085*front)*filament;
    energy*=mix(.37,1.93,tangent)*mix(1.,.55,head);
    energy*=mix(1.,.056,closePass);
    energy*=mix(.49,1.,nearWind)*(1.-dust)*glow*(1.+.82*c);
    result+=mixGas*energy*rimLight;
    opacity+=energy*rimLight*.22;
  }
  // Continuous dim foreground absorption, including through folds seen
  // edge-on. Suppress undersampled old turns far inside the cavity.
  float fade=mix(1.,.24,smoothstep(4.,13.,a)*(1.-stageLight));
  // An MSAA sample may lie outside a subpixel grazing triangle.
  // Never let invalid extrapolated light enter the HDR bloom pyramid.
  if(any(isnan(result))||any(isinf(result)))discard;
  gl_FragColor=vec4(max(result,vec3(0.))*vis*fade,clamp(opacity*vis*fade,0.,.79));
}
