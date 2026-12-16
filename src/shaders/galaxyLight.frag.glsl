varying vec2 q;
uniform sampler2D mistMap;
// Analytic columns through the diffuse old stellar populations, including
// the light in front of an eye that is still inside the bulge.
float column(vec3 p,vec3 v,vec3 axes){
  vec3 a=p/axes,b=v/axes;
  float aspect=1./(axes.z*length(b));
  b=normalize(b);
  float t=-dot(a,b);
  vec3 foot=a+t*b;
  float g=inversesqrt(1.+dot(foot,foot)),u=t*g;
  return min(4.,pow(aspect,.62))*g*g*g*(.5+.31830989*(atan(u)+u/(1.+u*u)));
}
vec3 bulgeLight(vec3 o,vec3 ray){
  mat2 axis=rotate2(barAngle-drift(0.));
  vec3 origin=vec3(axis*o.xy,o.z),v=vec3(axis*ray.xy,ray.z);
  float cusp=column(origin,v,vec3(.012,.009,.0081));
  float warm=column(origin,v,vec3(.078,.054,.051));
  float bar=column(origin,v,vec3(.228,.047,.032));
  float shelf=column(origin,v,vec3(.347,.193,.058));
  float old=column(origin,v,vec3(.483,.483,.041));
  float fog=column(origin,v,vec3(.81,.81,.159));
  vec3 nuclear=vec3(4.1,3.76,3.14)*cusp+vec3(1.71,.972,.42)*warm;
  vec3 extended=vec3(.86,.481,.213)*bar+vec3(.039,.024,.016)*shelf;
  // The ansae and the ridgeline of the bar sit inside a wider, older
  // population. Keep the ends distinct even when looking down the pole.
  vec3 shift=vec3(.152,0.,0.),axes=vec3(.103,.024,.021);
  float ends=column(origin-shift,v,axes)+column(origin+shift,v,axes);
  extended+=vec3(.43,.248,.119)*ends;
  extended+=vec3(.047,.042,.039)*old+vec3(.009,.008,.016)*fog;
  return (nuclear+extended)*(.16+.84*smoothstep(.008,.24,length(o)));
}
// Fronts at several depths in the central few thousand light-years.
// Evaluate at the actual intersections, so the nearer ridges open up
// while the more distant ones remain nearly stationary behind them.
vec3 ridge(vec3 eyePos,vec3 dir,float front,float stretch,float seed){
  vec3 n=vec3(.16-.037*seed,1.,.021*seed);
  float s=(front-dot(eyePos,n))/max(.023,dot(dir,n));
  if(s<=0.||s>.71)return vec3(0.);
  float weight=smoothstep(.0001,.31,s*stretch)*smoothstep(.07,.46,dir.y)*(1.-smoothstep(.61,.71,s));
  vec3 p=eyePos+dir*s;
  vec3 coord=vec3(p.x*stretch,(p.z-midplane(p.xy))*stretch,seed*3.91);
  float px=s*stretch/focal;
  vec4 a=eddy(coord*.86,px);
  vec4 b=eddy(rotateField*coord*2.08+1.21*a.yzw,px*2.74);
  vec4 c=eddy(coord*5.13+1.65*b.zxy,px*7.1);
  vec4 d=eddy(rotateField*coord*12.29+1.24*c.wzy,px*16.42);
  vec4 e=eddy(coord*29.7+1.66*d.zwy,px*45.);
  vec4 g=eddy(rotateField*coord*74.21+1.49*e.wxy,px*104.);
  float u=coord.x;
  float fold=.92*a.x+.74*b.y+.51*c.w+.289*d.z+.18*e.x+.11*g.w;
  float grain=.78*c.x+.58*d.w+.35*e.z+.21*g.y;
  float arc=.31*sin(1.83*u+seed)+.69*sin(.47*u+3.11*seed);
  float h=coord.y+arc+.86*fold+.13*grain+.128*seed;
  float depth=.72*bell(1.26*h)+.34*bell(3.8*(h-.44+.42*c.z))+.16*bell(.42*h);
  float wisps=bell(8.*(h+.2+.26*grain))+.63*bell(13.*(fold+.49*grain));
  float density=exp2(3.7*(a.z+.79*b.w+.52*c.y+.38*d.x+.23*e.w+.14*g.x));
  float scatter=exp2(3.5*(a.y+.61*b.z+.42*c.x+.37*d.y+.21*e.z));
  float rim=.31+.79*bell(6.71*(h+.47+.39*b.x));
  float tau=depth*(.63+wisps)*density;
  return weight*vec3(tau,depth*rim*scatter,.79*depth*wisps*rim);
}
vec3 transmittance(float a){return exp(-a*vec3(.77,1.035,1.36));}
vec2 carried(vec2 p){return rotate2(-drift(length(p)))*p;}
vec3 disk(vec3 o,vec3 v,vec3 light){
  float range=length(o);
  if(v.z<=.015||range<=.048)return light;
  float center=-o.z/v.z;
  if(center<-.12)return light;
  vec2 p=o.xy+center*v.xy;
  center+=midplane(p)/v.z;
  p=o.xy+center*v.xy;
  float r=length(p);
  if(r>1.21+.045/v.z)return light;
  float projected=abs(center)/(focal*sqrt(max(.21,v.z)));
  float fade=smoothstep(.048,.29,range)*smoothstep(.015,.16,v.z);
  float incl=min(3.,pow(1./v.z,.76));
  // Integrate the old, thick stellar population through the warped
  // disk. Most OB light comes from a much thinner, kinematically cold
  // layer. Its narrow filaments must not smear over the full thickness.
  vec2 offset=(.0054+.0038*smoothstep(.36,.95,r))*v.xy/v.z;
  vec2 local=carried(p);
  vec4 body=population(local,projected);
  vec4 far=population(carried(p+offset),projected);
  vec4 near=population(carried(p-offset),projected);
  vec4 grain=eddy(vec3(local*236.,13.9),projected*196.);
  vec4 small=eddy(vec3(local.yx*641.,3.1)+grain.zxy,projected*532.);
  vec4 fine=eddy(vec3(local*1578.,34.7)+small.wxy,projected*1262.);
  float roil=exp2(1.03*grain.y+.84*small.x+.73*fine.w);
  float dust=(.82*body.b+.18*near.b)*incl*fade*roil;
  vec3 transmission=transmittance(dust);
  vec3 front=mix(transmission,vec3(1.),.063+.68*bell(17.*r));
  vec3 colour=mix(vec3(.227,.165,.111),vec3(.072,.089,.147),smoothstep(.237,.76,r));
  vec3 older=colour*(1.-.37*smoothstep(.36,1.,r))*
    (.21*near.r+.58*body.r*transmittance(.58*dust)+.21*far.r*transmission);
  float glitter=exp2(1.21*grain.w+1.08*small.z+1.41*fine.x);
  vec3 blue=vec3(.053,.114,.263)*(.87*body.g+.065*(near.g+far.g))*glitter;
  vec3 red=vec3(.635,.063,.138)*body.a*exp2(.92*grain.x+1.26*small.y+.82*fine.y);
  vec3 young=(blue+red)*transmittance(.79*dust);
  return light*front+(older+young)*incl*fade;
}
void main(){
  vec3 v=galactic*sight(q);
  vec3 o=diskEye;
  float r=length(o);
  vec3 foot=o-v*min(0.,dot(o,v));
  float d=length(foot);
  if(d>2.31){gl_FragColor=vec4(0.);return;}
  vec3 light=bulgeLight(o,v);
  if(r<.68){
    vec4 mist=texture2D(mistMap,q);
    light=(light+mist.rgb)*transmittance(mist.a);
  }
  light=disk(o,v,light);
  if(r<.56){
    float w=1.-smoothstep(.21,.56,r);
    vec3 dust=ridge(o,v,.0018,223.,1.)+.91*ridge(o,v,-.025,115.,2.)+
      .84*ridge(o,v,-.083,51.,3.)+.62*ridge(o,v,-.166,24.,4.);
    vec3 glow=vec3(.091,.044,.027)*dust.y+vec3(.041,.067,.117)*dust.z;
    light=light*transmittance(1.61*w*dust.x)+w*glow*transmittance(.76*dust.x);
  }
  light*=1.-smoothstep(1.46,2.31,d);
  // A long exposure cannot resolve every star. Preserve the fine grain
  // in the near field without locking it to the screen as we pull back.
  float depth=max(.006,abs(dot(o,v)));
  vec3 p=o+v*depth;
  float px=depth/focal;
  vec4 a=eddy(p*267.,px*263.);
  vec4 b=eddy(p*841.+a.zwy,px*848.);
  vec4 c=eddy(p*2768.+b.xyw,px*2687.);
  light*=exp2(.35*a.w+.25*b.y+.32*c.z);
  gl_FragColor=vec4(light*exterior,sat(dot(light,vec3(2.,3.,2.)))*exterior);
}
