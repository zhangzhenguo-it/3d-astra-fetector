uniform float zoom;
varying vec3 at;
void main(){
  at=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position.xy*=zoom;
}
