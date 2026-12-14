varying vec3 energy;
varying float edge;
void main(){
  gl_FragColor=vec4(energy*exp(-4.67*edge*edge),1.);
}
