varying vec3 arc;
varying vec3 q;
void main(){
  float t=clock*.12;
  float warp=field(q*161.+t*2.);
  float thread=field(q*293.+warp*1.89-t*3.);
  float z=arc.x;
  float bead=.5+.5*sin(z*19.-arc.y*2.6+warp*.74);
  float moving=exp(-pow(abs(fract(arc.y*.103+warp*.059)-z)*12.,2.));
  float power=(.11+.75*warp+.45*thread)*(.16+.41*bead+moving*.76);
  vec3 colour=mix(limb,flame,.33+.42*thread)+arc.z*burst*vec3(2.,2.3,3.1);
  #ifdef BARNARD
  power*=.47+.24*arc.z;
  #endif
  gl_FragColor=vec4(colour*power*detail*1.67,1.);
}
