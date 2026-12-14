// Three-dimensional gas fields in a comoving frame. Two filtered lattice
// slices per sample, with explicit bandwidth limiting at the curved limb.
uniform sampler2D grain;
uniform float age;
uniform float detail;
float gas(vec3 p){
  vec3 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  vec2 uv=(i.xy+vec2(17.,83.)*i.z+u.xy+.5)/256.;
  return mix(textureLod(grain,uv,0.).r,textureLod(grain,uv+vec2(17.,83.)/256.,0.).r,u.z)-.5;
}
vec3 strain(vec3 p){
  return vec3(gas(p),gas(p.yzx+vec3(15.93,5.13,2.718)),gas(p.zxy-vec3(8.14,27.99,1.711)));
}
float eddies(vec3 p){
  return .54*gas(p)+.28*gas(2.11*p.zxy+9.41)+.18*gas(4.33*p.yzx-5.1);
}
float resolve(float rate,float footprint){
  return 1.-smoothstep(.51,1.32,rate*footprint);
}
#ifdef DEGENERATE
// Radiative hydrogen atmosphere. Small, layered brightness variations
// are exaggerated in the instrument's passband for the close pass. Avoid
// the granulation and magnetic loops of the cooler convective stars.
vec3 photosphere(vec3 n,float mu,float footprint){
  float t=age*.129;
  vec3 a=strain(4.1*n+vec3(.25*t,-.22*t,.38*t));
  vec3 q=n+.069*a+.024*strain(n*11.7+.33*t);
  float shear=eddies(q*13.1-t*.37);
  float flecks=eddies(q*58.+a+vec3(.12*t,t,.4*t));
  float ribbon=gas(q*vec3(16.,64.,23.)+a*.89+.55*t);
  float lines=gas(q*vec3(46.,185.,53.)+vec3(shear,flecks,ribbon)*1.32-t);
  float micro=gas(q*369.-flecks*2.1+vec3(.6*t,-t,-t))*.7+.3*gas(q*648.+a*2.+t);
  float veils=.38*shear*resolve(17.,footprint)
    +(.265*ribbon+.367*flecks)*resolve(65.,footprint)
    +.216*lines*resolve(165.,footprint)+.159*micro*resolve(417.,footprint);
  float cosine=pow(max(mu,.0001),.92);
  vec3 pole=mix(vec3(.118,.152,.551),vec3(1.62,1.711,2.106),cosine);
  float radiance=.69+.39*mu+detail*(.194*a.y+veils);
  vec3 color=pole*max(.31,radiance);
  // Short path through the highest layers. Keep a hard geometric edge
  // even at extreme magnification, where a huge corona would be misleading.
  color+=vec3(.119,.096,.428)*exp(-12.7*mu)+vec3(.49,.66,.93)*exp(-49.*mu);
  return color;
}
#else
// A hot A-star has a mostly radiative envelope. Low-contrast patches of
// shallow convection appear in oblique light. The narrow outer skin and
// larger waves advect at different speeds without seams at the poles.
vec3 nucleus(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
vec2 cells(vec3 p,float t){
  vec3 corner=floor(p);
  float first=5.,second=5.,heat=0.;
  for(int i=0;i<8;i++){
    vec3 v=corner+vec3(float(i&1),float((i>>1)&1),float(i>>2));
    vec3 seed=nucleus(v);
    vec3 h=v-p+.44*(seed-.5)+.077*sin(t+seed.yzx*6.283);
    float r=dot(h,h);
    heat=r<first?seed.z:heat;
    second=min(second,max(first,r));
    first=min(first,r);
  }
  return vec2(smoothstep(.007,.163,second-first),heat-.5);
}
vec3 photosphere(vec3 n,float mu,float footprint){
  float t=age*.081;
  // Longitude-dependent advection of the layer, in stellar coordinates.
  float bend=.095*sin(n.y*5.+t*.28)+.061*n.y*sin(t*.49);
  vec3 p=n;
  p.xz=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*p.xz;
  vec3 flow=strain(p*7.8+vec3(t*.38,-t*.14,t*.23));
  vec3 drift=p+.072*flow;
  float tide=eddies(drift*6.18+t*.21);
  vec3 plait=strain(drift*22.3+1.3*flow-.42*t);
  float waves=gas(drift*vec3(12.,22.,14.)+1.74*plait+.34*t);
  vec3 curl=drift*51.+plait*1.26+flow*1.62;
  float lanes=eddies(curl+vec3(t*.26,t*.35,-t*.59));
  float foam=eddies(curl*2.19+2.18*lanes+t*.72);
  float line=1.-smoothstep(.018,.238,abs(waves+.58*lanes+.23*foam));
  float mesoscale=resolve(63.,footprint);
  float heat=.55+.63*tide+.21*flow.y+mesoscale*(.46*lanes+.306*waves+.164*line-.079);
  heat+=.61*foam*resolve(141.,footprint);
  float grains=resolve(214.,footprint)*detail;
  if(grains>.001){
    vec3 tile=p*161.+2.12*plait+2.04*flow+vec3(foam,lanes,waves)*.918;
    vec2 cell=cells(tile+vec3(t*1.26,-t*.76,t*.59),t*2.3);
    float grit=gas(tile*2.24+vec3(t,-t*.4,.31*t)+flow*2.);
    heat+=grains*(.282*(cell.x-.69)+.121*cell.y+.22*grit*resolve(372.,footprint));
  }
  // The grazing rays sample a higher and cooler part of the atmosphere.
  float h=clamp(mix(.56,heat,detail),.03,1.16);
  vec3 c=mix(vec3(.049,.154,.492),vec3(1.56,2.1,3.66),smoothstep(.046,1.08,h));
  c+=vec3(.91,1.06,1.49)*pow(max(0.,h-.41),2.)*2.24;
  c*=vec3(.116,.216,.39)+vec3(.884,.784,.61)*pow(mu,.795);
  c+=vec3(.068,.236,.55)*exp(-9.1*mu)*(.8+.55*lanes);
  return c;
}
#endif
