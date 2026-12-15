// Each instance is a freely moving clump or grain in the wind. The
// cyclic coordinate only wraps where the entire packet has faded out.
attribute vec4 birth;
attribute vec4 offsetWR;
uniform float lifetime,population,modeWR;
varying vec2 offsetOnGrain;
varying vec4 radiance;
varying vec3 plumeSeed;
void main(){
  bool tracer=modeWR>1.5;
  float s=tracer?traceRadius+birth.x*(.039+.009*traceRadius):mod(birth.x+turns*pitch,lifetime);
  float rimAngle=tracer?traceRim+birth.y:birth.y;
  vec2 rim=vec2(cos(rimAngle),sin(rimAngle));
  float width=widthAt(s);
  float a=max(0.,s/pitch);
  float gap=tracer?smoothstep(0.,.24,s)*tag:smoothstep(0.,.016,s)*(1.-smoothstep(.71,1.,s/lifetime));
  float grains=step(.5,modeWR);
  float dust=dustAt(s,offsetWR.w);
  float birthGlow=clump(s,rim);
  float factor=gap*plume*rangeFade(s);
  if(modeWR==1.)factor*=dust;
  if(factor<.00002){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float spreadWR=mix(.051,.117,smoothstep(3.,24.,a));
  float wave=offsetWR.x*spreadWR;
  vec3 p=outflow(s,rim,wave);
  vec3 cam=toCamera(p);
  float distanceWR=length(cam);
  float grow=width*(1.+.023*s)+bend;
  float unitArea=tau*grow*lifetime/population;
  float radius=min(67.,sqrt(unitArea)*mix(.72,2.23,birth.z));
  // As the lens pulls back the grains in the tagged parcel become
  // subpixel. Integrate their unresolved emission into a soft core.
  float unresolved=tracer?smoothstep(15.,187.,distanceWR):0.;
  if(tracer)radius=(.0014+.00041*s)*(.36+1.14*birth.z)*(1.+1.82*unresolved);
  else if(grains>.5)radius*=.017*(.43+1.3*birth.z);
  float pixel=radius*focal/max(.0001,-cam.z);
  float apparent=max(pixel,mix(1.4,1.15,grains));
  float visibility=min(1.,sq(pixel/apparent))*smoothstep(1.3,3.4,distanceWR/max(radius,.0001));
  visibility*=1.-smoothstep(.09,.39,apparent/focal);
  if(cam.z>=0.||visibility<.0002){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // Project the radial motion, without the apparent angular sweep of
  // the spiral. A single shutter interval stretches nearer grains.
  vec3 motion=p*sensor;
  vec2 vel=motion.xy-cam.xy*motion.z/cam.z;
  vec2 dir=normalize(vel+vec2(.000001));
  float speed=length(vel)/max(.0001,length(p));
  float elong=mix(.32,1.89,grains)*speed;
  float stretch=1.+elong*(.39+birth.w);
  float shortSide=apparent*(-cam.z)/focal;
  vec2 screenOffset=shortSide*(dir*position.x*stretch+vec2(-dir.y,dir.x)*position.y);
  gl_Position=vec4((cam.xy+screenOffset)/field,-cam.z*.99964,-cam.z);
  vec3 glow=mix(hydrogen,amber,.49+.45*offsetWR.y);
  glow+=vec3(.55,.51,.47)*exp(-s*2.1);
  vec3 tint=mix(glow,thermal(s,offsetWR.w),dust);
  float visibilityDust=cooling(s)*(.33+.67*pow(abs(rim.x),6.));
  float density=mix(.4+.48*exp(-s*.36),visibilityDust,dust);
  float strength=(.56+birth.w*birth.w)*(1.+1.21*birthGlow)*density;
  if(tracer){
    tint=mix(vec3(.53,.86,1.24),vec3(1.39,.89,.34),dust);
    tint+=vec3(.19,.26,.37)*unresolved;
    strength=(.66+.44*birth.w)*(.49+.83*dust);
  }
  // Match the draw boundaries to projected size. No emitter group
  // appears or vanishes all at once as the lens crosses an LOD.
  if(!tracer){
    float range=length(eye);
    if(lifetime>2000.)factor*=smoothstep(97.,284.,range)*(1.-smoothstep(50000.,160000.,range));
    else if(lifetime>500.)factor*=1.-smoothstep(10800.,26000.,range);
    else if(lifetime>100.)factor*=1.-smoothstep(237.,730.,range);
    else if(lifetime>10.)factor*=1.-smoothstep(598.,2300.,range);
    else factor*=1.-smoothstep(54.,147.,range);
  }
  float light=factor*visibility*strength/stretch;
  radiance=light*vec4(tint*mix(.018,.94,grains),mix(.009,.11,grains));
  plumeSeed=vec3(birth.w*43.,offsetWR.z*31.,grains);
  offsetOnGrain=position.xy;
}
