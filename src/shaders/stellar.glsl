// Trilinear noise on a sphere, sampled directly in the rotating stellar
// frame. The eight lattice corners fit into two bilinear lookups.
uniform sampler2D grain;
uniform float clock;
uniform float detail;
uniform float resolved;
uniform float burst;
uniform float activity;
uniform vec3 flame;
uniform vec3 limb;
uniform vec3 pole;
varying vec3 local;
varying vec3 normalV;
varying vec3 pos;
float field(vec3 p){
  vec3 i=floor(p),u=fract(p); u=u*u*(3.-2.*u);
  vec2 uv=(i.xy+vec2(17.,83.)*i.z+u.xy+.5)/256.;
  return mix(texture2D(grain,uv,-12.).r,texture2D(grain,uv+vec2(17.,83.)/256.,-12.).r,u.z);
}
float veins(vec3 p){
  return field(p)*.531+field(p*2.038+17.61)*.266+field(p*4.136+36.)*.134+field(p*8.29-16.)*.069;
}
