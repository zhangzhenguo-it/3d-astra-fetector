// Offsets from the visited protostar. Use the same warped cloud in the
// gas integral and along each disk's ray to the camera.
uniform highp sampler3D filaments;
uniform float factory;
vec4 strandAt(vec3 p,out vec4 warp){
  warp=textureLod(stir,tumble*p*.46+vec3(.74,.21,.91),.54);
  vec3 at=p+.151*(warp.gbr-.5);
  vec4 value=textureLod(filaments,at*.25+.5,0.);
  return value*(1.-smoothstep(1.55,1.96,length(p)));
}
float extinction(vec4 strand,vec4 warp){
  return (2.31*strand.r+3.15*strand.a)*(.31+1.38*warp.r);
}
float openingAt(vec3 start,vec3 center){
  return smoothstep(.14,.88,length(start)/(.19+length(center)));
}
float foregroundColumn(vec3 start,vec3 delta){
  float tau=0.;
  for(int i=0;i<22;i++){
    vec4 warp;
    vec4 cloudlet=strandAt(start+delta*((float(i)+.5)/22.),warp);
    tau+=extinction(cloudlet,warp);
  }
  return tau*length(delta)/22.;
}
