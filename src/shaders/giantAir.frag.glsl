varying vec3 pos;
// Optical paths in stellar radii. At the grazing pass the observer is
// inside the outer gas. Only integrate the part of the ray in front of us.
void main(){
  vec3 ray=normalize(pos);
  vec3 origin=-centre/radius;
  float along=-dot(origin,ray);
  vec3 nearest=origin+ray*along;
  float b=length(nearest);
  float distance=along>0.?b:length(origin);
  float altitude=max(0.,distance-1.);
  float farSide=sqrt(max(0.,3.22*3.22-b*b));
  float start=max(-along,-farSide);
  if(start>=farSide)discard;
  // Shift the quadrature towards the tangent where the dense layers
  // contribute most. The cool envelope has no solid outer boundary.
  vec3 foot=toStar*(origin+max(0.,along)*ray);
  vec3 drift=toStar*ray;
  float total=0.;
  float span=farSide-max(0.,start);
  float nearSpan=max(0.,-start);
  for(int i=0;i<9;i++){
    float u=(float(i)+.5)/9.*2.-1.;
    float range=u<0.?nearSpan:span;
    float delta=range*u*abs(u);
    vec3 p=foot+drift*delta;
    float r=max(length(p),.98);
    vec3 d=p/r;
    float h=max(r-1.,0.);
    vec3 local=d*(.607+.17*sqrt(h+.002))-.0033*days*d;
    vec2 weather=gas(local).ba;
    float fine=gas(local.zxy*2.31+d*(.17*h-.0061*days)+.036*weather.x).a;
    float cloud=smoothstep(.21,.876,.53*weather.x+.32*weather.y+.43*fine);
    float envelope=1.-smoothstep(shells.y*.72,shells.y+.41,r);
    float density=(exp(-h*17.)*.72+exp(-h*2.85)*.081+.0067)*envelope;
    total+=range*max(.06,abs(u))*density*(.13+.95*cloud*cloud)*4./9.;
  }
  vec3 base=normalize(foot);
  vec2 haze=gas(base*.31-days*.0017).ba;
  float grain=gas(base.zxy*.93+.018*haze.x+days*.004).a;
  float low=exp(-altitude*2.64/(shells.x-1.));
  float rim=exp(-altitude*244.);
  float curls=.25+.38*haze.x+.34*grain+.23*haze.y;
  vec3 light=vec3(.94,.217,.043)*total+vec3(1.,.149,.024)*low*curls*.31+
    vec3(1.03,.409,.099)*rim*curls*.38;
  gl_FragColor=vec4(light*detail*power*(1.+.063*mode),1.);
}
