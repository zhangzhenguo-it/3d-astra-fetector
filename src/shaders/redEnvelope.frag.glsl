varying vec3 line;
float noise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Concentrate samples at the tangent. The same turbulent field is
// advected outwards into the extended red atmosphere and stellar wind.
void main(){
  vec3 ray=normalize(line);
  float mid=-dot(ray,eye);
  vec3 nearPoint=eye+ray*max(0.,mid);
  float b=length(nearPoint);
  if(b>3.64){gl_FragColor=vec4(0.);return;}
  float side=sqrt(max(0.,3.64*3.64-b*b));
  vec3 tangent=nearPoint/max(b,.001);
  float altitude=b-1.-rise(tangent,flowDomain(tangent));
  float glint=exp(-abs(altitude)*52.);
  float haze=exp(-abs(altitude)*3.15);
  float inside=smoothstep(.86,1.04,b);
  // Rays hitting the opaque disc receive only a short foreground path.
  float start=max(-mid,-side);
  float finish=mix(-sqrt(max(0.,1.-b*b)),side,inside);
  float column=0.,ember=0.;
  float shift=noise(gl_FragCoord.xy);
  for(int i=0;i<AIR_STEPS;i++){
    float f=(float(i)+shift)/float(AIR_STEPS);
    float u=2.*f-1.;
    float span=u<0.?-start:finish;
    float dist=mix(mix(start,finish,f),span*u*abs(u),inside);
    float stepSize=mix(finish-start,4.*span*abs(u),inside)/float(AIR_STEPS);
    vec3 p=eye+(mid+dist)*ray;
    float r=length(p);
    vec3 d=p/max(.001,r);
    float h=max(0.,r-1.);
    vec3 w=d*(.543-.0032*age+.19*sqrt(h+.01))+.14*p;
    vec4 a=eddy(w);
    vec4 z=eddy(d*(1.52+.83*h-.0067*age)+.125*a.rgb);
    float density=smoothstep(-.135,.29,a.g*.71+z.a*.64+a.a*.52);
    float tail=exp(-h*3.6)*.133+exp(-h*17.)*.67;
    float gas=stepSize*(tail+.0031)*(.052+1.3*density*density)*(1.-smoothstep(2.43,3.61,r));
    column+=gas;
    ember+=gas*smoothstep(.06,.37,a.b+z.g);
  }
  vec3 light=vec3(1.69,.089,.023)*column+vec3(1.51,.222,.068)*ember;
  light*=mix(.113,1.,inside);
  vec4 grains=eddy(tangent*1.03+vec3(0.,0.,-.004*age));
  light+=vec3(1.61,.091,.023)*(.233*glint+.032*haze)*(.78+grains.a);
  gl_FragColor=vec4(light*detail*(1.-.62*event.w*smoothstep(.29,.94,tangent.z)),0.);
}
