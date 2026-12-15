// Dust lanes in the bulge, sampled by direction. The lens and the
// direct view evaluate the same emitting sky, including the extinction.
vec3 bulge(vec3 v,vec3 location,float pixel){
  vec3 p=34.*v+.052*location;
  vec4 a=eddy(p*.311,12.*pixel);
  vec4 b=eddy(rotateField*(p*.783)+1.94*a.zxy,34.*pixel);
  vec4 c=eddy(rotateField*(p.zxy*2.14)+1.69*b.yzw,93.*pixel);
  vec4 d=eddy(p*5.48+1.92*c.yzw,228.*pixel);
  float dark=a.y+1.12*b.z+.66*c.x+.39*d.y;
  float lane=dot(v,vec3(-.238,.954,.184))+.24*a.x+.16*b.w+.047*c.w;
  float ridge=exp(-3.74*abs(lane));
  float wisps=.72+.8*a.w+.66*b.y+.55*c.z+.32*d.x;
  float dust=exp(-1.4*max(0.,dark+.07)*(.62+ridge));
  vec3 bright=mix(vec3(.011,.029,.067),vec3(.117,.051,.016),ridge)*(.092+.29*ridge);
  return (bright*max(.02,wisps)*dust+vec3(.0009,.0012,.0029))*vec3(dust*.19+.81,dust*.4+.6,dust*.61+.39);
}
