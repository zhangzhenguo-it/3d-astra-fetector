varying vec3 dust;
varying vec3 st;
varying float delay;
void main(){
  float time=mix(-.93,.91,smoothstep(43.,66.,age));
  float lag=time-delay;
  float light=smoothstep(-.046,.04,lag)*exp(-max(0.,lag)*4.9);
  vec3 p=vec3(dust.x*.78,dust.y*3.7,dust.z*6.2);
  vec4 a=flow3(p*2.3),b=flow3(p*8.1+a.zww*3.6),c=flow3(p*27.+b.zww*2.3);
  float fold=bell((b.x-.061)*7.3)+.49*bell(7.*c.x);
  float envelope=1.-smoothstep(.42,1.,length(st.xy)+.22*(a.z-.5));
  float depth=smoothstep(.13,.71,.56*a.w+.21*b.z+.23*c.w);
  float heat=(.018+light*.9+.18*bell(lag*28.))*(.123+.486*depth+fold);
  vec3 cold=mix(vec3(.079,.272,.473),vec3(.213,.67,.76),depth);
  vec3 warm=mix(vec3(.92,.311,.054),vec3(1.6,1.13,.63),fold*.66);
  vec3 col=mix(cold,warm,smoothstep(-.31,.53,st.z-.63*lag-.15));
  float response=smoothstep(15.,37.,age)*(1.-smoothstep(72.,91.,age));
  gl_FragColor=vec4(col*level*heat*envelope*depth*response,1.);
}
