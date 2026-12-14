// Resolve sub-voxel dust, the narrow ionisation front and wind shears on
// the full sensor. Positions follow the first optically significant layer
// of the ray, so foreground folds move away from the cloud behind them.
varying vec2 q;
uniform sampler2D clouds,skin;
uniform float fade;
uniform vec2 texel;
void main(){
  vec4 base=texture2D(clouds,q);
  vec4 aux=texture2D(skin,q);
  if(base.a+base.g+base.r+base.b<.00008)discard;
  vec3 ray=toRay(q);
  float t=max(.001,depthOf(aux.rg));
  vec3 p=eye+ray*t;
  float pixelSize=max(.00001,t/focal);
  vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
  vec4 mean=.25*(texture2D(clouds,q+dx)+texture2D(clouds,q-dx)
    +texture2D(clouds,q+dy)+texture2D(clouds,q-dy));
  base=clamp(base+(base-mean)*.53,vec4(0.),base*1.38);
  float view=1.-smoothstep(.079,.62,pixelSize);
  float detail=1.-smoothstep(.008,.074,pixelSize);
  // Retain soft internal scattering on the main body and long, ragged
  // wind shadows. Each successive octave shears the following octave.
  vec3 tr=shadowSpace(p);
  vec4 a=texture(stir,tumble*tr*.049);
  vec3 shell=tr+2.43*(a.zxy-.5);
  vec4 b=texture(stir,tumble*shell*.193);
  vec3 warp=shell+.56*(b.yzx-.5);
  vec4 c=texture(stir,tumble*warp*.687);
  vec3 filament=tumble*(warp+.11*(c.brg-.5));
  vec4 d=texture(stir,filament*2.37);
  vec3 ripple=filament+.037*(d.gbr-.5);
  vec4 e=texture(stir,tumble*ripple*9.61);
  vec4 f=texture(stir,ripple*38.2+e.rbg*.28);
  float fine=.47*(c.w-.5)+.37*(d.g-.5)+.29*(d.w-.5)+.28*(e.w-.5)+.21*(f.x-.5);
  float grooves=.41*b.r+.26*c.b+.2*d.x+.13*e.r;
  float rill=gauss((grooves-.49)*22.);
  float fray=(.49*c.x+.32*d.y+.19*e.b-.5)*1.43;
  // Optical constraints from the registered HST field. Use its measured
  // folds within the cloud only. Grazing and rear views use the independent
  // density and temperature solution, never a reprojected picture.
  vec2 uv=hubbleUV(p.xy+.061*(c.xy-.5));
  float border=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  float registerWeight=smoothstep(.29,.95,-ray.z)*smoothstep(.006,.104,border)
    *(1.-.73*infrared)*view;
  vec4 observed=texture(ridges,uv);
  float shadow=observed.r-.28;
  float bias=observed.g-.5;
  float fold=observed.a-.5;
  float warm=sat(.41+1.3*bias);
  float cold=1.-warm;
  float depth=sat(base.a);
  float frost=aux.b;
  float veil=aux.w;
  float front=registerWeight*depth;
  float grade=registerWeight*clamp(3.24*shadow+1.68*fold,-1.27,1.68);
  float variation=view*(.97*fine+.92*fray+.5*(b.a-.5)+.89*(a.g-.5));
  float density=exp2(variation+grade);
  vec3 color=base.rgb*mix(1.,density,.87);
  // Scattered light from the far pillar cools through the intervening
  // dust. The foreground rampart carries warmer, denser channels.
  color*=mix(vec3(1.),vec3(.753+.722*warm,.778+.21*cold,.61+.79*cold),front);
  vec3 body=vec3(.066,.019,.014)*warm+vec3(.013,.032,.063)*cold;
  color+=front*body*sq(max(.0,observed.r*2.7))*(.36+fine);
  vec3 horizon=mix(vec3(.41,.121,.023),vec3(.21,.26,.35),infrared);
  float shadowLine=gauss((grooves-.286)*9.);
  color*=1.-(.19+.16*detail)*view*shadowLine;
  color+=horizon*depth*view*(.09+.65*frost)*rill*max(.0,.21+.54*fine);
  color+=vec3(.481,.207,.021)*front*observed.b*(.19+frost)*(.51+1.42*fold);
  // The cold filaments stay in place. Only the outer plasma travels.
  vec3 advected=warp*vec3(1.74,.54,1.98)-vec3(0.,.036,0.)*age;
  vec4 current=texture(stir,advected);
  float drift=texture(stir,advected*3.46+.35*current.bgr).a;
  float thread=sat(.5+fray+.69*(current.g-.5)+.58*(drift-.5));
  vec3 iceLight=mix(vec3(.16,.743,1.),vec3(.19,.36,1.),infrared);
  color+=iceLight*veil*(.021+.169*thread*thread)*view*(1.-.83*depth*(1.-infrared));
  float alpha=sat(depth+view*depth*(1.-depth)*(1.86*fray+.74*fine));
  color*=1.+(alpha-depth)*.87;
  gl_FragColor=vec4(max(vec3(0.),color),alpha)*fade;
}
