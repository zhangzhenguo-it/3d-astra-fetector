attribute vec4 spectrum;
uniform mat3 attitude;
uniform vec3 cruise;
uniform float zoom;
uniform float pulseTime;
uniform float starPower;
uniform float height;
varying vec3 tint;
void main(){
  vec3 rel=position-cruise;
  float range=length(rel);
  vec3 v=normalize(rel)*attitude;
  gl_Position=projectionMatrix*vec4(v*105000.,1.);
  gl_Position.xy*=zoom;
  float size=clamp(height*.00103,.68,2.15);
  float flux=.91+.09*sin(pulseTime*spectrum.w+spectrum.z);
  float brightness=flux*starPower*spectrum.w*(.34+1.49*spectrum.y);
  float fade=smoothstep(46.,164.,range)*(1.-smoothstep(1620.,3460.,range));
  float scale=(1.84+3.97*spectrum.y+2.3*exp(-range/240.))*size;
  gl_PointSize=max(1.3,scale);
  vec3 c=mix(vec3(1.,.731,.421),vec3(.576,.738,1.),smoothstep(.04,.71,spectrum.x));
  tint=c*brightness*fade*(.72+1.43*exp(-range/520.))*min(1.,scale*scale*.117);
}
