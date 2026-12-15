// Three folds of gas around the cluster, in light-years. The two near
// arches are seen from both sides. On the way out we also see the far
// side of the cavity through the gap between them.
uniform highp sampler3D cells;
uniform vec3 eye;
uniform mat3 sensor;
uniform vec2 field;
uniform float ambient,age,localLight,focal;
varying vec2 q;
const vec4 north=vec4(-.26,.23,-1.,19.);
const vec4 south=vec4(.15,-.28,-1.,13.);
const vec4 farBank=vec4(.46,.11,1.,18.);
const mat3 turn=mat3(.80,.00,.60,-.36,.80,.48,-.48,-.60,.64);

float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
vec4 grain(vec3 p){return texture(cells,p/64.)-.5;}
vec4 eddies(vec3 p,float pixel){
  return textureLod(cells,p/64.,max(0.,log2(max(.01,pixel))))-.5;
}
vec3 look(){return normalize(sensor*vec3((q*2.-1.)*field,-1.));}

// Signed distance toward the cold side. The southern ridge sweeps
// across the line of sight below the cluster and splits near its foot.
float bank(vec2 p,float arm){
  float x=p.x;
  if(arm<0.)return -p.y-.34*x-5.68+.0096*sq(x-3.)+.66*sin(x*.272+.93);
  if(arm>1.)return p.y+.25*x-8.19+.0155*x*x-.67*sin(.27*x-.5);
  return p.y+.189*x-8.62+.014*sq(x+2.5)-.74*sin(.172*x+.36);
}
float sunlight(vec3 p,float arm){
  float x=p.x+(arm<0.?-4.:arm>1.?-7.:3.);
  return (1.-smoothstep(27.,47.,abs(x)))/(1.+sq(x*.056));
}

// The column and the thin fronts sample the same slowly shearing
// density field. Fine detail travels with the gas in cluster space.
vec3 flowAt(vec3 p,float arm){
  vec3 w=p+vec3(7.52,12.92,19.18)*arm;
  w.x+=age*(arm<0.?-.0016:.0012);
  return turn*w;
}
vec3 weather(vec3 w,out vec4 a,out vec4 b){
  a=eddies(w*.182,0.);
  vec3 v=turn*(w*.436)+1.58*a.yzx;
  b=eddies(v,0.);
  return turn*(v*2.28)+1.62*b.zxy-.72*a.xyz;
}

// Position of the UV-illuminated boundary and the underlying cloud.
// Positive relief moves the interface into the central cavity.
float relief(vec4 a,vec4 b,vec4 c){
  float spurs=smoothstep(.12,.57,a.z-.81*b.z+.29*c.x);
  return 4.24*a.w+2.23*b.y+1.12*c.z+1.4*sq(min(0.,a.y+b.w))
    +spurs*(1.22+2.31*abs(b.w))-.33;
}
vec4 over(vec4 front,vec4 back){return front+(1.-front.a)*back;}
vec4 stack(vec3 ray,vec4 top,vec4 bottom,vec4 back){
  // Where the folds intersect, change the order over the width of
  // the transition, including during the turn across the sightline.
  vec4 front=over(back,over(bottom,top));
  vec4 rear=over(top,over(bottom,back));
  return mix(front,rear,smoothstep(-.17,.17,ray.z));
}
