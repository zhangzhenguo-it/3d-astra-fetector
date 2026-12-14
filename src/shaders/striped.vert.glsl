// Retarded split-monopole sheet. At a fixed longitude the alternating
// stripes travel outward at c. The time base is the slow-motion clock.
uniform mat3 sensor;
uniform vec3 eye;
uniform float r;
uniform vec2 field;
uniform float cylinder;
uniform float angle;
uniform float tilt;
varying vec3 stripPoint;
varying vec2 sheet;
varying float reach;
void main(){
  float phase=uv.y*6.2831853;
  float rho=.93+uv.x*21.2;
  float az=phase+angle-rho;
  float elevation=-atan(tan(tilt)*cos(phase));
  vec3 normal=vec3(cos(elevation)*sin(az),sin(elevation),cos(elevation)*cos(az));
  vec3 p=normal*rho;
  stripPoint=p;
  sheet=vec2(rho,phase);
  reach=smoothstep(.0,.046,uv.x)*(1.-smoothstep(.65,1.,uv.x));
  vec3 local=(p-eye*(r/cylinder))*sensor;
  reach*=smoothstep(.063,.71,length(local));
  gl_Position=projectionMatrix*vec4(0.,0.,-8740.,1.);
  gl_Position=vec4(local.xy/field,-local.z*(gl_Position.z/gl_Position.w),-local.z);
}
