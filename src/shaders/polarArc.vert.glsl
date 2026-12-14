// Each ribbon samples a different height on a magnetic pole. Trace the
// path backwards around the spin axis, in stellar radii, before projecting.
attribute vec4 seed;
uniform mat3 sensor;
uniform vec2 field;
uniform vec3 eye;
uniform float r;
uniform float angle;
uniform float tilt;
uniform float cylinder;
uniform float pixel;
uniform float limb;
uniform float spinBlur;
uniform float beamPower;
uniform float wake;
varying vec3 energy;
varying float edge;
void main(){
  float f=position.y*.5+.5;
  float h=abs(seed.x),pole=sign(seed.x);
  float a=tilt+seed.y;
  float lag=6.2831853*f;
  float lon=angle-lag-(h-1.)/cylinder;
  vec3 p=pole*h*vec3(sin(a)*sin(lon),cos(a),sin(a)*cos(lon));
  vec3 v=p-eye*r;
  float depth=length(v);
  vec3 ray=v/max(depth,.0001);
  vec3 tangent=vec3(p.z,0.,-p.x);
  vec3 side=normalize(cross(ray,tangent)+vec3(.000001));
  float thick=h*seed.z;
  float span=length(vec2(thick,pixel*depth));
  float impact=length(cross(ray,eye));
  float clear=dot(p,v)>0.?smoothstep(limb,limb+.009,impact):1.;
  clear*=smoothstep(.32,.8,depth/r)*(1.-smoothstep(.45,.81,h/r));
  // The near end follows the moving beam. Fade to violet in its wake.
  float t=lag/(.53+spinBlur*(2.54+seed.w*.93));
  float tail=smoothstep(0.,.065,t)*(1.-smoothstep(.18,1.,t))*exp(-1.46*t);
  // A diffuse, advecting afterglow carries the direction of travel even
  // when two consecutive exposures are nearly half a turn apart.
  float knot=.5+.5*cos(lon-wake+.69*log(h)+seed.y*4.);
  float power=spinBlur*beamPower*clear*thick/span*(.55+.63*seed.w)/(1.+.33*h);
  vec3 tint=mix(vec3(.31,.82,1.33),vec3(.21,.106,.92),smoothstep(.04,.71,t))*tail*(.46+.21*knot);
  tint+=vec3(.18,.38,1.12)*(.043+.48*pow(knot,4.));
  energy=tint*power*mix(.086,.033,step(.05,seed.z));
  edge=position.x;
  vec3 local=(v+position.x*span*side)*sensor;
  gl_Position=projectionMatrix*vec4(0.,0.,-8550.,1.);
  gl_Position=vec4(local.xy/field,-local.z*(gl_Position.z/gl_Position.w),-local.z);
}
