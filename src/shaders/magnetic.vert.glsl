attribute vec4 seed;
uniform mat3 magnetic;
uniform mat3 sensor;
uniform vec3 eye;
uniform float r;
uniform float age;
uniform float fullTurn;
uniform float spinBlur;
uniform float limb;
uniform float pixel;
uniform float beamPower;
uniform vec2 field;
varying vec3 energy;
varying float edge;
// r = L sin²(theta) on a dipole. Both ends attach to the star. The
// outer field is swept back slightly, well inside the light cylinder.
vec3 lineAt(float t){
  float f=asin(inversesqrt(seed.y));
  float a=mix(f,3.14159265-f,t);
  float k=sin(a);
  float h=seed.y*k*k;
  float lon=seed.x-.009*h+.034*sin(8.*t+seed.w*6.283+age*.47);
  vec3 p=vec3(k*sin(lon),cos(a),k*cos(lon));
  vec3 b=(magnetic*p)*h;
  // Integrate different field lines at staggered points in the exposure.
  // Both footpoints of each line stay attached to one magnetic meridian.
  float lag=spinBlur*(1.93*seed.w*seed.w+.018*(h-1.));
  float c=cos(lag),s=sin(lag);
  b.xz=mat2(c,s,-s,c)*b.xz;
  return b;
}
void main(){
  float f=position.y*.5+.5;
  vec3 p=lineAt(f),d=lineAt(f+.003)-p;
  vec3 v=p-eye*r;
  vec3 n=normalize(v);
  vec3 side=normalize(cross(n,d)+vec3(.0000001));
  float h=length(p),width=seed.z*(.59+.41*h);
  float footprint=pixel*length(v);
  float span=sqrt(width*width+1.34*footprint*footprint)*(1.+spinBlur*1.42);
  float cover=length(cross(n,eye));
  float occ=dot(v,eye)<0.&&dot(p,v)>0.?smoothstep(limb,limb+.003,cover):1.;
  occ*=smoothstep(.91,1.26,h)*smoothstep(.031,.34,length(v));
  float movement=position.y*(6.+seed.y)-age*(1.83+.44*seed.w)+seed.x;
  float crest=pow(.5+.5*cos(movement),7.);
  float b=width/span*(.019+.098*crest)*occ*(1.-fullTurn)*beamPower;
  b*=1.-.48*spinBlur;
  b*=(1.-smoothstep(.76,1.,abs(position.y)))*(.44+.69*seed.w)/(1.+h*.29);
  energy=mix(vec3(.226,.58,1.31),vec3(.87,.32,.91),seed.w)*b;
  edge=position.x;
  vec3 local=(v+position.x*span*side)*sensor;
  gl_Position=projectionMatrix*vec4(0.,0.,-8400.,1.);
  gl_Position=vec4(local.xy/field,-local.z*(gl_Position.z/gl_Position.w),-local.z);
}
