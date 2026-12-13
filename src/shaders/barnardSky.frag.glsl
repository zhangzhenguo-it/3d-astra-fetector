varying vec3 normalV;
varying vec3 pos;
varying vec3 local;
void main(){
  vec3 v=normalize(-pos),n=normalize(normalV);
  #ifdef MESA
    float sun=dot(n,light);
    float cloud=storm(normalize(local));
    float opacity=clamp((cloud+.26*cloud*cloud)*.74,0.,.71);
    float depth=dot(n,v);
    float twilight=smoothstep(-.237,.426,sun);
    vec3 dust=mix(vec3(.079,.04,.027),vec3(.987,.646,.37),twilight);
    dust*=.71+.54*sun+.43*cloud;
    gl_FragColor=vec4(dust,opacity*smoothstep(0.,.24,depth));
  #else
    vec3 ray=n-v*dot(n,v);
    float h=max(0.,length(ray)*1.074-1.);
    float day=dot(normalize(ray),light);
    float level=exp(-h*137.)+.23*exp(-h*53.);
    float lightness=.076+smoothstep(-.44,.57,day);
    #ifdef SALT
      vec3 tint=mix(vec3(.047,.249,.633),vec3(.293,.648,1.34),smoothstep(.32,.82,day));
    #else
      vec3 tint=mix(vec3(.14,.048,.032),vec3(.745,.327,.064),smoothstep(-.09,.71,day));
    #endif
    gl_FragColor=vec4(tint*level*lightness*(1.-smoothstep(.039,.073,h)),1.);
  #endif
}
