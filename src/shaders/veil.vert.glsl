varying vec3 gas;
varying vec2 coords;
varying vec3 view;
void main(){
  vec2 q=position.xy;
  float x=q.x,y=q.y;
  vec3 p=vec3(x,y+.45*sin(x*1.56),.25*y-.16*x+.2*sin(3.2*x+y)+.08*sin(y*6.-x*2.));
  p.z+=.18*shear(p*3.3).x*smoothstep(.04,.62,length(p));
  p.z+=years*.009;
  gas=opening+p;
  coords=q;
  view=(modelViewMatrix*vec4(gas,1.)).xyz;
  gl_Position=projectGas(view);
}
