varying vec3 local;
varying vec3 pos;
void main(){
  local=normalize(position);
  vec3 point=local*(1.+level(local)*detail);
  vec4 view=modelViewMatrix*vec4(point,1.);
  pos=view.xyz;
  gl_Position=projectionMatrix*view;
}
