uniform sampler2D grain;
uniform vec3 pole;
uniform float outerR;
uniform float diskPower;
uniform float gasTime;
uniform float pixel;

// Differentially advected plasma in log-polar coordinates. Re-seed two
// overlapping time intervals alternately before the shear can wind a
// turbulent patch into a circle. The envelope is C1 at both seams.
vec3 whirl(float az,float rho,float age,float footprint,float seed){
  float kepler=exp(-1.5*rho);
  // Slow down the inner few milliseconds. At larger radii gradually
  // use a faster local clock to resolve transport across five decades.
  float omega=1.85*kepler+.39*exp(-.47*rho)+.048;
  float f=age*omega;
  float spiral=az-f+rho*1.41;
  float v=rho+.036*f;
  float lod=log2(max(1.,footprint*14.));
  vec3 p=vec3(cos(spiral),sin(spiral),v*2.27);
  vec2 swell=flow(p*.074+seed,lod).ba-.5;
  vec2 tear=flow(p*vec3(.145,.145,.574)+swell.x*.013-seed,lod+.28).ba-.5;
  float fold=.064*swell.x+.024*tear.x+.013*tear.y;
  float yaw=spiral+.18*swell.y+fold;
  vec3 q=vec3(cos(yaw),sin(yaw),(v+fold)*4.);
  vec4 eddy=flow(q*.219+seed,lod+.58);
  float streak=textureLod(grain,vec2((yaw+eddy.a*.062)/TAU,(v+fold)*.69+seed),
    log2(max(1.,205.*footprint))).r-.5;
  float fine=textureLod(grain,vec2(2.*yaw/TAU,(v+fold+.007*eddy.b)*2.35+seed),
    log2(max(1.,681.*footprint))).r-.5;
  float lanes=sin((v+fold*.57)*62.+.9*eddy.r+seed*23.);
  float knot=.42*swell.x+.31*swell.y+.28*tear.x+.46*(eddy.b-.5)+.27*(eddy.g-.4);
  float filament=.34*tear.y+.22*(eddy.r-.57)+.55*streak+.34*fine+
    .094*lanes*exp(-footprint*32.);
  return vec3(knot,filament,fold);
}
// p is the radial unit direction at the intersection. h is the signed
// angular momentum of the ray about the disc normal. The Doppler factor
// includes both gravitational redshift and orbital time dilation.
vec4 accretion(vec3 p,float r,float h,float incidence,float footprint){
  float rho=log(max(1.,r/6.));
  float az=atan(p.y,p.x);
  float u=fract(gasTime*.212);
  vec3 a=whirl(az,rho,(u-.5)*4.717,footprint,.133);
  vec3 b=whirl(az,rho,(fract(u+.5)-.5)*4.717,footprint,.594);
  vec3 field=mix(b,a,.5-.5*cos(TAU*u));
  float ring=field.z+.041*sin(rho*9.81-gasTime*.63)*exp(-14.*footprint);
  float region=.74+.19*cos(rho*7.67+ring*5.)+.11*sin(rho*19.3+ring*3.);
  float hot=smoothstep(.22,.71,field.x+.56*field.y);
  float turbulence=exp2(1.94*field.x+1.48*field.y)*region;
  // Thin disc outside the Schwarzschild ISCO. The fading emission
  // inside it is from infall, not a stable circular orbit.
  float inner=smoothstep(4.82,6.23,r+field.z*4.);
  float edge=1.-smoothstep(.46,1.,r/outerR+field.z*1.18);
  float beta=h/(r*sqrt(r));
  float g=sqrt(max(.10,(1.-3./r)/(1.-2./observerR)))/max(.41,1.+beta);
  float shift=clamp(g,.38,1.73);
  float temp=clamp(pow(6./r,.38)*shift+.093*field.x+.079*hot,0.,1.4);
  // Scientific false colour. Shift the soft X-ray peak through gold,
  // pearl and electric blue. Preserve contrast on the receding side.
  vec3 color=mix(vec3(.43,.055,.011),vec3(1.47,.493,.1),smoothstep(.025,.43,temp));
  color=mix(color,vec3(2.,1.21,.49),smoothstep(.43,.86,temp));
  color=mix(color,vec3(1.96,2.37,2.73),smoothstep(.81,1.31,temp));
  color+=hot*vec3(.89,.72,.48);
  // Zooming in progressively isolates the inner, high-energy band. The
  // cooler outskirts of the flow then fade from the composite, exposing
  // the deflected background in the optical channel.
  float band=26.+.132*observerR*sqrt(smoothstep(52.,930.,observerR));
  float hotDisk=1./(1.+pow(r/band,3.4));
  float outerBoost=smoothstep(4.8,11.8,log(observerR));
  float radial=mix(pow(6./r,1.12),.244+.43*pow(6./r,.32),outerBoost);
  float doppler=pow(shift,3.);
  float lobe=.51+.49*sqrt(clamp(incidence,0.,1.));
  float intensity=radial*doppler*turbulence*lobe*(1.17+1.76*hot);
  float tau=.48+1.32*exp2(field.x+field.y*.42);
  float opacity=(1.-exp(-tau/max(.41,incidence)))*inner*edge*hotDisk;
  return vec4(color*intensity*opacity,opacity);
}

// Integrate a translucent, vertically extended corona on the same curved
// paths as the disc. ds/dphi = r²/b in affine units. Clip the integral at
// the first opaque disc crossing or the horizon, whichever comes first.
vec3 corona(Orbit orbit,vec3 eye,vec3 tangent,float stop){
  #ifdef LOW_POWER
    const int samples=7;
  #else
    const int samples=12;
  #endif
  float dt=min(stop,5.1)/float(samples);
  vec3 col=vec3(0.);
  for(int i=0;i<samples;i++){
    float phi=(float(i)+.5)*dt;
    float r=orbit.b/max(1.e-5,geodesicQ(orbit,phi));
    vec3 d=eye*cos(phi)+tangent*sin(phi);
    float z=dot(d,pole),h=abs(z);
    float l=log(max(1.,r));
    float a=gasTime*.32-l;
    vec2 xy=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xy;
    vec3 loc=vec3(xy*(.064+.026*l),z*.235+.008*gasTime);
    vec2 folds=flow(loc,0.).ba-.5;
    vec2 plasma=flow(loc.zxy*2.01+.032*folds.x-l*.067,0.).ba-.5;
    float cloud=max(.08,.73+folds.x+.62*folds.y+.85*plasma.x+.38*plasma.y);
    float path=min(5.9,dt*r*r/max(.05,orbit.b));
    float shell=exp(-abs(r-7.92)*.175)*smoothstep(2.6,5.72,r);
    float belt=exp(-8.3*h*h);
    float hot=exp(-3.72*abs(h-.364))*shell*cloud;
    float spine=exp(-56.*(1.-h))*exp(-r*.052)*smoothstep(2.8,7.3,r);
    vec3 light=vec3(.053,.016,.0042)*belt*shell+
      vec3(.006,.016,.051)*hot+vec3(.055,.168,.44)*spine;
    col+=light*cloud*path;
  }
  return col;
}
