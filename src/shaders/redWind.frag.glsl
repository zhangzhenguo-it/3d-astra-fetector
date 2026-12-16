varying vec3 sampleAt;
varying vec4 tint;
varying vec3 ribbon;
void main(){
  float u=ribbon.y;
  vec3 p=sampleAt*(1.-age*.00044);
  vec4 wisps=texture(turbulence,p*4.65+vec3(.13,-.018*age,.34))-.5;
  float x=ribbon.x+wisps.r*.48;
  float strand=exp(-5.5*x*x)+.43*exp(-62.*x*x);
  float fade=(1.-smoothstep(.38,1.,u))*smoothstep(.0,.158,u);
  float flow=.38+.79*smoothstep(-.12,.34,sin(u*14.-age*.81+ribbon.z*8.)*.22+wisps.a);
  gl_FragColor=vec4(tint.rgb*(tint.a*strand*fade*flow),1.);
}
