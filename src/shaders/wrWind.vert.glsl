// Ballistic wind filaments before the collision. The weaker wind fills
// the inside of the bow. The denser WC9 wind wraps around its outside.
attribute vec4 nozzle;
attribute vec4 emission;
uniform float windCount,speedRatio;
varying vec4 streamLight;
varying vec2 streamUV;
void main(){
  float blue=step(.5,nozzle.w);
  bool local=emission.y<.52;
  float radius=mix(radiusA,radiusB,blue);
  float span=local?radius*12.:mix(5.7,3.18,blue);
  float speed=mix(1.,speedRatio,blue);
  float range=fract(emission.x+turns*pitch*speed/span);
  float lengthWR=mix(.042,.254,emission.w)*span;
  float t=position.x;
  float s=range*span+(t-.5)*lengthWR;
  if(nearWind<.0001){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float r=radius+max(0.,s);
  vec3 origin=mix(primary,secondary,blue);
  float seeds=nozzle.w*29.;
  vec3 dir=nozzle.xyz;
  vec3 tangent=normalize(cross(dir,vec3(.012,.019,1.)));
  float twist=.016*sin(6.*t+seeds)+.008*sin(13.*t-3.*seeds);
  vec3 wave=twist*tangent+.018*cos(4.*t+2.*seeds)*cross(tangent,dir);
  vec3 p=origin+r*normalize(dir+wave*mix(.46,1.,emission.z));
  vec3 cam=toCamera(p);
  vec3 stepWR=dir*sensor;
  vec2 flow=normalize(stepWR.xy-cam.xy*stepWR.z/min(-.001,cam.z)+vec2(1.e-6));
  float width=r*(.0014+.015*sq(emission.z));
  float px=width*focal/max(.0001,-cam.z);
  float cover=sat(px/1.06);
  cam.xy+=vec2(-flow.y,flow.x)*position.y*max(width,-1.06*cam.z/focal);
  gl_Position=vec4(cam.xy/field,-cam.z*.99964,-cam.z);
  float along=dot(axis,p)-apex;
  float lateral=length(p-axis*dot(axis,p));
  float wall=widthAt(max(along,0.))-lateral;
  float edge=smoothstep(-.034,.034,along)*smoothstep(-.04,.04,wall);
  float mask=mix(1.-edge,edge,blue);
  float opacity=mask*cover*smoothstep(0.,radius*.37,s)*smoothstep(0.,.045,range)*(1.-smoothstep(.64,1.,range));
  opacity*=1.-smoothstep(.13,.49,width/max(.001,-cam.z));
  opacity*=nearWind*windCount*mix(.38,1.,emission.w);
  // The dense clumps break up as the gas expands. Resolve both a warm
  // fast core and a fainter field of filaments farther from the limb.
  float fade=local?exp(-3.25*range):exp(-1.49*range);
  vec3 tint=mix(mix(carbon,amber,emission.z),hydrogen,blue);
  tint+=vec3(.39,.48,.71)*gauss((r/radius-1.)*.5);
  float energy=opacity*fade*(local?.135:.104);
  streamLight=vec4(tint*energy,energy*.085);
  streamUV=position.xy;
}
