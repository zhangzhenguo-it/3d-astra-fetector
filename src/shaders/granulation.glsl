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
