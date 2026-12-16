attribute vec4 spectrum;
uniform float redLight,gravity;
varying vec3 flux;
varying vec4 spread;
vec3 spectrumAt(float k){
  vec3 red=mix(vec3(1.43,.245,.058),vec3(1.24,.794,.376),smoothstep(.06,.39,k));
  return mix(red,mix(vec3(.89,.956,1.19),vec3(.287,.563,1.57),smoothstep(.58,.99,k)),smoothstep(.36,.67,k));
}
void main(){
  vec3 v=position-eye;
  float d=length(v);
  float m=spectrum.y,k=spectrum.x;
  vec3 col=spectrumAt(k);
  float l=spectrum.z;
  float aperture=clamp(resolution.y/1024.,.63,2.18);
  float fall,wide;
  if(spectrum.w>2.){
    float reveal=smoothstep(89.,108.,age);
    float swarm=mix(.036,reveal,smoothstep(.0,1.,spectrum.w-3.));
    fall=(.053+1.37*m)*swarm*(1.-smoothstep(151.,163.,age))*smoothstep(.069,.63,d)*min(2.1,7./(.73+d));
    wide=2.21+4.59*m+1.74*l;
    col=mix(col,vec3(.39,.61,1.32),.5*reveal);
  }else if(spectrum.w<.5){
    // The bulge is luminous on the far shore, behind the CMZ.
    fall=(.067+.73*m)*(.43+108./(100.+d))*smoothstep(1.,8.,d);
    wide=1.9+2.9*m+1.1*l;
  }else{
    float inner=1./(.14+d);
    float star=.011+.49*m+.024*l;
    fall=star*(1.+2.58*inner)*min(1.64,27./(2.+d));
    float fog=mix(.7,1.,smoothstep(3.,14.,d));
    fall*=fog*smoothstep(.0001,.005,d);
    wide=1.94+3.64*m+.71*l+min(9.,inner*(.56+2.67*m));
    col*=mix(vec3(1.),vec3(1.62,.91,.46),redLight);
  }
  #if !defined(ATLAS) && !defined(NURSERY)
    if(cluster>0.){
      float range=length(eye);
      float farView=smoothstep(14.,78.,range);
      float pin=.026+.135*m*m+.69*pow(m,16.);
      fall*=mix(1.,pin*(1.+.69*farView),cluster);
      // The faint population is integrated along the ray. Fade its
      // point response below the noise floor before any dust lookups.
      if(age>1198.&&spectrum.w>.5){
        // At low angular separations the integrated cusp takes over.
        // The extended population stays individually visible for longer.
        float pixel=range/focal;
        fall*=1.-smoothstep(.04,.53,pixel)*smoothstep(71.,316.,range);
      }
      float contrast=fall*level*localLight;
      float resolved=smoothstep(.00072,.0036,contrast);
      fall*=mix(1.,resolved,cluster);
      if(fall<.000015){
        gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=1.;
        return;
      }
      vec3 tr=transmitted(nuclearLane(v/max(.001,d),d).x);
      vec3 light=mix(vec3(1.42,.436,.193),vec3(1.12,.928,.714),smoothstep(.09,.54,k));
      light=mix(light,vec3(.431,.732,1.49),smoothstep(.49,.87,k));
      col=mix(col,light*tr,cluster);
      wide*=1.+cluster*(.08+.23*m*m);
    }
  #endif
  float size=aperture*wide;
  #ifdef ATLAS
    vec3 n=normalize(v);
    vec2 coord=vec2(atan(n.z,n.x)/3.14159265,asin(clamp(n.y,-1.,1.))*.63661977);
    gl_Position=vec4(coord,0.,1.);
    size=wide*resolution.x/4870.;
  #else
    // The angular separation of the primary image in the weak field.
    // Only displace a background star. During the final approach the
    // geodesic shader takes over both images and the Einstein ring.
    if(age>628.){
      float r=length(eye);
      vec3 axis=-eye/r;
      float z=dot(v,axis);
      if(z>r){
        vec3 offset=v-axis*z;
        float beta=length(offset)/z;
        float theta2=4.*gravity*(1./r-1./z);
        float delta=.5*(sqrt(beta*beta+4.*theta2)-beta);
        float weight=smoothstep(628.,668.,age)*(1.-smoothstep(.3,.82,beta));
        v+=offset*(delta/max(.00001,beta))*weight;
      }
    }
    gl_Position=frame(v);
    if(gl_Position.w<=0.)gl_Position=vec4(2.,2.,2.,1.);
  #endif
  gl_PointSize=ceil(max(4.,size));
  vec2 raw=size*size/vec2(42.,11.);
  vec2 footprint=max(vec2(.52,.97),raw*vec2(.62,.87)+vec2(.135,.21));
  spread=vec4(gl_PointSize*gl_PointSize/footprint,raw/footprint*vec2(1.,.094));
  flux=col*(fall*level*localLight);
  #if !defined(ATLAS) && !defined(NURSERY)
    if(cluster>0.&&max(max(flux.r,flux.g),flux.b)<.0001){
      gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=1.;
    }
  #endif
}
