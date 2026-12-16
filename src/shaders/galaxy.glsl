// Disk units are 50,000 light-years. Density coordinates rotate with
// the material. Follow the same field for gas, light and discrete stars.
uniform mat3 galactic;
uniform vec3 diskEye;
uniform sampler2D populations;
uniform float exterior,spin;
const float diameter=2.56;
mat2 rotate2(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
const float barAngle=.47;
// A common pattern speed inside the bar, then differential rotation.
// The young associations and the intrinsic density share this winding.
float drift(float r){return spin*inversesqrt(.036+max(.054,r*r));}
float winding(float r){
  return 2.42*log(max(r,.18)/.277)+1.28*(r-.277)-.19*(smoothstep(.202,.354,r)-.5);
}
float midplane(vec2 p){
  float r=length(p);
  return smoothstep(.47,1.11,r)*(.031*p.y-.014*p.x+.009*sin(8.*p.x+4.*p.y))
    +.0034*sin(dot(p,vec2(9.,-14.)))*sin(7.*p.y);
}
// R: old stars in the arms. G: OB associations. B: extinction.
// A: compact H II regions. This is density, never a projected image.
vec4 population(vec2 pos,float width){
  float lod=max(0.,log2(max(1.,.77*width*float(textureSize(populations,0).x)/diameter)));
  vec4 p=textureLod(populations,pos/diameter+.5,lod);
  return p*p*vec4(4.,16.,12.,9.);
}
