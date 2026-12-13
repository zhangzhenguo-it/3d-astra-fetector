uniform sampler2D heights;
uniform float gain;
varying vec2 tex;
varying vec3 eye;
varying vec3 q;
varying vec3 n;
void main(){
  float height=texture2D(heights,uv).r-.48;
  vec3 p=position*(1.+gain*height);
  vec4 v=modelViewMatrix*vec4(p,1.);
  eye=-v.xyz;
  n=normalMatrix*normal;
  q=position;
  tex=uv;
  gl_Position=projectionMatrix*v;
}
