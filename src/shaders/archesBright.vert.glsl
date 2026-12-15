attribute vec3 origin;
varying vec2 delta;
varying float radius,spread,strength,wind;
void main(){
  vec3 rel=origin-eye;
  float d=length(rel);
  vec3 v=rel*sensor;
  float heat=spectrum.x,m=spectrum.y,phase=spectrum.z,kind=spectrum.w;
  wind=step(2.5,kind);
  float px=clamp(resolution.y/1060.,.52,2.36);
  float gain=clamp((15.+19.*smoothstep(7.,26.,d))/(.41+d),.012,9.);
  float power=m*gain*(1.+.34*smoothstep(0.,1.,kind));
  float falloff=smoothstep(.0,.037,d);
  strength=smoothstep(.21,3.87,power);
  float luminous=min(2.58,sqrt(power));
  radius=px*(5.8+65.*luminous+14.*strength+12.*wind*strength);
  spread=max(.69,px*(.41+.87*luminous+.31*wind*strength));
  float photon=(3.63*power/(.74+.23*power)+1.92*luminous*strength);
  float variability=1.+(.009+.016*wind)*sin(phase*19.61+age*(.39+.21*phase));
  vec3 color=spectral(heat);
  color=mix(color,vec3(.442,.61,1.),wind*.47);
  color*=mix(vec3(1.),vec3(1.85,1.02,.57),redness);
  energy=level*localLight*photon*color*variability*falloff;
  vec4 p=frame(v);
  delta=position.xy*radius;
  p.xy+=delta*(2.*p.w/resolution);
  gl_Position=v.z<0.&&p.w>1.?p:vec4(2.,2.,2.,1.);
}
