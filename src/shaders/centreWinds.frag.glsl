// A thin swept shell with a bright limb. Solve both intersections
// along each ray. Treat thickness in physical units at the tangent.
uniform vec3 youngGroup[3];
uniform float winds;
varying vec2 q;
vec3 hotGas(vec3 p,vec3 axis,float distance,float glancing,vec3 hue,float width){
  float z=dot(axis,p);
  float behind=1.-z;
  vec3 around=p-z*axis;
  float r=length(around);
  float age0=age-354.;
  vec3 v=around*2.17-axis*(.71*behind+.159*age0);
  vec4 a=eddy(rotateField*v,width*3.);
  vec4 b=eddy(v.zxy*2.29+1.39*a.xyz,width*7.);
  vec4 c=eddy(v*5.17+1.57*b.zwy,width*16.);
  vec4 d=eddy(v.zxy*14.42+1.19*c.yzw,width*43.);
  float lamina=.47*a.y+.42*b.z+.28*c.w+.19*d.y;
  float edge=bell(11.*lamina)+.61*bell(14.*(lamina+.28));
  float rise=exp2(2.66*(a.z+.79*b.x+.51*c.y+.33*d.z));
  float veil=smoothstep(.04,.73,distance)*(1.-smoothstep(.54,4.2,r));
  vec3 tint=mix(hue,vec3(.89,.95,1.46),.51*edge);
  return veil*tint*(.031+.12*edge)*(.21+glancing)*rise;
}
vec3 wake(vec3 org,vec3 dir,vec3 centre,vec3 n,float radius,vec3 hue){
  vec3 o=(org-centre)/radius;
  float h=dot(n,o),k=dot(n,dir);
  vec3 d=dir-k*n;
  vec3 v=o-h*n;
  // z = 1 - .26 r². Construct the quadratic about the
  // point closest to the axis, avoiding cancellation at large range.
  float a=.26*max(.00001,dot(d,d)),b=.52*dot(d,v)+k;
  float c=.26*dot(v,v)+h-1.;
  float delta=b*b-4.*a*c;
  float px=length(o)/focal;
  float smoothEdge=.092+.63*px;
  if(delta< -smoothEdge)return vec3(0.);
  vec3 mid=o-dir*b/(2.*a);
  vec4 noise=eddy(rotateField*mid*2.28+.046*age,px*2.5);
  delta+=.058*noise.y+.027*noise.w;
  float edge=smoothstep(-smoothEdge,smoothEdge,delta);
  float peak=exp(-abs(delta)/smoothEdge)/max(.88,2.*smoothEdge);
  vec3 gas=vec3(0.);
  for(int j=0;j<2;j++){
    float range=(-b+(2.*float(j)-1.)*sqrt(max(.0,delta)))/(2.*a);
    if(range<=.04)continue;
    vec3 p=o+dir*range;
    gas+=hotGas(p,n,range,1.68*peak,hue,px);
  }
  return gas*edge;
}
void main(){
  vec3 ray=sight(q);
  vec3 gas=wake(eye,ray,youngGroup[0],normalize(vec3(-.78,.65,.18)),.041,vec3(.091,.58,1.52));
  gas+=wake(eye,ray,youngGroup[1],normalize(vec3(.67,.53,-.47)),.033,vec3(1.23,.4,.076));
  gas+=wake(eye,ray,youngGroup[2],normalize(vec3(.29,-.93,-.057)),.021,vec3(.169,.366,1.22));
  gl_FragColor=vec4(gas*winds,0.);
}
