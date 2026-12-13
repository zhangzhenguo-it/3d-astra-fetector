varying vec3 vPoint;
varying vec3 vEye;
uniform float power;
uniform float epoch;
// Integrate emissivity through a cylinder enclosing the beam. The visible
// radius depends on density instead of the hard edge of the mesh.
void main(){
  vec3 rd=normalize(vPoint-vEye);
  float a=max(1.e-7,dot(rd.xy,rd.xy));
  float b=dot(vEye.xy,rd.xy);
  float c=dot(vEye.xy,vEye.xy)-1.;
  float disc=sqrt(max(0.,b*b-a*c));
  float inv=1./(abs(rd.z)>.000001?rd.z:.000001);
  vec2 cap=vec2(-1.-vEye.z,-vEye.z)*inv;
  float lo=max((-b-disc)/a,min(cap.x,cap.y));
  float hi=min((-b+disc)/a,max(cap.x,cap.y));
  if(hi<=lo)discard;
  float ds=(hi-lo)/16.;
  float wide=0.,core=0.;
  vec3 p=vEye+rd*(lo+.5*ds);
  for(int i=0;i<16;i++){
    float d=clamp(-p.z,0.,1.);
    float q=d*15.-epoch*8.;
    vec2 shear=p.xy+d*.027*vec2(sin(q*1.314),cos(q*.76));
    float r2=dot(shear,shear);
    float sigma=.225+.32*d+.03*sin(d*19.-epoch*6.8)*d;
    float density=exp(-1.91*r2/(sigma*sigma)-3.56*d);
    float tail=1.-smoothstep(.43,1.,d);
    wide+=tail*(density+.117*exp(-3.9*r2-3.1*d));
    core+=tail*exp(-28.*r2-d*11.);
    p+=rd*ds;
  }
  vec3 light=vec3(.091,.468,1.79)*wide+vec3(1.12,2.41,3.5)*core;
  gl_FragColor=vec4(light*ds*power*2.18,1.);
}
