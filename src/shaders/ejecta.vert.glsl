attribute vec4 seed;
uniform vec3 tangent;
uniform vec3 axis;
uniform vec3 depth;
uniform float age;
uniform float opacity;
uniform float ice;
uniform float pixel;
varying vec3 lum;

void main(){
  float speed=.38+.62*position.y;
  float phase=fract(age*(.086+.077*seed.y)/(.68+speed*.6)+position.x);
  float az=position.z*6.283185;
  float slot=floor(seed.x*7.)-3.;
  float k=sin(2.68*slot+.42);
  float v=phase*speed;
  float foam=seed.z*seed.z;
  float along,normal,high,brightness;
  vec3 tint;
  if(ice>.5){
    // Unequal, slightly fanned vents on a long fracture. A broad, dim cloud
    // of frost envelops the smaller grains in the centre of each stream.
    float base=slot*.04+.012*k;
    float spread=(.002+v*(.038+.208*foam));
    along=base+v*(base*.39+k*.054)+cos(az)*spread;
    normal=.013*k+v*k*.053+sin(az)*spread;
    high=(v*(1.91-phase)*(.254+.086*k))-.004-.5*(base*base);
    brightness=.025*(.8+.24*k)*exp(-phase*3.6)*(1.-smoothstep(.47,.97,phase));
    tint=vec3(.51,.793,1.);
  }else{
    // Volcanic material on Io arches over and falls back toward the ground.
    float spread=v*(.242+.23*foam);
    along=cos(az)*spread+.053*v;
    normal=sin(az)*spread;
    high=.804*v*(1.-phase)-.006;
    float fire=exp(-high*31.);
    brightness=.013*(1.-smoothstep(.32,.94,phase))*(.65+fire*5.);
    tint=mix(vec3(.62,.727,.846),vec3(1.4,.247,.024),clamp(fire,0.,1.));
  }
  vec3 pt=tangent*along+depth*normal+axis*high;
  vec4 eye=modelViewMatrix*vec4(pt,1.);
  gl_Position=projectionMatrix*eye;
  float width=.0038+.033*phase+.011*foam;
  gl_PointSize=clamp(width*pixel,1.8,34.);
  lum=tint*opacity*brightness*(1.-.54*foam)*(.46+.54*seed.w);
  if(seed.w<.065){
    gl_PointSize=clamp(.003*pixel,1.,2.8);
    lum*=6.;
  }
}
