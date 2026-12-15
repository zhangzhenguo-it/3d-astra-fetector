// A thin layer can be considerably smaller than a pixel in the wide
// shot. Integrate its profile instead of snapping the peak on or off.
float filament(float d,float radius,float pixel){
  float width=sqrt(sq(radius)+.167*sq(pixel));
  return (radius/width)*bell(d/width);
}

// On each side of the cloud, grazing rays pick up fine ridges of
// ionized gas and foreground strands of cold dust. The two ridges are
// several light-years apart and can cross one another in projection.
vec4 crest(vec3 ray,vec4 axis,float arm,float side,float slope,float t){
  float sheet=side*(arm<0.?1.55:2.28);
  float depth=t+sheet/slope;
  // Two Newton steps intersect a curved fold. Its maximum gradient
  // is below the angular cutoff, so the root remains single-valued.
  for(int i=0;i<2;i++){
    float x=eye.x+depth*ray.x;
    float phase=.127*x+1.63*arm+.6*side;
    float bend=.98*sin(phase);
    float gradient=.12446*cos(phase);
    depth-=(slope*(depth-t)-sheet-bend)/(slope-gradient*ray.x);
  }
  if(depth<.36||depth>154.)return vec4(0.);
  float z=slope*(depth-t);
  vec3 p=eye+depth*ray;
  float h=bank(p.xy,arm);
  if(abs(h)>12.||abs(p.x)>54.)return vec4(0.);
  float light=sunlight(p,arm)*(1.-smoothstep(9.,12.,abs(h)));
  if(light<=0.)return vec4(0.);
  float pixel=depth/(focal*abs(slope));
  vec4 a,b;
  vec3 v=weather(flowAt(p,arm),a,b);
  vec4 c=eddies(v,pixel*1.8);
  float ridge=h+relief(a,b,c)-.104*sq(z-1.95*a.x);
  if(abs(ridge)>7.1)return vec4(0.);
  vec3 s=turn*v*2.2+1.38*c.zxy+1.08*b.xyz;
  vec4 e=eddies(s,4.4*pixel);
  vec3 u=turn*s*2.27+1.47*e.wyz+.85*c.yxz;
  vec4 f=eddies(u,10.3*pixel);
  vec3 small=turn*u*2.31+1.56*f.xzy+e.zyw;
  vec4 g=eddies(small,24.*pixel);
  vec4 j=eddies(turn*small*2.68+1.43*g.yxz+f.zxy,64.*pixel);
  float ripple=.58*e.w+.274*f.x+.124*g.z+.058*j.y;
  float d=ridge+ripple;
  float scale=pixel*2.36;
  float grain=.59*e.y+.41*f.y+.26*g.w+.148*j.x;
  float density=.79*a.x+.71*b.z+.56*c.y+grain;
  float cellsLit=.84*a.y+.67*b.w+.62*c.x+.52*e.z+.29*f.w+.20*g.x+.12*j.w;
  float fire=exp2(2.67*cellsLit);
  float flow=.39*c.w+.26*e.x+.18*f.z+.093*g.y+.043*j.z;
  float wisps=filament(flow,.034,.39*scale)+.51*filament(flow-.114,.017,.4*scale);
  float fork=.82+1.48*b.x+.61*c.w+.6*e.y+.23*f.z+.13*g.w;
  float skin=filament(d,.073,scale)+.46*filament(d+.14+.32*flow,.033,scale);
  float hot=filament(d+fork,.035,scale)+.42*filament(d+fork+.14,.016,scale);
  float front=exp(-abs(d)*1.68);
  float spray=bell((d+.71)*.56);
  float back=bell((d-1.03)*.72);
  float knots=smoothstep(-.62,.36,density+.35*c.x);
  float lane=smoothstep(-.16,.66,density+.84*flow);
  float soot=lane*smoothstep(-.61,.18,d+.53*flow);
  float mass=.81*soot+.31*back*knots+.57*spray*sq(wisps)*lane;
  float shadow=exp(-2.74*mass);
  float gate=light*smoothstep(.42,6.2,depth)*(1.-smoothstep(52.,149.,depth))*
    (1.-smoothstep(3.9,6.9,abs(ridge)))*smoothstep(.2,.57,abs(slope));
  float energy=(.22+.97*knots)*fire;
  vec3 gas=mix(vec3(.27,.028,.009),vec3(1.,.374,.108),sat(.41+.61*cellsLit+.31*grain));
  vec3 rim=mix(vec3(.99,.33,.073),vec3(1.,.79,.44),sat(.38+.7*cellsLit));
  vec3 ion=mix(vec3(.035,.086,.157),vec3(.38,.18,.1),smoothstep(-1.39,-.04,d));
  vec3 body=gas*(.235*front+.085*back+.104*spray*wisps);
  vec3 threads=rim*(.36*skin+.145*hot)*(.21+.88*knots);
  vec3 haze=ion*spray*(.025+.134*wisps+.032*grain);
  vec3 color=(body+threads+haze)*shadow*energy;
  return vec4(color*localLight,min(.9,mass*.89))*gate;
}

vec4 edge(vec3 ray,vec4 axis,float arm){
  float slope=dot(ray,axis.xyz);
  if(abs(slope)<.2)return vec4(0.);
  float t=(axis.w-dot(eye,axis.xyz))/slope;
  if(t< -17.||t>171.)return vec4(0.);
  vec4 a=crest(ray,axis,arm,-sign(slope),slope,t);
  vec4 b=crest(ray,axis,arm,sign(slope),slope,t);
  return over(a,b);
}
void main(){
  vec3 ray=look();
  vec4 light=stack(ray,edge(ray,north,1.),edge(ray,south,-1.),edge(ray,farBank,2.));
  gl_FragColor=light*ambient;
}
