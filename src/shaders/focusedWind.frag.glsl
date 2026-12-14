varying vec3 uvw;
varying vec3 emission;
varying float strength;
void main(){
  float u=uvw.y;
  float p=u-.12*pulseTime;
  vec3 q=vec3(uvw.z*.119,uvw.x*.018,p*.15);
  vec2 cell=flow(q,0.).ba;
  float f=flow(q*vec3(1.86,3.6,4.5)+cell.y*.018,0.).a;
  float axis=uvw.x+.36*(cell.x-.5);
  float veil=exp(-4.5*axis*axis)*(1.-smoothstep(.75,1.,abs(uvw.x)));
  float knots=.17+.92*smoothstep(.23,.82,cell.x*.61+cell.y*.17+f*.42);
  float a=smoothstep(.009,.143,u)*(1.-smoothstep(.64,1.,u));
  gl_FragColor=vec4(emission*(strength*a*knots*veil),1.);
}
