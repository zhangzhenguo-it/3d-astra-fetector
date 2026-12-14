// Integrate a thin emissive skin by the impact parameter of the view ray.
// Use the tangent point in the rotating frame so knots stay attached to
// the same longitude when the viewpoint crosses the limb.
varying vec3 pos;
uniform float power;
uniform vec3 centre;
uniform float radius;
uniform mat3 stellarFrame;
void main(){
  vec3 r=normalize(pos);
  vec3 tangent=(r*dot(centre,r)-centre)/radius;
  float h=max(0.,length(tangent)-1.);
  vec3 n=stellarFrame*normalize(tangent);
  float t=age*.046;
  float footprint=max(length(dFdx(n)),length(dFdy(n)));
  float width=max(fwidth(h),.00001);
  #ifdef DEGENERATE
    // A compact point-spread function in the instrument, no outflow.
    vec3 glow=vec3(.39,.48,1.26)*exp(-h*83.)*.29+vec3(.143,.134,.514)*exp(-h*21.)*.26;
  #else
    vec3 transport=strain(n*14.+.31*t);
    float arcs=eddies(n*33.+transport*1.6-t*.42);
    float knots=eddies(n*94.+transport*1.41-h*7.-.75*t);
    float rays=gas(n*314.+transport*3.3-h*21.-1.4*t)*resolve(274.,footprint);
    float hot=clamp(.51+.76*arcs+.45*knots+.26*rays,.13,1.1);
    float scale=.0023+.0079*hot*hot;
    float skin=exp(-h/scale)*min(1.,scale/width);
    float mist=exp(-h/(.016+.041*hot*hot));
    vec3 glow=vec3(.319,.63,1.49)*skin*(.76+hot)+vec3(.088,.289,.91)*mist*hot*.62;
  #endif
  gl_FragColor=vec4(glow*power*detail*(1.-smoothstep(.21,.326,h)),1.);
}
