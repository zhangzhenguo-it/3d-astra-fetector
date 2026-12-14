varying vec3 gas;
varying vec2 coords;
varying vec3 view;
vec3 holeSeed(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1317,.6173,.3811));
  q+=dot(q,q.yzx+41.43);
  return fract((q.xxy+q.yzz)*q.zyx);
}
void main(){
  vec2 p=gas.xy-opening.xy;
  vec4 flow=flow3(gas*4.8+years*.024);
  vec4 w=flow3(gas*26.+flow.yzw*2.4);
  float cloud=.37*flow.z+.43*flow.w+.2*w.z;
  float edge=length(coords/vec2(2.64,1.56));
  float depth=length(view)/scaleLy;
  float limit=level*sheetLight*(1.-smoothstep(.46,1.,edge+.26*(cloud-.5)))*smoothstep(.008,.06,depth);
  if(limit<.0001)discard;
  // Punched-through cavities with irregular rims, nested small holes,
  // and a resolved opening that the camera itself passes through.
  float d=length(p)-.076-.013*(cloud-.5);
  vec2 uv=p*6.87+.08*w.zw;
  vec2 cell=floor(uv);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 id=cell+vec2(x,y);
    vec3 spot=holeSeed(id);
    vec2 c=id+.5+.48*(spot.xy-.5);
    float radius=.076+.398*spot.z;
    d=min(d,(length(uv-c)-radius+.084*(cloud-.5)+max(0.,1.-length(c)))*.145);
  }
  float px=max(.00015,fwidth(d)*.62);
  float hole=smoothstep(-px,px+.003,d);
  float rim=.007/max(.007,px)*bell(d/max(px,.007));
  float trail=bell(3.1*flow.x)+.44*bell(4.3*w.x);
  vec3 n=normalize(cross(dFdx(view),dFdy(view)));
  float fold=abs(dot(n,normalize(view)));
  float energy=.12+.52*trail+.52*rim+.69*bell(fold*4.9);
  vec3 dust=mix(vec3(.012,.105,.092),vec3(.161,.82,.396),cloud);
  vec3 filament=mix(vec3(.18,.67,.64),vec3(1.17,.89,.49),w.z);
  vec3 light=(dust*hole*energy+filament*rim*(.26+trail))*(.25+.86*cloud);
  float opacity=hole*(.23+.42*cloud);
  gl_FragColor=vec4(limit*light,limit*opacity);
}
