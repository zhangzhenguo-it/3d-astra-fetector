attribute float intensity;
attribute vec3 origin;
attribute vec4 spectrum;
uniform float stellar;
uniform vec2 resolution;
varying vec3 energy;
varying vec2 relative;
varying float major,width,starDepth;
void main(){
  vec3 p=origin-eye;
  float d=length(p);
  bool optical=spectrum.y>2.5;
  bool association=spectrum.y>1.5&&!optical;
  bool deep=!association&&!optical&&spectrum.y>.5;
  float angular=focal/max(1.,range);
  float band=deep?.002+.91*infrared:optical?.93*smoothstep(.63,4.8,angular):association?1.:.63;
  float radial=487./max(28.,d);
  float k=sqrt(min(1.,radial));
  float a=intensity*(.51+.49*k);
  major=smoothstep(.51,1.37,a);
  float power=(.008*smoothstep(.0,.063,a)+.82*pow(a,2.37))*stellar*band;
  float focus=clamp(sqrt(focal*.001),.52,1.71);
  float scale=1.47+3.17*smoothstep(.19,.82,a)+major*(23.+12.*a);
  float extra=min(1.6,233./max(d,5.));
  if(association)scale+=major*(43.+32.*extra);
  if(!optical&&!deep){
    vec2 uv=fieldUV((origin.xy-pivot.xy)*modelLY);
    float ragged=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float feather=smoothstep(.0,.19,ragged);
    vec3 dust=textureLod(medium,uv,3.).rgb;
    float obscured=smoothstep(-192.,95.,-origin.z);
    power*=feather*exp(-3.1*dust.b*obscured);
  }
  float size=scale*focus*(.76+.25*extra);
  // A point primitive vanishes once its centre leaves the frame. A
  // finite footprint lets the diffraction rays cross the edge smoothly.
  width=clamp(size,4.5,183.);
  gl_Position=projectEye(origin);
  gl_Position.xy+=position.xy*width*gl_Position.w/resolution;
  relative=position.xy*.5;
  starDepth=d;
  vec3 color=mix(vec3(1.,.43,.146),vec3(.379,.663,1.),
    smoothstep(.08,.93,spectrum.x));
  float pulse=.975+.025*sin(age*(.33+.31*spectrum.z)+spectrum.w*13.);
  energy=color*power*pulse*min(1.,size*size*.52)*(.78+.33*extra);
  energy*=smoothstep(1.,12.,d)*(1.-smoothstep(3030.,7340.,d));
  if(association)energy*=1.52+.91*major;
  if(gl_Position.w<1.||max(max(energy.r,energy.g),energy.b)<.00089)gl_Position=vec4(2.,2.,2.,1.);
}
