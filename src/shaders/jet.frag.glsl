varying vec4 gas;
varying vec3 gain;
uniform sampler2D grain;
uniform float pulseTime;
void main(){
  float u=gas.y;
  float t=pulseTime;
  float head=u-.481*t;
  vec2 p=vec2(gas.z*.037+gas.x*.0038,head*.0041);
  float warp=texture2D(grain,p).r-.5;
  float knot=texture2D(grain,p*vec2(2.23,2.36)+warp*.0016).r;
  float lace=texture2D(grain,p*vec2(5.29,7.5)+.0019*warp).r;
  float shock=smoothstep(.47,.97,.51+.49*sin(head*5.7+3.4*warp+sin(t*1.32-u)));
  float width=gas.x+.16*warp;
  float v=exp(-width*width*4.1)*(1.-smoothstep(.63,1.,abs(gas.x)));
  float knots=.16+.69*knot+.33*lace+.32*warp;
  float core=gas.w<.5?exp(-width*width*34.)*(.56+.7*shock):0.;
  vec3 color=mix(gain,gain.bgr,.19*shock)*v*(.29+.91*knots*knots+shock*.81);
  color+=core*(.49+knot)*mix(gain,vec3(gain.b),.61);
  gl_FragColor=vec4(color,1.);
}
