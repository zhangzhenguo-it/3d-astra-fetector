uniform vec3 eye;
uniform mat3 sensor;
uniform vec2 field;
uniform float age,gas,focal;
uniform highp sampler3D cells;
attribute vec4 source;
attribute vec4 edge;
attribute vec4 wave;
centroid varying vec2 uvWind;
centroid varying vec3 flux;
void main(){
  // Wind stripped from a massive star bends into the common outflow.
  // Each wake travels through a continuous 3D turbulent velocity field.
  float seed=wave.x;
  float start=fract(wave.y+(age-532.)*.047*wave.w);
  float t=start+position.y*(.021+.15*seed);
  float d=(.04+max(0.,t)*.96)*source.w;
  vec3 at=source.xyz;
  vec3 away=normalize(at-vec3(0.,.48,0.));
  vec3 bend=normalize(edge.xyz+away*(d*.64+.13));
  vec3 p=at+d*bend;
  vec3 swirl=textureLod(cells,p*.065-vec3(.0004,.0007,.00037)*age,0.).xyz-.5;
  p+=d*.38*swirl;
  vec3 v=(p-eye)*sensor;
  vec3 tangent=bend*sensor;
  vec2 dir=normalize(tangent.xy-v.xy*tangent.z/min(v.z,-.0001)+vec2(.0001));
  float width=(.01+.039*wave.z+d*.112)*(.28+.77*seed);
  float coverage=clamp(width*focal/max(.001,-v.z),0.,1.);
  v.xy+=vec2(-dir.y,dir.x)*position.x*max(width,-v.z/focal);
  float fade=smoothstep(.0,.13,start)*(1.-smoothstep(.59,1.,start))*smoothstep(.0,.13,t);
  float local=gas*fade*coverage*smoothstep(.28,.74,-v.z);
  float temp=clamp(.93-.69*t+swirl.y,0.,1.);
  vec3 tint=mix(vec3(.33,.093,.56),vec3(.027,.483,1.21),temp);
  flux=tint*(.026*local*edge.w*(.43+.81*wave.z)/(1.+d*d));
  uvWind=position.xy;
  gl_Position=vec4(v.xy/field,-v.z*.99965,-v.z);
}
