varying vec4 spread;
varying vec3 flux;
void main(){
  vec2 p=gl_PointCoord-.5;
  vec2 shape=exp(-dot(p,p)*spread.xy);
  gl_FragColor=vec4(flux*dot(spread.zw,shape),1.);
}
