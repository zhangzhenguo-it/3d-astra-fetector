attribute vec4 sheet;
varying vec3 dust;
varying vec3 st;
varying float delay;
void main(){
  vec2 q=position.xy;
  float x=q.x,y=q.y;
  float shape=sin(x*3.8+sheet.y)+.33*sin(x*8.4-.73*sheet.y);
  vec3 p=vec3(2.6*x,1.22*y+.68*sheet.y+.39*shape,
    .32*sheet.y-.24*x+.125*shape+.42*y+.11*sin(7.*y+4.*x+sheet.z*1.6));
  p+=.12*shear(p*3.8+sheet.y);
  vec3 at=echoCentre+p;
  // Relative travel time to a distant observer on +Z. Only the light
  // sweeps along the folds. The dust stays put in every frame.
  delay=length(at)-at.z-length(echoCentre)+echoCentre.z;
  dust=p;
  st=vec3(q,sheet.x);
  vec3 v=(modelViewMatrix*vec4(at,1.)).xyz;
  gl_Position=projectGas(v);
}
