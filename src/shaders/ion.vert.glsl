varying vec3 vPoint;
varying vec3 vEye;
void main(){
  vPoint=position;
  vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
