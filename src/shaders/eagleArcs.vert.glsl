// The two footpoints straddle a magnetically active region. Each arch
// co-rotates with its impact site, with a slower ripple along the bundle.
attribute vec4 path,line;
uniform mat3 disk;
uniform vec3 diskEye;
uniform float forming;
varying vec3 energy,thread,locus;
vec3 loopPosition(float s,vec3 n,vec3 u,vec3 v){
  float a=pi*s,z=sin(a);
  float lift=line.y*(.63+.27*sin(path.w*51.+line.x));
  float shape=.95+.073*sin(3.*a+line.w+age*.86);
  float twist=.084*sin(5.*a+age*.93+line.w*2.);
  vec3 dir=n+u*(line.y*(.29+.82*cos(a)))+v*(line.y*z*(.21+twist));
  vec3 p=normalize(dir)*stellarRadius*(.994+lift*z*shape);
  p.xz=turn(stellarSpin())*p.xz;
  return p;
}
void main(){
  float s=position.y*.5+.5;
  vec3 n=accretionDirection(path,1.,asin(sqrt(stellarRadius/path.y)));
  vec3 side=normalize(cross(n,vec3(.84,.01,.32)));
  vec3 u=side*cos(line.x)+cross(n,side)*sin(line.x);
  vec3 v=cross(n,u);
  vec3 p=loopPosition(s,n,u,v);
  vec3 tangent=loopPosition(s+.003,n,u,v)-p;
  vec3 eyeLocal=diskEye*disk;
  float d=length(eyeLocal-p);
  vec3 normal=normalize(cross(eyeLocal-p,tangent)+vec3(1.e-14));
  float width=stellarRadius*line.z;
  float size=sqrt(sq(width)+sq(d/focal));
  float flash=gauss(3.4*sin(inflowPhase(path.w,1.)*pi));
  float phase=1.24*s-.347*age+path.x+line.w;
  vec3 tint=mix(vec3(1.49,.291,.042),vec3(.88,.61,.45),flash*.59);
  float brightness=.43+.68*flash+.41*gauss(sin(phase*pi)*3.);
  float fade=1.-smoothstep(.21,1.15,length(diskEye));
  energy=tint*forming*fade*brightness*(width/size)*smoothstep(.0,.23,sin(pi*s));
  thread=vec3(position.x,phase,line.w);
  locus=p;
  vec3 c=(disk*(p+normal*(position.x*size))-diskEye)*sensor;
  gl_Position=projectLocal(c);
}
