precision highp sampler3D;
uniform sampler3D field;
uniform float days;
uniform float mode;
uniform float detail;
uniform float power;
uniform vec3 centre;
uniform float radius;
uniform mat3 toStar;
uniform vec2 shells;

vec4 gas(vec3 p){
  return textureLod(field,p,0.);
}
// Slowly overturn the bulk of each plume. Smaller eddies ride outwards
// over its crown and break along the descending lanes.
vec3 transport(vec3 p){
  float t=days*.0028;
  vec2 a=gas(p*.076+vec3(t,-t*.82,t*.6)).ba-.5;
  vec2 b=gas(p.zxy*.149+vec3(.4-t,t*1.3,.8+t*.46)).ba-.5;
  vec3 curl=vec3(a.y-b.x,b.y-a.x,a.x-b.y+a.y*.57);
  return p*1.034+.088*curl+.024*vec3(b.x,a.y,b.y);
}
float cell(vec2 pair){
  return smoothstep(.045,.4,pair.x)*.64+pair.y*.36;
}
float level(vec3 p){
  vec3 flow=transport(p);
  float a=cell(gas(flow).rg);
  float b=cell(gas(flow.yzx*2.85+days*.009).rg);
  return .0089*(a-.51)+.0032*(b-.53)+.00165*mode;
}
