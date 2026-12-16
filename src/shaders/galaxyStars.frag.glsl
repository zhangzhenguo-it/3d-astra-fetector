varying vec3 power;
varying vec3 psf;
void main(){
  vec2 xy=gl_PointCoord-.5;
  float q=dot(xy,xy)*psf.x;
  float spot=exp(-q)+(.059+.039*psf.y)*exp(-.207*q);
  if(psf.y>.01){
    vec2 arm=abs(xy)*psf.z;
    spot+=psf.y*.237*exp(-min(arm.x,arm.y)*2.4-5.6*length(xy));
  }
  gl_FragColor=vec4(power*spot,1.);
}
