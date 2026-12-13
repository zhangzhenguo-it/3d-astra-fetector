varying vec3 pos;
varying vec3 normalV;
uniform vec3 sunlight;
uniform vec3 haze;
uniform float atmo;
uniform float fade;
uniform float width;
#ifdef TERRAN
uniform vec3 earthCenter;
#endif
void main(){
  vec3 N=normalize(normalV);
  vec3 V=normalize(-pos);
  float d=(length(cross(N,V))*1.13-1.)/width;
  d=max(0.,d);
  float nl=dot(normalize(N-V*dot(N,V)),sunlight);
  float dusk=pow(max(0.,1.-abs(nl)),8.);
  float lit=smoothstep(-.24,.32,nl);
  float intensity=(.53*exp(-d*1.2)+.19*exp(-d*.44)+.5*exp(-d*5.))*atmo;
  vec3 tint=haze*(.1+lit);
  #ifdef TERRAN
    // From inside the atmosphere an upward-looking ray can have its
    // closest point behind the lens. Do not reflect the limb into the sky.
    intensity*=smoothstep(0.,.075,dot(-V,normalize(earthCenter)));
    tint+=vec3(.94,.29,.044)*dusk*exp(-d*1.4);
    tint+=vec3(.17,.31,.34)*exp(-d*4.)*(lit+.23);
  #endif
  gl_FragColor=vec4(tint*intensity*fade,1.);
}
