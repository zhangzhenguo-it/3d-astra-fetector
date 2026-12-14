attribute vec4 path,line;
uniform mat3 disk;
uniform vec3 diskEye;
uniform float forming;
varying vec3 energy,thread,locus;
vec3 streamPoint(float x){
  #ifdef FUNNEL
    float a=mix(1.56,asin(sqrt(stellarRadius/path.y)),x);
    vec3 p=path.y*sq(sin(a))*accretionDirection(path,x,a);
    p.xz=turn(stellarSpin())*p.xz;
    return p;
  #else
    float a=path.x+.043*age+line.w*x;
    float rad=path.y*exp(-x*2.86);
    float h=path.z*line.z*pow(max(0.,1.-x),1.34);
    vec3 warped=eddy(vec3(rad/path.y,path.x,age*.014+path.w*.078)).rgb-.5;
    return rad*(vec3(cos(a),h,sin(a))+warped*.098);
  #endif
}
void main(){
  float x=position.y*.5+.5;
  vec3 p=streamPoint(x);
  float width,light,phase;
  vec3 tint;
  #ifdef FUNNEL
    width=line.x*path.y*mix(.93,.21,x);
    phase=inflowPhase(path.w,x);
    light=line.y*mix(.41,1.96,x*x)*smoothstep(.018,.15,x);
    tint=mix(vec3(1.41,.411,.074),vec3(.94,.852,1.18),x);
  #else
    width=line.x*path.y*exp(-x*2.86);
    phase=x*6.24-age*.49+path.w;
    light=line.y*smoothstep(.0,.19,x)*(1.-smoothstep(.84,1.,x));
    tint=mix(vec3(.92,.145,.109),vec3(1.45,.642,.186),x);
  #endif
  // Follow the three-dimensional tangent including the dipole bend.
  vec3 tangent=streamPoint(x+.003)-p;
  vec3 view=diskEye*disk-p;
  vec3 crossAxis=normalize(cross(tangent,view)+vec3(1.e-15));
  float d=length(view);
  float size=sqrt(sq(width)+sq(d/focal));
  vec3 c=(disk*(p+crossAxis*position.x*size)-diskEye)*sensor;
  float fade=smoothstep(.036,.28,d/path.y)*smoothstep(.85,6.8,path.y*focal/max(.000001,d));
  #ifdef FUNNEL
    fade*=1.-smoothstep(86.,190.,length(diskEye));
  #else
    fade*=smoothstep(1.,6.,length(diskEye));
  #endif
  energy=tint*light*width/max(.0000001,size)*fade*forming*smoothstep(.04,.18,-c.z/max(.000001,d));
  thread=vec3(position.x,phase,path.w);
  locus=p;
  gl_Position=projectLocal(c);
}
