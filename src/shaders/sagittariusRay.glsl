uniform vec3 observerUnit;
uniform float flare,phaseTime;
uniform mat3 equator;

Orbit trace(vec2 uv,out vec3 tangent){
  vec3 dir=sight(uv);
  float c=dot(-observerUnit,dir);
  vec3 side=dir+c*observerUnit;
  float s=length(side);
  tangent=side/max(1.e-8,s);
  return nullRay(c,s);
}
vec3 redshifted(vec3 d,float r,float h,float textureHeat){
  // Circular speed outside 6M with a continuous taper into the plunge.
  // h is the signed axial angular momentum of the back-traced ray.
  float shift=sqrt(max(.107,1.-3./r)/(1.-2./observerR))/max(.46,1.+h*inversesqrt(r*r*r));
  shift=clamp(shift,.36,1.71);
  float temp=clamp(shift*pow(6.4/r,.43)+.13*textureHeat,0.,1.48);
  vec3 gold=mix(vec3(.285,.021,.033),vec3(1.71,.311,.046),smoothstep(.25,.77,temp));
  gold=mix(gold,vec3(1.69,.86,.259),smoothstep(.78,1.22,temp));
  gold=mix(gold,vec3(1.23,1.34,1.39),smoothstep(1.17,1.52,temp));
  return gold*pow(shift,2.47);
}
