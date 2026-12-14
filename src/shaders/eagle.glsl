// One local frame from the back of 1A to the tip of 3. World distances
// are STScI mesh units, except inside the accretion solution (AU).
uniform mat3 sensor;
uniform vec2 field;
uniform vec3 eye,cluster,proto,newborn,engine,axis;
uniform float age,infrared,inside,focal,range,modelLY,modelAU,exposureM16;
uniform highp sampler3D stir;
#ifdef PAIRED_SLICES
uniform highp sampler2DArray cloud;
#else
uniform highp sampler3D cloud;
#endif
uniform sampler2D medium,ridges;
const vec3 low=vec3(-26.,-31.,-30.),span=vec3(52.,80.,96.);
const vec3 pivot=vec3(2.5,15.7,16.);
const vec3 amber=vec3(1.,.39,.105),ice=vec3(.169,.642,1.);
const float pi=3.14159265359;
float sat(float n){return clamp(n,0.,1.);}
float sq(float n){return n*n;}
float gauss(float n){return exp(-n*n);}
const float stellarRadius=.0146;
// Keep the accretion footprints in phase with the orbiting photosphere.
// Phase is anchored to the close pass, so seeking never restarts the spin.
float stellarSpin(){return 2.36652-.061*(age-306.);}
mat2 turn(float p){float s=sin(p),c=cos(p);return mat2(c,s,-s,c);}
// Direction in the spinning disk frame. At x=1 the column and its
// impact spot use the identical point on a tilted dipole.
vec3 accretionDirection(vec4 stream,float x,float theta){
  float phi=stream.x+(1.-x)*.56;
  float pole=stream.z*cos(theta);
  return normalize(vec3(cos(phi)*sin(theta)+.27*pole,pole,sin(phi)*sin(theta)-.15*pole));
}
float inflowPhase(float seed,float x){return 4.*x-1.424*age+seed;}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 eddy(vec3 p){return textureLod(stir,p,0.);}
uniform float bowRange;
vec3 jetPoint(float s){
  // Successive ejecta diverge slightly before the terminal bow.
  float a=abs(s);
  return engine+axis*s+vec3(.545,.838,0.)*(sin(s*1.33)*.061+sin(s*2.68)*.018)*sin(a*pi/bowRange)
    +vec3(.07,.14,-.95)*(.087*sin(s*.756)*sin(a*pi/bowRange));
}
#ifdef PAIRED_SLICES
vec2 sliceAt(vec2 uv,float z){
  return textureLod(cloud,vec3(uv.x,.5*(uv.y+mod(z,2.)),floor(z*.5)),0.).rg;
}
#endif
vec2 shape(vec3 p){
  vec3 uvw=(p-low)/span;
  #ifdef PAIRED_SLICES
    // Bilinear within each slice, interpolate Z across the array layers.
    // Clamp Y at texel centres to avoid sampling the other half-layer.
    vec2 uv=vec2(uvw.x,clamp(uvw.y,.5/320.,319.5/320.));
    float z=clamp(uvw.z*384.-.5,0.,383.);
    vec2 s=mix(sliceAt(uv,floor(z)),sliceAt(uv,ceil(z)),fract(z));
  #else
    vec2 s=textureLod(cloud,uvw,0.).rg;
  #endif
  return vec2((255.*s.r-104.)/28.,s.g);
}
vec3 toRay(vec2 uv){return sensor*normalize(vec3((uv*2.-1.)*field,-1.));}
// Keep every M16 emitter behind the foreground spacecraft, even when
// the local simulation changes from model coordinates to AU.
const float nebulaDepth=.99968;
vec4 projectLocal(vec3 c){
  return vec4(c.xy/field,-c.z*nebulaDepth,-c.z);
}
vec4 projectEye(vec3 p){
  return projectLocal((p-eye)*sensor);
}

// M16 at three scales. The outer field is in light-years relative to
// the Pillars; the narrow field follows the STL axes in model units.
const mat3 tumble=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
const vec3 lobe=vec3(-2.65,7.,-1.);
vec2 fieldUV(vec2 p){
  return vec2(.4734375,.35625)+mat2(.819152,-.573576,.573576,.819152)*p/60.62;
}
vec2 hubbleUV(vec2 p){
  return (vec2(600.,405.)+p*17.2)/vec2(1280.,1335.);
}
float innerView(){
  return 1.-smoothstep(12.4,26.2,range*modelLY);
}
// Orient the long axis along the local radiation field. A ray leaving
// the OB association keeps the same transverse coordinates.
vec3 shadowSpace(vec3 p){
  vec2 across=cluster.xz+(p.xz-cluster.xz)*(152./max(64.,cluster.y-p.y));
  return vec3(across.x,.427*p.y,across.y);
}
uniform float depthSteps;
float depthOf(vec2 packedDepth){
  return range+(packedDepth.x+packedDepth.y/depthSteps-.5)*384.;
}
