varying vec2 uv0;
varying vec3 energy;
varying vec4 local;
void main(){
  float s=dot(uv0,uv0);
  if(s>=1.)discard;
  float texel=1.;
  if(local.w>.02){
    vec3 p=local.xyz+vec3(uv0*3.2,uv0.y-uv0.x);
    vec2 n=flow3(p).zw-.5;
    vec4 m=flow3(p*3.8+vec3(n*2.9,0.));
    float smoke=1.+n.x*1.17+n.y*.85+.71*(m.w-.5);
    float ridge=bell(m.x*5.);
    texel=mix(1.,max(.04,smoke*.88+.87*ridge),local.w);
  }
  float core=exp(-6.2*s)+.125*exp(-2.9*s);
  gl_FragColor=vec4(max(energy,vec3(0.))*core*texel*(1.-smoothstep(.59,1.,s)),1.);
}
