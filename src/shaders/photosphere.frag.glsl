float starSpot(vec3 p,vec3 origin,float r,float turbulence,float t){
  vec3 z=p-origin;
  float d=length(z)/r+.85*turbulence-.43;
  float filament=field(z*vec3(144.,194.,93.)+3.*turbulence+t);
  float penumbra=1.-smoothstep(.24,1.1,d+.27*filament);
  float umbra=1.-smoothstep(.28,.57,d-.17*filament);
  return mix(.59*penumbra,1.,umbra);
}
// A section through an advected three-dimensional network of granules.
// Evaluate two staggered lattices. Narrow downflows sit on the boundary
// between the two nearest cells. Fade them at the optical resolution limit.
vec3 seed3(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
float lanes(vec3 p,float t){
  vec3 a=floor(p),b=floor(p+.5)-.5;
  float d1=5.,d2=5.;
  for(int k=0;k<2;k++){
    vec3 cell=k==0?a:b;
    for(int i=0;i<8;i++){
      vec3 v=cell+vec3(float(i&1),float((i>>1)&1),float(i>>2));
      vec3 r=seed3(v);
      vec3 d=v-p+.39*(r-.5)+.072*sin(t+r.zxy*6.283);
      float s=dot(d,d);
      d2=min(d2,max(d1,s));
      d1=min(d1,s);
    }
  }
  return smoothstep(.007,.163,d2-d1);
}
void main(){
  vec3 q=normalize(local);
  float mu=max(0.,dot(normalize(normalV),normalize(-pos)));
  float t=clock*.056;
  // Differential shear, pores and faculae are anchored in latitude.
  float lon=-q.y*q.y*.106*sin(t*.814);
  vec3 p=q;
  p.xz=mat2(cos(lon),sin(lon),-sin(lon),cos(lon))*p.xz;
  vec3 flow=vec3(field(p*9.6+t*.39),field(p*10.4-t*.33),field(p*11.+vec3(t,-t,.2*t)))-.5;
  vec3 warp=p+flow*.059;
  float regions=veins(warp*6.9+.2*t);
  float bright=smoothstep(.52,.77,regions);
  float swirl=veins(warp*24.+flow*.63+.317*t);
  vec3 ridge=warp*58.+swirl*2.+flow*1.63;
  float fire=veins(ridge+.7*t);
  float wav=veins(p*120.+flow*3.-swirl*3.2-t);
  float lod=max(length(dFdx(q)),length(dFdy(q)));
  float cells=.5;
  if(detail>.001){
    vec3 cellCoord=p*mix(321.,178.,activity)+2.13*flow+1.7*wav+vec3(t*.69,.33*t,-.46*t);
    float broad=field(cellCoord);
    float fine=field(2.35*cellCoord+3.*fire-t);
    float edge=smoothstep(.14,.85,broad+.32*(fine-.5));
    cells+=detail*((edge-.5)*(1.-smoothstep(.003,.008,lod))*.76+
      (fine-.5)*.31*(1.-smoothstep(.0016,.0032,lod)));
  }
  float mottling=(.43*swirl+.33*fire+.24*wav)-.5;
  float flocculi=1.-smoothstep(.25,.74,activity);
  float grainContrast=1.+.73*(cells-.5)+(1.32+flocculi*.76)*mottling;
  grainContrast+=flocculi*.86*(regions-.546);
  if(flocculi>.8&&lod<.006){
    vec3 plasma=p*119.+1.57*flow+vec3(wav,swirl,fire)*.64;
    float hot=lanes(plasma,t*1.7);
    grainContrast+=.464*(hot-.67)*(1.-smoothstep(.0025,.006,lod));
  }
  #ifdef BARNARD
  // A quieter dwarf. Long, narrow downflows cross a broken field of
  // magnetic pores. Two active longitudes rotate through the close view.
  float quietLanes=1.;
  if(lod<.008){
    vec3 tile=p*116.+vec3(swirl,fire,wav)*.96+flow*2.6;
    quietLanes=lanes(tile,t*1.26);
    grainContrast+=.495*(quietLanes-.68)*(1.-smoothstep(.003,.008,lod));
  }
  vec3 belt=normalize(vec3(-.14,.32,.956));
  vec3 trail=normalize(vec3(.66,.16,.74));
  float knots=field(p*42.+vec3(swirl,fire,wav)*.96-.37*t);
  float band=exp(-abs(p.y-.265+.072*(swirl-.5))*19.);
  float pores=1.-smoothstep(.07,.283,knots+.28*(fire-.54));
  float spots=starSpot(q,belt,.124,wav,t);
  spots=max(spots,starSpot(q,normalize(belt+vec3(-.132,-.062,0.)),.058,fire,t));
  spots=max(spots,starSpot(q,trail,.081,fire,t));
  spots=max(spots,pores*band*.87);
  spots=max(spots,.81*starSpot(q,normalize(vec3(.232,-.34,.91)),.045,swirl,t));
  bright=.46*bright+.33*band*(.23+fire)*smoothstep(.41,.78,swirl);
  grainContrast+=.236*(swirl-.5)-.081;
  #else
  // The M dwarf has larger, colder active regions than the G dwarf.
  float spots=starSpot(q,normalize(vec3(-.52,.32,.8)),.041+.14*activity,fire,t);
  spots=max(spots,starSpot(q,normalize(vec3(-.305,.245,.93)),.018+.092*activity,wav,t));
  spots=max(spots,starSpot(q,normalize(vec3(.482,-.186,.851)),.052+.055*activity,fire,t));
  spots=max(spots,starSpot(q,normalize(vec3(.303,-.253,.912)),.031+.018*activity,swirl,t));
  // An active latitude on the orange component. Smaller pores trail the
  // two large spots, with bright faculae along the edge of the group.
  if(activity>.5&&activity<.7){
    vec3 centre=normalize(vec3(.128,.073,.989));
    vec3 u=normalize(cross(vec3(.0,1.,0.),centre)),v=cross(centre,u);
    vec3 ray=vec3(dot(q,u),dot(q,v),dot(q,centre));
    float zone=length(ray.xy*vec2(.62,1.))+.012*swirl;
    float pores=1.-smoothstep(.15,.346,field(q*69.+.55*fire+.28*t));
    spots=max(spots,(1.-smoothstep(.053,.158,zone))*pores*.77*smoothstep(.83,.95,ray.z));
    spots=max(spots,starSpot(q,centre,.079,swirl,t));
    spots=max(spots,starSpot(q,normalize(centre+.11*u-.021*v),.047,wav,t));
    bright+=.36*exp(-21.*abs(zone-.12))*fire*smoothstep(.83,.95,ray.z);
  }
  #endif
  float voids=smoothstep(.69,.85,regions+.17*(fire-.5));
  float envelope=.35+.65*pow(mu,.61);
  float heat=clamp(grainContrast*.87+bright*.25-.14,0.,1.8);
  vec3 colour=mix(limb*.72,flame,smoothstep(.0,1.18,heat));
  colour*=mix(.37,1.57,heat*.82)*envelope;
  colour+=flame*vec3(.93,1.21,1.79)*bright*max(0.,wav+.81*fire-.657)*.66;
  colour*=1.-smoothstep(.07,.93,max(spots,voids*.68))*mix(.86,.977,activity);
  colour+=limb*(.31+.42*fire+bright)*exp(-mu*6.7);
  float radius=length(q-pole);
  float front=abs(radius-.053-.17*clock*.001);
  vec3 flash=vec3(3.32,3.83,6.32)*burst*(4.53*exp(-radius*32.)+
    .97*exp(-radius*6.)*(.3+swirl*fire*3.1)+.21*exp(-front*67.));
  gl_FragColor=vec4(max(vec3(.0),colour)*(1.-flocculi*.16)*resolved+flash,1.);
}
