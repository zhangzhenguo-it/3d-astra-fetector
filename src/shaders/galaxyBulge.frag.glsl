varying vec2 q;
// An actual path through the inner lanes. They continue across the
// apparent horizon as the eye rises out of the central dust layer.
vec4 innerLanes(vec3 o,vec3 v,float radius){
  if(radius>.68)return vec4(0.);
  float t=-dot(o,v);
  vec3 foot=o+t*v;
  float d2=.31*.31-dot(foot,foot);
  if(d2<=0.||t+.31<0.)return vec4(0.);
  float d=sqrt(d2);
  float start=max(0.,t-d),end=min(t+.025,t+d);
  if(start>end)return vec4(0.);
  float stepSize=(end-start)/float(BULGE_STEPS);
  vec3 p=o+(start+.5*stepSize)*v;
  float tau=0.,lit=0.;
  for(int i=0;i<BULGE_STEPS;i++){
    float r=length(p.xy);
    float envelope=(1.-smoothstep(.17,.31,r))*smoothstep(.0,.013,r);
    if(envelope>.0&&abs(p.z)<.085){
      vec3 f=p*vec3(21.,21.,54.);
      vec4 a=cloud(f),b=cloud(rotateField*(2.8*f)+a.zxy);
      vec4 c=cloud(6.3*f+1.38*b.yzw),e=cloud(rotateField*f*15.+c.yzw);
      float y=f.z+.6*sin(f.x*1.74-f.y*.32)+.842*a.z+.47*b.x+.23*c.z+.087*e.w;
      float lane=bell(1.1*y)+.59*bell(6.*(y+.39*b.y-.36))+.38*bell(9.*(y-.46*c.x+.59));
      float scatter=exp2(3.17*(a.w+.76*b.z+.54*c.x+.36*e.y));
      float w=envelope*lane*scatter;
      tau+=w;
      lit+=w*exp2(1.9*a.y+2.27*b.w+1.81*c.y+1.49*e.z);
    }
    p+=stepSize*v;
  }
  float weight=(1.-smoothstep(.19,.68,radius))*stepSize;
  return vec4(vec3(.12,.055,.031)*lit*weight,tau*weight*12.);
}
void main(){
  gl_FragColor=innerLanes(diskEye,galactic*sight(q),length(diskEye));
}
