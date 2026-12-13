attribute vec3 radial;
attribute vec3 strand;
attribute vec3 crossAxis;
uniform float clock;
uniform float burst;
varying vec3 arc;
varying vec3 q;
void main(){
  float t=clock*.23;
  float k=strand.x;
  float phase=t*1.29+strand.y;
  float loop=sin(k*3.14159265);
  float surge=1.+.123*sin(phase)+burst*strand.z*1.41;
  float height=length(position)-1.;
  vec3 p=normalize(position);
  p+=crossAxis*(.0112*sin(3.*phase-13.*k)+.0053*cos(k*18.+phase))*loop;
  p=normalize(p)*(1.+height*surge);
  p+=radial*(1.+burst*.627*strand.z);
  q=p;
  arc=vec3(k,phase,strand.z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
