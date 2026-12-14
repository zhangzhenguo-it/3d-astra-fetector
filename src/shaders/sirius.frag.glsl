varying vec3 local;
varying vec3 normalV;
varying vec3 pos;
uniform float power;
void main(){
  vec3 p=normalize(local);
  float mu=clamp(dot(normalize(-pos),normalize(normalV)),0.,1.);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  gl_FragColor=vec4(power*photosphere(p,mu,footprint),1.);
}
