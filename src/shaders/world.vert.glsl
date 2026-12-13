varying vec2 coord;
varying vec3 pos;
varying vec3 normalV;
varying vec3 local;
uniform sampler2D relief;
void main(){
  coord=uv;
  vec3 p=position;
  #ifdef MOON
    p*=1.+(texture2D(relief,uv).b-.305)*.01885;
  #elif defined(MARS)
    p*=1.+(texture2D(relief,uv).b-.30)*.01699;
  #elif defined(MERCURY)
    p*=1.+(texture2D(relief,uv).b-.50)*.01295;
  #endif
  local=p;
  normalV=normalize(normalMatrix*normal);
  vec4 v=modelViewMatrix*vec4(p,1.);
  pos=v.xyz;
  gl_Position=projectionMatrix*v;
}
