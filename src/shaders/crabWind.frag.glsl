varying vec2 ribbon;
varying vec4 coords;
varying vec3 colour;
void main(){
  float x=ribbon.x;
  #ifdef STREAM
    float alpha=exp(-4.72*dot(ribbon,ribbon));
    gl_FragColor=vec4(colour*alpha,1.);
  #else
    vec3 p=coords.xyz+vec3(.42,1.33,.86)*x;
    vec4 grain=flow3(p*1.89);
    vec4 fibre=flow3(p*5.78+grain.zww*1.38);
    float d=x+.23*(grain.w-.5)+.102*(fibre.z-.5);
    float filigree=1.08+.62*(grain.z-.5)+.54*(fibre.w-.5)+.31*bell(fibre.x*7.);
    float core=bell(2.8*d)+.31*bell(6.9*d)+.1*bell(1.51*d);
    float alpha=(1.-smoothstep(.57,1.,abs(x)))*core*filigree;
    gl_FragColor=vec4(colour*alpha,1.);
  #endif
}
