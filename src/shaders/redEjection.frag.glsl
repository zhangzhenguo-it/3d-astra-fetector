varying vec4 band;
varying vec3 flow;
varying vec3 energy;
void main(){
  float u=band.y;
  vec4 a=textureLod(turbulence,flow,0.)-.5;
  float f=textureLod(turbulence,flow.zxy*3.81+a.rgb*.34,1.).a;
  float ridge=abs(band.x+.83*a.r+.24*(f-.5));
  float line=exp(-5.1*ridge*ridge)+.73*exp(-31.*ridge*ridge);
  float fine=textureLod(turbulence,flow.yzx*11.25+a.gbr*.78,2.).a;
  float emit=smoothstep(-.19,.52,a.a+f*.45+.31*sin(u*16.+band.z-age*.36));
  float tufts=textureLod(turbulence,flow*.448+vec3(0.,band.z,.4),0.).r;
  emit*=.24+1.59*smoothstep(.22,.78,tufts);
  emit*=.34+1.11*smoothstep(.039,.77,fine+.63*a.b);
  float edge=1.-smoothstep(.62,1.,u);
  float light=edge*line*band.w*emit;
  gl_FragColor=vec4(energy*light,1.);
}
