attribute vec4 spectrum;
varying vec3 power;
varying vec3 psf;
void main(){
  float kind=4.*spectrum.x,l=spectrum.y,k=spectrum.z,seed=spectrum.w;
  bool spiral=kind<1.5;
  float r=length(position.xy);
  bool young=spiral&&kind>.5;
  vec2 local=young?rotate2(-winding(r)-barAngle)*position.xy:position.xy;
  float turn=kind<2.5?drift(r):0.;
  vec3 p=vec3(rotate2(turn)*local,position.z);
  if(spiral)p.z+=midplane(p.xy);
  vec3 rel=p-diskEye;
  vec4 coord=frame(rel*galactic);
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  if(coord.w<=0.||any(greaterThan(abs(coord.xy),vec2(1.12*coord.w))))return;
  float d=length(rel);
  float px=clamp(resolution.y/1080.,.64,2.27);
  float gain=0.,glint=0.;
  float m=pow(l,9.);
  vec3 white=vec3(1.08,.973,.897),blue=vec3(.23,.526,1.37),amber=vec3(1.47,.476,.136);
  vec3 tint=k<.5?mix(amber,white,smoothstep(0.,.51,k)):mix(white,blue,smoothstep(.53,1.,k));
  if(spiral){
    vec4 plane=population(local,.00054);
    float flux=young?min(5.,plane.g)*(.063+.91*seed*seed)+plane.a*.37:
      (.097+.43*plane.r+.17*plane.g)*exp(-r);
    if(flux<.001||r>1.22)return;
    float area=focal/max(.008,d);
    float response=min(1.17,pow(area/(654.*px),1.91)*.122);
    float bright=.17+.74*l*l+1.57*m+5.24*m*m+16.7*pow(l,124.);
    gain=flux*bright*response;
    if(young){
      tint=mix(white,blue,.084+.84*k);
      tint=mix(tint,vec3(1.73,.37,.61),.79*smoothstep(.054,.64,plane.a));
    }else tint=mix(tint,vec3(1.23,.84,.59),.52*(1.-smoothstep(.08,.52,r)));
    float fog=plane.b*smoothstep(-.019,.012,position.z);
    gain*=exp(-fog)*smoothstep(.006,.032,d);
    // The optically thin outskirts are still hidden from inside the bulge.
    float clear=smoothstep(.078,.42,length(diskEye));
    gain*=mix(.006,1.,clear);
    tint=mix(vec3(1.3,.83,.48),tint,clear);
    gain*=1.-smoothstep(.79,1.21,r);
    glint=smoothstep(.57,3.12,gain)*m;
  }else if(kind<2.5){
    float distanceScale=focal/(1359.*px);
    gain=(.003+.015*l+.127*m+.22*m*m)*min(5.,pow(.051*distanceScale/(.001+d),1.57));
    gain*=smoothstep(.00007,.00072,d);
    gain*=.57+.43*smoothstep(.16,.34,length(diskEye));
    glint=m*smoothstep(.06,.85,gain);
    tint=mix(tint,vec3(1.63,.827,.319),.22+.48*k);
  }else if(kind<3.5){
    float star=(.008+.17*m+.48*m*m+1.19*m*m*m*m);
    gain=star*min(1.76,.039+.934/(d+.81))*smoothstep(.005,.047,d);
    glint=smoothstep(.19,1.9,gain);
  }else{
    float pin=pow(l,28.);
    gain=(.004+.031*l+.143*m+.59*pin+1.86*pow(l,386.))*(.17+.83*seed);
    glint=.86*pin*seed;
    tint=mix(tint,vec3(.49,.71,1.18),.41);
  }
  #if MOBILE==1
    gain*=kind>=3.5?1.11:1.89;
  #endif
  // A portrait frame takes in a much larger solid angle. Integrate
  // halo and background light over that angle just as for the disk.
  // Otherwise the foreground stars wash out the bar on a narrow screen.
  if(kind>2.5){
    float aperture=min(1.,focal/(1.1*resolution.y));
    float response=mix(1.,max(.092,aperture*aperture),1.-smoothstep(.51,1.32,resolution.x/resolution.y));
    gain*=response;
    glint*=sqrt(response);
  }
  if(gain<.00023)return;
  float s=max(.455,(.254+.096*m+.216*glint)*px);
  float size=ceil(max(3.,s*(5.96+13.8*glint)));
  gl_Position=coord;
  gl_PointSize=size;
  float area=.49*size*size/(s*s);
  psf=vec3(area,glint,size);
  power=tint*gain*exterior*min(2.83,px*px*.261/(s*s));
}
