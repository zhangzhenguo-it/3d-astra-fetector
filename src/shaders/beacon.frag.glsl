uniform vec3 tint;
uniform float strength;
uniform float focus;
varying vec2 p;
void main(){
  float r=length(p);
  float core=exp(-r*r*focus);
  float ghost=.19*exp(-r*14.)+.015*exp(-r*3.62);
  float w=max(fwidth(p.x),1.e-6);
  float spike=.24*lineLight(p.y,217.,w)*exp(-abs(p.x)*7.54)+
    .079*lineLight(p.x,217.,w)*exp(-abs(p.y)*10.);
  vec2 diag=abs(vec2(p.x+p.y,p.x-p.y));
  spike+=.072*lineLight(min(diag.x,diag.y),163.,w*1.4142)*exp(-11.43*r);
  vec3 light=(tint*(ghost+spike)+mix(tint,vec3(1.),.36)*core*1.55);
  gl_FragColor=vec4(strength*light*(1.-smoothstep(.64,1.,r)),1.);
}
