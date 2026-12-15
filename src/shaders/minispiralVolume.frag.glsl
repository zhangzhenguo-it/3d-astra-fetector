varying vec2 q;
// Intersect an elliptical annulus and the two caps normal to the
// orbital plane. Even at grazing angles a ray can enter twice.
vec4 bounds(vec3 o,vec3 d,float radius,float dz){
  float z=(d.z<0.?-1.:1.)/max(.000001,abs(d.z));
  float t=-o.z*z,h=abs(dz*z);
  float a=1./max(dot(d.xy,d.xy),1.e-10);
  float b=-dot(o.xy,d.xy)*a;
  vec2 mid=o.xy+d.xy*b;
  float y=dot(mid,mid);
  float s=sqrt(max(0.,sq(1.+radius)-y)*a);
  float gap=sqrt(max(0.,sq(1.-radius)-y)*a);
  float near=max(max(0.,b-s),t-h),far=min(b+s,t+h);
  return vec4(near,min(far,b-gap),max(near,b+gap),far);
}
vec4 column(int id,vec3 dir,out float depth){
  vec4 obj=shape[id];
  vec2 arc=angles[id];
  vec3 o=eye*basis[id],d=dir*basis[id];
  vec2 factor=1./obj.xy;
  o.xy=o.xy*factor+vec2(obj.z,0.);
  d.xy*=factor;
  float r=obj.w*3.34,k=float(id);
  vec4 span=bounds(o,d,r*factor.y,r*.84);
  float left=max(0.,span.y-span.x),right=max(0.,span.w-span.z);
  float width=left+right;
  depth=100.;
  if(width<.0001)return vec4(0.);
  int steps=min(ARM_STEPS,5+int(float(ARM_STEPS)*.78*width));
  float ds=width/float(steps);
  vec3 color=vec3(0.);
  float pass=1.,dist=0.,weight=0.;
  for(int i=0;i<ARM_STEPS;i++){
    if(i>=steps)break;
    float g=(float(i)+.5)*ds;
    float l=g<left?span.x+g:span.z+g-left;
    vec3 point=o+l*d;
    float m=length(point.xy);
    vec2 side=point.xy*factor;
    float across=m*(1.-m)/max(length(side),.001);
    vec2 offset=vec2(across,point.z)/obj.w;
    if(dot(offset,offset)>10.9)continue;
    float s=mod(atan(point.y,point.x)-arc.x,tau);
    if(s>arc.y)continue;
    float u=s/arc.y;
    float x=current(s+arc.x,obj.x,obj.z);
    float end=envelopeAt(u,k)*smoothstep(.034,.30,l);
    float bar=barAt(k,u);
    float w=breadth(u,k);
    vec2 p=(offset-sweep(x,k))/w;
    vec3 v=vec3(x*6.37+17.23*k,p);
    vec4 b=cloud(v*vec3(.67,.97,1.16));
    vec3 curl=rotateField*(v*vec3(1.47,2.48,2.16))+1.46*b.zyx;
    vec4 c=cloud(curl);
    vec4 f=cloud(rotateField*curl*2.31+1.52*c.wzy);
    vec2 twisted=p+1.21*b.xy+.6*c.yz+.3*f.xy;
    float radius=dot(twisted,twisted*vec2(.914,1.73));
    float fog=exp(-1.36*radius);
    float clumps=exp2(3.87*(b.w+.71*c.z+.39*f.z));
    float line=bell(3.7*(twisted.x-.56+.41*b.z+.16*c.x));
    float dark=exp(-.96*radius)*clumps;
    float swell=ionEnergy(x,u,k);
    float dt=(.71*dark+.86*fog)*ds*end;
    float tr=exp(-dt);
    float hot=sat(.37+.86*b.y+.85*c.w+.49*f.z+.41*line);
    float ionized=fog*(.43+.81*line+.27*bar)*clumps;
    vec3 col=dye(k,hot,bar);
    vec3 wing=mix(vec3(.107,.192,.39),vec3(.38,.095,.047),sat(k));
    vec3 emissive=(col*ionized*.51+wing*dark*(.124+hot*.27))*swell;
    color+=pass*emissive*end*ds;
    dist+=l*dt;weight+=dt;
    pass*=tr;
  }
  if(weight>0.)depth=dist/weight;
  return vec4(color,1.-pass);
}
void main(){
  vec3 dir=sight(q);
  float x,y,z;
  vec4 a=column(0,dir,x),b=column(1,dir,y),c=column(2,dir,z);
  // Fade through the overlap instead of swapping whole meshes when the
  // orbit planes cross. The Bar contains emission at both depths.
  float xy=smoothstep(-.48,.48,y-x),xz=smoothstep(-.48,.48,z-x),yz=smoothstep(-.48,.48,z-y);
  vec3 color=a.rgb*(1.-(1.-xy)*b.a)*(1.-(1.-xz)*c.a)
            +b.rgb*(1.-xy*a.a)*(1.-(1.-yz)*c.a)
            +c.rgb*(1.-xz*a.a)*(1.-yz*b.a);
  gl_FragColor=ion*vec4(color,1.-(1.-a.a)*(1.-b.a)*(1.-c.a));
}
