attribute float gravity;
varying vec3 at;
varying vec3 gradient;
varying float weight;
void main(){
  vec3 d=normalize(position);
  at=position+normal*corrugation(d)*detail;
  gradient=normal;
  weight=gravity;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
  gl_Position.xy*=zoom;
}
