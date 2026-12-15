// Integrated light from stars below the camera's resolving limit.
// The axes and radii are in the same light-year frame as the point field.
vec3 diskFrame(vec3 p){
  return vec3(p.x,p.y-.158*p.x+.054*p.z,p.z);
}
// Integral of a softened density (1 + r²)^-2 from the observer to
// infinity. The near-side factor keeps the glow anchored during a pass.
float columnLight(vec3 p,vec3 v,vec3 axes){
  vec3 a=p/axes,b=normalize(v/axes);
  float t=-dot(a,b);
  vec3 foot=a+t*b;
  float g=inversesqrt(1.+dot(foot,foot)),u=t*g;
  return g*g*g*(.5+.31830989*(atan(u)+u/(1.+u*u)));
}

// Sheared, rippled lanes at different depths. Each ray meets the same
// ridges whether it comes from unresolved light or an individual star.
vec3 lane(vec3 ray,float range,vec4 plane,float scale){
  float w=dot(ray,plane.xyz);
  if(w>=-.11)return vec3(0.);
  float t=(plane.w-dot(eye,plane.xyz))/w;
  if(t<=0.||t>=range)return vec3(0.);
  float f=smoothstep(0.,5.,t)*smoothstep(.11,.56,-w)*smoothstep(0.,2.,range-t);
  vec3 p=diskFrame(eye+t*ray);
  vec3 q=p*vec3(.106,.31,.18)*scale;
  float pixel=t*scale/focal;
  vec4 a=eddy(q,pixel*.27);
  vec4 b=eddy(rotateField*(q*2.31)+1.56*a.yzw,pixel*.71);
  vec3 folds=q*4.9+1.91*a.wyz+1.45*b.zyx;
  vec4 c=eddy(folds,1.71*pixel);
  vec4 d=eddy(rotateField*(folds*2.13)+1.64*c.wxy,pixel*4.2);
  vec4 e=eddy(folds.yzx*4.86+1.94*d.xyz,pixel*11.);
  vec4 h=eddy(folds*11.2+1.46*e.zwx,pixel*27.);
  float filament=.81*b.w+.52*c.y+.37*d.y+.23*e.w+.12*h.z;
  float wrinkled=.62*c.z+.45*d.x+.27*e.y+.143*h.w;
  float v=q.y+.61*sin(.614*q.x+.63*q.z)+1.37*a.w+1.1*b.z+.6*c.w+.315*d.x+.139*e.y+.064*h.w;
  float bend=scale>1.?2.12+.19*q.x+.59*sin(.83*q.x):
    -1.26-.11*q.x-.48*cos(1.26*q.x);
  float y=v-bend;
  float pile=exp2(3.42*(a.x+.86*b.w+.63*c.y+.44*d.z+.21*e.z+.143*h.x));
  float chasm=.78*sin(1.34*q.x+.41*q.y+2.6*a.z);
  float ribbons=bell((y-.57*chasm)*1.57)+.61*bell((y-.81-.73*filament+chasm)*3.1)+
     .57*bell((y+.45+.86*wrinkled)*6.17);
  float lace=bell(12.*filament)+.71*bell(14.*wrinkled);
  float haze=.51*bell(y*.63)+.088*bell(.3*v);
  // Fainter knots collect between the main obscuring filaments.
  // Keep the colour and extinction tied to the same material.
  float drift=.54*a.x+.57*b.z+.41*c.w+.29*d.w+.17*e.x+.1*h.y;
  float veil=bell(.19*v)*exp2(3.41*drift);
  float tau=(haze+1.94*ribbons+.48*lace*haze)*pile+.061*veil;
  float edge=bell((y+chasm+filament)*2.06);
  float knot=exp2(3.17*(a.z+.75*b.y+.6*c.z+.35*d.x+.19*e.x));
  float shell=.41*bell((drift+.23*wrinkled)*12.)+.67*bell((filament+.33*drift)*10.);
  float glints=knot*(.19+lace)*(haze+.43*edge)+.12*veil*(.28+shell);
  return f*vec3(tau,glints,lace*ribbons);
}
vec3 nuclearLane(vec3 ray,float d){
  return lane(ray,d,vec4(.14,-.25,1.,16.),.69)+
    lane(ray,d,vec4(-.24,.21,1.,4.3),1.53);
}
vec3 transmitted(float optical){
  return exp(-vec3(.8,1.16,1.58)*optical);
}
vec4 nucleus(vec3 dir){
  vec3 o=diskFrame(eye),r=diskFrame(dir);
  float distanceLY=length(eye);
  float outer=smoothstep(22.,112.,distanceLY);
  float light=smoothstep(9.,29.,distanceLY);
  float cusp=columnLight(o,r,vec3(1.79,1.25,1.46));
  float core=columnLight(o,r,vec3(8.9,5.35,7.02));
  float warm=columnLight(o,r,vec3(18.6,10.8,16.4));
  float disk=columnLight(o,r,vec3(81.,8.42,53.));
  float shelf=columnLight(o,r,vec3(98.,26.,69.));
  vec3 band=nuclearLane(dir,10000.);
  vec3 scatter=transmitted(band.x);
  vec3 young=vec3(2.34,2.57,3.34)*cusp;
  vec3 middle=vec3(.65,.342,.124)*core+vec3(.167,.071,.043)*warm;
  vec3 amber=vec3(.159,.071,.032)*disk+vec3(.019,.027,.065)*shelf;
  vec3 emit=(young+middle)*(.32+.68*light)+amber*(.12+.88*outer);
  emit*=.288+.97*outer;
  vec3 p=eye-dir*dot(eye,dir);
  float rim=.5+.5*sin(.143*p.x+1.3*p.y/(1.+.07*distanceLY)+.46*p.z);
  vec3 skin=mix(vec3(.024,.083,.21),vec3(.186,.064,.019),rim);
  skin*=.12*light+.28*outer+.36*warm;
  vec3 lit=emit*scatter+skin*(.56*band.y+.14*band.z)*exp(-.76*band.x);
  return vec4(lit,1.-scatter.g);
}
