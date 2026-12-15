centroid varying vec2 uvWind;
centroid varying vec3 flux;
void main(){
  float d=dot(uvWind*uvWind,vec2(4.67,2.97));
  gl_FragColor=vec4(flux*max(0.,exp(-d)-.009),0.);
}
