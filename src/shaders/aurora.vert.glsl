// Three separate curtains following a magnetic oval on the night side.
// Their lower edges follow the field, the higher rays fan out toward
// the pole. The terrain itself hides any folds beyond the horizon.
uniform float clock;
uniform vec3 localLight;
uniform float curtain;
varying vec4 ribbon;
void main(){
  float u=uv.x*6.2831853,v=uv.y;
  float phase=clock*.19;
  float fold=.015*sin(5.*u+phase)+.009*sin(13.*u+phase*1.39)+.003*cos(39.*u-phase);
  float a=1.095+fold+.03*curtain+v*.029;
  float theta=u+.013*v*sin(7.*u+phase);
  vec3 unit=vec3(cos(a)*sin(theta),sin(a),cos(a)*cos(theta));
  float ray=.8+.13*sin(11.*u+1.57*phase)+.07*sin(31.*u+2.*phase);
  vec3 p=unit*(1.008+.003*curtain+v*.099*ray);
  ribbon=vec4(u,v,dot(unit,localLight),abs(curtain));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
