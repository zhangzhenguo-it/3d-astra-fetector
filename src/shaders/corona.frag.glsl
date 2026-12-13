uniform vec3 flareDirection;
void main(){
  // Shortest line of sight to the opaque body, in its own local axes.
  vec3 v=normalize(-pos);
  vec3 normal=normalize(normalV);
  vec3 closest=normal-v*dot(normal,v);
  float h=max(0.,length(closest)*1.94-1.);
  vec3 ray=normalize(closest);
  float t=clock*.041;
  vec3 p=ray+vec3(.076*h,.062*sin(3.16*ray.x+t)*h,.018*t);
  float polar=abs(ray.y*.97+.24*ray.x);
  float pressure=veins(p*6.62+.389*t);
  float under=veins(p*31.32+pressure*2.+vec3(t,-h*4.,-.377*t));
  float plume=veins(p*84.+under*2.+vec3(6.*h-t,t,-t*.52));
  float strand=field(p*231.+plume*2.43+vec3(t,2.*h,-t*.66));
  float fieldLines=smoothstep(.32,.87,under*.63+.34*plume+.21*strand-.07);
  float wind=pow(max(.0,pressure),2.4)*(.31+.43*under+.59*fieldLines);
  float lid=pow(max(.016,plume),2.68);
  float glow=exp(-h*5.4)*wind+.84*exp(-h*(2.1+3.6*polar))*wind*under;
  float spicules=exp(-h*(69.-45.*fieldLines))*(1.36*strand+lid+.66*plume);
  float torch=exp(-h*(22.-14.3*pressure))*fieldLines*lid*5.94;
  vec3 col=limb*(glow*.57+torch*.91+spicules*.67);
  col+=flame*(.3*exp(-h*129.)+.068*glow);
  float velocity=pow(max(0.,dot(ray,flareDirection)),58.);
  col+=burst*velocity*vec3(1.98,2.11,4.02)*exp(-h*5.3)*(.27+plume+fieldLines);
  #ifdef BARNARD
  // A low chromosphere with one fan of coronal loops above it.
  col*=.55+.19*exp(-9.*h)+.31*velocity;
  col+=flame*velocity*fieldLines*exp(-27.*h)*.22;
  #endif
  gl_FragColor=vec4(col*resolved*(1.-smoothstep(.51,.934,h)),1.);
}
