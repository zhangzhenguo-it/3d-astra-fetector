centroid varying vec3 place;
centroid varying vec3 normalFront;
centroid varying float stream;
flat varying float stratum;
centroid varying float weight;

// Pixel average of a narrow emissive fold, including at grazing angles.
float strand(float x,float spread){
  float variance=1.+spread*spread/6.;
  return exp(-x*x/variance)*inversesqrt(variance);
}
void main(){
  // Use covered sample positions on thin triangles. Extrapolating a
  // negative distance at an uncovered pixel centre feeds exponentially
  // large values into the glow pass.
  float d=clamp(stream,0.,1.63);
  vec3 sight=place-observer;
  vec3 ray=sight*inversesqrt(max(1.e-12,dot(sight,sight)));
  float time=(age-420.)*.41;
  vec3 p=place-apex;
  vec3 motion=vec3(.29,.67,-.37)*(6.8*d-time);
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  // The path within a thin emitting layer shrinks to zero at the
  // observer. Suppress its grazing singularity as we fly through.
  float vis=visibleGas(place)*smoothstep(.025,.209,length(sight));
  vec4 a=eddy(p*9.+motion,13.*pixel);
  vec4 b=eddy(p*27.+motion*2.16+1.5*a.xyz,38.*pixel);
  // The hot contact carries the fine turbulence. In the two weaker
  // radiative skins we see its larger structures through the outflow.
  vec4 c=vec4(0.),e=vec4(0.);
  if(stratum==0.){
    c=eddy(p*69.+motion*4.14+2.*b.ywx,107.*pixel);
    e=eddy(p*184.+motion*6.3+1.71*c.yzw,256.*pixel);
  }
  float folds=.47*a.y+.32*b.z+.26*c.w+.15*e.x;
  float width=length(vec2(dFdx(folds),dFdy(folds)));
  float filaments=strand(17.*folds,17.*width)+.38*strand(36.*(folds-.13),36.*width);
  vec3 n=normalFront+.21*a.xyz+.12*b.yzw;
  float side=abs(dot(n,ray))*inversesqrt(max(1.e-6,dot(n,n)));
  float rim=.258/sqrt(.017+sq(side));
  float cooling=exp(-d*2.84);
  float temp=sat(.73*cooling+.42*b.y+.18*c.w+.16*stratum);
  float density=exp2(2.26*(.73*a.w+.42*b.w+.26*c.y+.18*e.z));
  vec3 ion=mix(vec3(.87,.103,.195),vec3(.046,.65,1.41),temp);
  vec3 light=mix(vec3(.29,.452,.91),ion,xray);
  light+=vec3(.67,.89,1.43)*filaments*.63;
  float falloff=1.-smoothstep(.67,1.57,d);
  float power=(.039+.286*xray)*nearPair*vis*density*falloff*(.25+cooling);
  vec3 flux=light*(.15+rim)*power*clamp(weight,0.,1.64);
  if(any(isnan(flux))||any(isinf(flux)))discard;
  gl_FragColor=vec4(flux,1.);
}
