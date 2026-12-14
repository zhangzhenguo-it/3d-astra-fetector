uniform highp sampler3D turbulence;
uniform float sheetPower;
varying vec3 stripPoint;
varying vec2 sheet;
varying float reach;
void main(){
  vec3 n=normalize(cross(dFdx(stripPoint),dFdy(stripPoint))+vec3(.0000001));
  vec3 p=normalize(stripPoint);
  vec4 a=texture(turbulence,stripPoint*.107);
  vec4 b=texture(turbulence,stripPoint*.439+a.zww*.019);
  float weave=sin(13.*sheet.y+a.w*3.)*.37+.3+b.w;
  float grazing=1.-abs(dot(n,p));
  float flux=.018+.115*pow(grazing,3.)+.12*exp(-b.x*b.x*37.);
  vec3 tint=mix(vec3(.34,.142,.934),vec3(.22,.773,1.08),.5+.5*cos(sheet.y));
  gl_FragColor=vec4(tint*flux*reach*sheetPower*weave/(1.+.17*sheet.x),1.);
}
