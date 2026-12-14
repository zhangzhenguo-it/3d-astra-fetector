uniform sampler2D skin,clouds;
uniform vec2 resolution;
varying vec3 energy,parcel;
varying vec4 coordinates;
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float sampled=depthOf(texture2D(skin,uv).rg);
  float cover=smoothstep(.03,1.06,length(parcel-eye)-sampled)*texture2D(clouds,uv).a;
  vec4 u=coordinates;
  vec3 lane=vec3(.154*u.x+.49*u.z,.25*u.y-age*.014,u.z*178.);
  vec4 w=texture(stir,lane);
  vec4 v=texture(stir,tumble*(lane*4.37+.2*w.bgr));
  float x=u.x+(.46*(w.y-.5)+.119*(v.x-.5))*u.w;
  float feather=.36*gauss(2.16*x)+1.67*gauss((4.+7.*u.w)*x);
  feather+=.73*gauss((x-.28*w.a)*(4.+11.*u.w));
  float density=(.14+1.17*w.w)*(.25+1.28*w.x)*(.28+1.39*v.g);
  float lobe=1.-smoothstep(.71,1.,abs(u.x));
  gl_FragColor=vec4(energy*feather*density*lobe*(1.-cover),1.);
}
