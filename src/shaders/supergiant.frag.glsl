varying vec3 at;
varying vec3 gradient;
varying float weight;
void main(){
  vec3 d=normalize(at),n=normalize(gradient);
  vec3 toEye=normalize(observer-at);
  vec3 facet=normalize(cross(dFdx(at),dFdy(at)));
  float mu=clamp(dot(n,toEye)+.3*dot(facet-n,toEye),0.,1.);
  float lod=max(-1.65,log2(max(length(dFdx(d)),length(dFdy(d)))*116.));
  gl_FragColor=vec4(blueFire(d,mu,weight,lod)*donorPower*resolved,1.);
}
