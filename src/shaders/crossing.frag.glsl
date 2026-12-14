varying vec3 tint;
void main(){
  vec2 p=gl_PointCoord-.5;
  float r=dot(p,p);
  gl_FragColor=vec4(tint*(exp(-66.*r)+.064*exp(-14.*r)),1.);
}
