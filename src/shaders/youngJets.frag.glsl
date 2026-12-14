// Compact polar outflows in the nursery. Intersect each ray with the
// plane through its jet axis and measure transverse separation there.
uniform vec2 resolution;
varying vec3 source,axisY,axisX;
varying vec4 state;
varying float scale,transit,angular;
void main(){
  vec3 ray=toRay(gl_FragCoord.xy/resolution);
  float b=dot(ray,axisY),c=1.-b*b;
  if(c<.06)discard;
  float at=(dot(ray,source)-dot(source,axisY)*b)/c;
  vec3 relative=(at*ray-source)/scale;
  float h=dot(relative,axisY),z=abs(h);
  if(at<0.||z>6.5)discard;
  float seed=state.x;
  float phase=transit*6.3+seed*7.;
  float offset=dot(relative,normalize(cross(ray,axisY)));
  offset+=h*.017*sin(seed+z*1.32-.22*phase);
  float width=.028+.022*z;
  float radius=sqrt(sq(width)+sq(.73/angular));
  float distance=abs(offset)/radius;
  if(distance>5.)discard;
  float knot=gauss(3.73*sin(2.41*z-abs(transit)*4.6+seed));
  float filament=gauss(distance)+.23*gauss(.36*distance);
  float bow=gauss(8.*(z-4.61+.17*distance*distance))*gauss(distance*.72);
  float intensity=filament*(.22+.84*knot)*width/radius+bow*.86;
  vec3 dye=mix(vec3(.22,.492,1.),vec3(1.,.351,.107),.28+.23*sign(h)+.17*cos(seed));
  float fade=smoothstep(.35,1.21,z)*(1.-smoothstep(3.1,6.36,z))*smoothstep(.06,.41,c);
  gl_FragColor=vec4(dye*intensity*fade*state.y*state.w*.83,0.);
}
