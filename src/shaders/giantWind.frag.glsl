varying vec3 ribbon;
varying float intensity;
void main(){
  float s=ribbon.y;
  vec3 p=vec3(ribbon.z*.086,ribbon.x*.013,s*.087-days*.009);
  vec2 gasFlow=gas(p).ba-.5;
  float filament=gas(p*vec3(1.8,4.7,3.4)+gasFlow.x*.012).b;
  float side=ribbon.x+.31*gasFlow.y;
  float alpha=exp(-side*side*4.3)*(1.-smoothstep(.61,1.,abs(ribbon.x)))*
    smoothstep(0.,.16,s)*(1.-smoothstep(.35,1.,s));
  alpha*=.08+smoothstep(.17,.78,filament*.62+gasFlow.x*.71+.15);
  vec3 colour=mix(vec3(1.62,.54,.092),vec3(.916,.139,.03),s);
  gl_FragColor=vec4(colour*alpha*intensity,1.);
}
