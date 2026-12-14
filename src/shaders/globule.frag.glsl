// The globule head shields a tapering stem. Narrow wind shadows break
// into fine streamers, leaving a detached knot at advanced erosion.
varying vec3 localEye,entry;
varying vec4 shapeInfo;
varying float weight;
uniform vec2 resolution;
uniform sampler2D skin,clouds;
uniform float fade;
void main(){
  if(weight<.001)discard;
  float tail=shapeInfo.x,erosion=shapeInfo.y,seed=shapeInfo.z;
  vec3 ray=normalize(entry-localEye);
  // Intersect the radial support and the two axial limits before
  // evaluating any noise. All distances here are in head radii.
  float rr=max(1.e-7,dot(ray.xz,ray.xz));
  float t0=-dot(entry.xz,ray.xz)/rr;
  vec2 nearest=entry.xz+ray.xz*t0;
  float radial=sq(2.84)-dot(nearest,nearest);
  if(radial<=0.)discard;
  float dt=sqrt(radial/rr);
  float dy=ray.y>=0.?max(ray.y,.000001):min(ray.y,-.000001);
  vec2 limits=(vec2(-tail-1.63,3.57)-entry.y)/dy;
  float first=max(0.,max(t0-dt,min(limits.x,limits.y)));
  float end=min(t0+dt,max(limits.x,limits.y));
  if(first>=end)discard;
  vec2 uv=gl_FragCoord.xy/resolution;
  float cover=texture2D(clouds,uv).a;
  float depth=depthOf(texture2D(skin,uv).rg);
  float nearD=length(entry-localEye);
  if(cover>.996)end=min(end,(depth+.32)/shapeInfo.w-nearD);
  if(first>=end)discard;
  float t=first,through=1.;
  vec3 light=vec3(0.);
  vec3 rim=mix(vec3(1.55,.548,.104),vec3(.76,.82,1.21),infrared);
  mat2 turnHead=turn(seed);
  float bearing=fract(seed*.793);
  float aspect=.84+.32*bearing;
  float height=.72+.39*bearing;
  for(int i=0;i<96;i++){
    if(through<.006||t>=end)break;
    vec3 p=entry+ray*t;
    float y=-p.y;
    float down=sat(y/tail);
    float root=smoothstep(.44,1.,down);
    float neck=gauss((down-.43)*6.1);
    float radius=1.-.498*smoothstep(.07,1.88,y)+1.05*root-erosion*neck;
    vec2 x=turnHead*p.xz;
    x+=down*vec2(.43*sin(1.8*seed+down*3.2),.24*cos(seed+down*5.14));
    x.y*=aspect;
    vec3 axis=vec3(x.x,p.y,x.y);
    vec3 head=vec3(x,max(0.,p.y)*height);
    float d=length(head)-radius;
    float span=length(p.xz);
    if(d>1.06){t+=(d-.57)*.71;continue;}
    vec4 u=eddy(tumble*(axis*vec3(.294,.142,.247)+seed));
    vec3 wake=axis+.296*(u.brg-.5);
    vec4 v=eddy(wake*vec3(.94,.34,1.08)+seed*.59);
    vec4 f=eddy(tumble*(wake*4.8+.42*v.gba));
    float fold=.48*(u.x-.5)+.25*(v.x-.5)+.118*(f.y-.5);
    d+=fold-.091*(u.w+v.w-1.);
    // The illuminated clumps have asymmetric shoulders and scoured backs.
    vec3 bud=head-vec3(.71,.09,.54);
    float knob=length(bud*vec3(.92,1.19,.91))-.39-.063*bearing+.62*fold+.94*down;
    d=min(knob,d)-.074*sq(max(0.,1.-abs(d-knob)/.296));
    float stride=min(end-t,min(.94,.079+.47*abs(d)));
    float blend=(1.-smoothstep(tail-.85,tail+1.63,y))*(1.-smoothstep(2.16,2.84,span));
    blend*=1.-smoothstep(2.16,3.57,p.y);
    float behind=(nearD+t)*shapeInfo.w-depth;
    blend*=1.-cover*smoothstep(-.026,.32,behind);
    float density=(1.-smoothstep(-.48,.088,d))*(1.26+3.94*v.g)*blend;
    float absorb=1.-exp(-stride*density*(1.-.62*infrared));
    float uvLight=smoothstep(-1.47,.83,p.y+.63*(u.y-.5)+.31*(v.b-.5));
    float exposed=.087+.913*uvLight;
    float dust=sat(.93*u.b+.73*f.w+.51*v.a-.59);
    vec3 body=vec3(.014,.004,.006)+vec3(.159,.039,.008)*dust*exposed;
    body+=vec3(.13,.037,.002)*infrared*(.18+v.a);
    vec3 heart=axis-vec3(.25,-.15,.17);
    if(bearing>.56)body+=vec3(.39,.021,.003)*infrared*gauss(length(heart)*1.72);
    float shell=gauss((d+.03)*13.)*(.24+1.61*f.w)*(.27+1.3*u.g);
    float haze=0.;
    if(d>-.53){
      vec4 stream=eddy(vec3(wake.xz*1.31,wake.y*.24-age*.058)+v.aar*.29+seed);
      haze=gauss((d-.21)*3.42)*(.14+.93*stream.a)*(.31+.84*stream.g);
    }
    vec3 emission=rim*shell*1.36+vec3(.109,.632,1.14)*haze*.28;
    light+=through*(body*absorb+emission*stride*exposed*blend);
    through*=1.-absorb;
    t+=stride;
  }
  gl_FragColor=vec4(light,1.-through)*(weight*fade);
}
