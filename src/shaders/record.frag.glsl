// NASA/JPL photographs registered on two independent machined surfaces.
// Work in the pressing's tangent plane so highlights travel across the
// metal as the lens orbits. The player never spins the sealed record.
uniform sampler2D photograph;
uniform float reveal;
varying vec2 point;
varying vec3 eye;
const float tau=6.28318530718;
float bell(float x){return exp(-x*x);}
float lines(float phase){
  // Suppress individual grooves as they pass the pixel footprint.
  return cos(phase)*(1.-smoothstep(.8,3.1,fwidth(phase)));
}

void main(){
  vec2 p=point;
  vec3 v=normalize(eye);
  float r=length(p);
  vec2 radial=p/max(.001,r);
  vec2 tangent=vec2(-radial.y,radial.x);
  vec3 gold=vec3(1.,.489,.092);
  vec3 straw=vec3(1.,.727,.324);
  float grazing=pow(1.-max(0.,v.z),3.);
  vec3 surface;
  float alpha=1.;

#ifdef ENGRAVED_LID
  vec2 uv=vec2(.500,.503)+p*vec2(.4435,.4440);
  vec3 source=texture2D(photograph,uv).rgb;
  float polish=dot(p,vec2(.737,-.676));
  float k=polish-v.x*.87+v.y*.47;
  float hair=lines(polish*1894.+sin(dot(p,vec2(147.,26.)))*.36);
  float stria=lines(polish*814.+p.x*14.)*.019+hair*.016;
  // Separate the white incisions and residual fine scratches from the
  // broad, baked illumination. Keep the pulsar ticks bright in minification.
  float incised=smoothstep(.21,.86,source.b+.15*source.g);
  float etch=max(incised,smoothstep(.29,.96,source.g)*source.r*.73);
  float edge=clamp((dFdx(etch)-dFdy(etch))*.57,-.32,.32);
  float key=.46*bell((k+.22)*3.2)+.29*bell((k-.73)*5.6);
  float fill=.063+.068*max(0.,v.z)+.046*dot(radial,vec2(.77,.51));
  float patina=.46*source.r+.24*source.g+stria;
  surface=gold*(fill+key)*(.3+patina)+straw*(.024*source.g+.08*key*key);
  surface+=gold*.015+vec3(.60,.37,.15)*grazing;
  surface+=straw*max(0.,etch*1.49+edge)*(1.+key);
  surface+=vec3(1.,.89,.58)*pow(incised,3.)*.92;
  // Optical section through the lid only. Both edge lips, the seal and
  // the recessed record underneath remain real, occluding geometry.
  alpha=smoothstep(-.23,.23,p.x*.82+p.y*.27+1.16-reveal*2.32);
#else
  vec2 uv=vec2(.4904,.5064)+p*vec2(.4756,.4675);
  vec3 source=texture2D(photograph,uv).rgb;
  vec2 light=normalize(vec2(.81,.41)-v.xy*1.47);
  float a=dot(light,tangent);
  float b=dot(vec2(-light.y,light.x),tangent);
  float lobe=1.49*bell(a*6.35)+.41*bell(a*2.25)+.17*bell(b*6.17);
  float track=lines(tau*(318.*r+.29*sin(17.*r)+.17*sin(51.*r)));
  float bands=lines(tau*85.*r)*.062+lines(tau*143.*r)*.058;
  float grooves=.9+bands+.152*track+.104*sin(189.*r)*sin(38.*r);
  float pressed=.08+.65*source.g+.12*source.r;
  float shine=lobe*(.88+.12*dot(light,radial));
  surface=gold*(.054+.73*pow(pressed,2.6))*grooves+straw*shine*(.43+.56*grooves);
  surface+=vec3(1.,.92,.69)*1.2*bell(a*26.);
  surface*=1.-.19*smoothstep(.93,.94,r);
  // The label and the hand-scribed runout are part of the original plate.
  float ink=smoothstep(.12,.62,source.g);
  vec3 centre=mix(vec3(.006,.004,.002),mix(straw,vec3(.94,.82,.55),.49),ink)*(.08+.83*source.r*source.r);
  centre+=vec3(.14,.091,.045)*lobe*(.31+.55*ink);
  vec3 lead=vec3(.007,.006,.005)+source*vec3(.55,.36,.19)+.017*shine;
  float label=smoothstep(.342,.349,r);
  vec3 core=mix(centre,lead,label);
  float width=max(.0015,fwidth(r));
  surface=mix(core,surface,smoothstep(.483-width,.483+width,r));
  surface+=.36*straw*bell((r-.485)/width);
  surface+=.32*straw*bell((r-.991)/width);
#endif
  gl_FragColor=vec4(max(vec3(.0),surface),alpha);
}
