varying vec3 energy;
varying vec2 relative;
varying float major,width,starDepth;
uniform sampler2D skin,clouds;
uniform vec2 resolution;
uniform float fade;
void main(){
  vec2 p=relative;
  float d=length(p),r=d*width;
  float spread=.546+min(1.86,width*.0151);
  // Include the variance of a one-pixel aperture. Preserve total flux
  // when an unresolved core travels between pixel centres.
  float s=sq(spread);
  float central=exp(-r*r/(s+1./6.))*s/(s+1./6.);
  vec2 x=p*width;
  float diag=min(abs(x.x+x.y),abs(x.x-x.y))*.707;
  float six=min(abs(x.x),abs(abs(x.y)*.866-.5*abs(x.x)));
  float rays=mix(lineLight(diag,1.96,1.),lineLight(six,2.2,1.),infrared);
  float spikes=rays*major*exp(-d*6.3);
  float wing=.153*exp(-1.44*r/spread)+major*(.126*exp(-d*23.)+.011*exp(-d*7.));
  vec3 rgb=energy*(central*(1.47+major*3.1)+wing+.66*spikes);
  if(fade>.0001){
    vec2 uv=gl_FragCoord.xy/resolution;
    float depth=depthOf(texture2D(skin,uv).rg);
    float mask=smoothstep(-.24,1.54,starDepth-depth)*texture2D(clouds,uv).a*fade;
    rgb*=mix(vec3(1.),vec3(.059,.018,.008)*infrared,mask);
  }
  gl_FragColor=vec4(rgb*(1.-smoothstep(.37,.5,d)),1.);
}
