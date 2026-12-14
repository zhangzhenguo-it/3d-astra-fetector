varying vec3 gas;
varying vec3 view;
centroid varying float edge;
void main(){
  vec3 n=normalize(position);
  vec3 p=n*6.;
  vec3 fold=shear(p*.94+years*.009);
  float lump=flow0(2.31*p+1.83*fold).w-.5;
  float dist=dot(fold,vec3(.52,.31,-.66))+.29*lump;
  float offset=.24*sin(2.81*n.y-n.x)+.13*sin(4.48*n.x+3.2*n.z);
  #if FRONT == 0
    float dr=.42*dist+offset+.01668*years;
  #elif FRONT == 1
    float dr=.68*dist+offset+.27*lump+.0152*years;
  #else
    float dr=1.13*dist+.35*lump+offset+mix(.012,-.005,smoothstep(.32,.91,n.x))*years;
  #endif
  vec3 pos=position+n*dr;
  gas=pos/(1.+.00188*years);
  view=(modelViewMatrix*vec4(pos,1.)).xyz;
  edge=abs(dot(normalize(mat3(modelViewMatrix)*n),normalize(view)));
  gl_Position=projectGas(view);
}
