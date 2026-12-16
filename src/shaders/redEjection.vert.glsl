attribute vec4 source;
attribute vec4 evolution;
attribute vec4 filament;
varying vec4 band;
varying vec3 flow;
varying vec3 energy;
// Ejected ribbons bend with the expanding bubble. The diffuse component
// and these sharp creases travel at the same radial growth rate.
vec3 stream(float u,float growth){
  float t=age-evolution.z;
  float spin=source.w+evolution.y*(u*4.6-t*.083);
  float peel=smoothstep(.35,1.,u);
  float reach=evolution.x*growth;
  float wave=.024*sin(u*9.4-t*.4+source.w);
  float z=1.012+reach*(u+wave-.26*peel*peel*source.z);
  z+=.18*smoothstep(116.,153.,age)*(1.-u);
  vec2 along=source.xy,across=vec2(-along.y,along.x);
  float spread=source.z*(.057+reach*(.43*u+.39*peel));
  vec2 xy=along*(spread+reach*(.074*sin(spin)+.058*evolution.w)*u);
  xy+=across*(.058*sin(spin*.48)+reach*u*(.18*cos(spin)+.19*evolution.y));
  xy+=vec2(.04,.11)*growth*u;
  vec3 p=vec3(xy,z);
  vec3 roll=textureLod(turbulence,p*1.37-vec3(0.,0.,growth*.63),1.8).grb-.5;
  vec3 whorl=textureLod(turbulence,3.49*p+roll*.31-vec3(.15,0.,.032*t),1.9).rgb-.5;
  vec3 split=textureLod(turbulence,vec3(3.5*u-.135*t,source.w,filament.w),1.76).rgb-.5;
  return p+(.42+.58*u)*(.143*roll+.039*whorl)+(.003+.014*u)*split;
}
void main(){
  float u=position.y+.5;
  float t=age-evolution.z;
  float dissolve=1.-smoothstep(119.+filament.z*9.,147.+filament.z*12.,age);
  // Cull whole strands before sampling the flow. All vertices in an
  // instance share the same birth time and condensation threshold.
  if(t<=-1.||dissolve<=0.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float speed=smoothstep(-3.,19.,t);
  float growth=(.086+event.x)*(.24+.86*speed);
  vec3 path=stream(u,growth);
  vec3 tangent=stream(u+.017,growth)-path;
  vec3 width=normalize(cross(eye-path,tangent));
  float size=filament.y*(.36+growth)*(.52+.6*sin(3.14*u));
  vec3 p=path+width*position.x*size;
  flow=p*6.81-vec3(0.,0.,age*.048+growth*2.39);
  float flicker=.56+.44*cos(source.w+u*4.39-t*.242);
  float birth=smoothstep(-1.,9.,t-u*5.2);
  float free=smoothstep(.08,.47,u);
  float join=mix(1.,free,smoothstep(111.,134.,age));
  band=vec4(position.x,u,source.w+filament.w*.9,birth*dissolve*join);
  float line=1.-smoothstep(.0006,.006,filament.y);
  float pulseAge=age-99.-8.3*u-2.8*sin(source.w);
  float wave=exp(-.064*pulseAge*pulseAge);
  vec3 heat=mix(vec3(1.43,.089,.013),vec3(4.41,1.03,.26),flicker*filament.x);
  heat+=vec3(2.83,1.08,.425)*wave*(.59+.48*filament.w);
  energy=heat*(.023+.043*line)*(.32+flicker*1.46)*(.37+event.y*.74);
  gl_Position=projectLocal(p);
}
