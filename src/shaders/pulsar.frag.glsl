// All distances here are in radii of PSR B0531+21. The background and
// the visible fraction of the far hemisphere use the same bending table.
uniform sampler2D table;
uniform samplerCube inside;
uniform sampler2D galaxy;
uniform highp sampler3D turbulence;
uniform mat3 sensor;
uniform mat3 sidereal;
uniform mat3 magnetic;
uniform vec3 eye;
uniform float r;
uniform float pixel;
uniform float limb;
uniform float compactness;
uniform float lapse;
uniform float age;
uniform float fullTurn;
uniform float spinBlur;
uniform float wake;
uniform float discPower;
uniform float lensPower;
uniform float beamPower;
uniform float crossing;
uniform float frameLight;
varying vec3 optic;
#include <bending>
float bell(float x){return exp(-x*x);}
vec4 noise3(vec3 p,float lod){return textureLod(turbulence,p/72.,max(0.,lod));}
vec3 space(vec3 dir,float width){
  vec3 d=sidereal*dir;
  vec2 uv=vec2(.5+atan(d.z,d.x)/(2.*pi),.5+asin(clamp(d.y,-1.,1.))/pi);
  vec3 g=textureLod(galaxy,uv,clamp(log2(940.*width),0.,6.)).rgb;
  float lod=clamp(log2(width*float(textureSize(inside,0).x)*.51),0.,7.);
  vec3 nebula=textureLod(inside,dir,lod).rgb;
  // The arcs behind the star are the actual surrounding wind, including
  // directions which the compact star bends into the field of view.
  return frameLight*nebula+.36*pow(g,vec3(2.25))*vec3(.24,.38,.69)+vec3(.00053,.001,.0024);
}
// Fast exposure on the gravity-bent surface. Evaluate the polar trail in
// spin longitude so it follows a small circle over the limb and across the
// far hemisphere. The two caps lead their tails in the same direction.
vec3 sweptSurface(vec3 n,float lod){
  vec3 east=magnetic[0];
  vec2 lon=vec2(dot(n,east),dot(n,cross(east,vec3(0.,1.,0.))));
  vec2 cap=lon*sign(n.y)/max(length(lon),.0001);
  float front=exp(26.*(dot(cap,vec2(-.080,.996))-1.));
  float trail=exp(5.8*(dot(cap,vec2(-.514,.858))-1.));
  float tail=exp(1.88*(dot(cap,vec2(-.985,.170))-1.));
  float band=abs(n.y)-magnetic[1].y;
  // The sharpest material rides with the star. Broader streaks have a
  // travelling brightness pattern that remains legible at low frame rates.
  float cs=cos(wake),sn=sin(wake);
  vec2 advected=mat2(cs,sn,-sn,cs)*n.xz;
  vec3 p=vec3(advected.x,n.y,advected.y);
  vec4 a=noise3(p*vec3(1.32,14.,1.32),lod-2.);
  p.y+=.024*(a.z-.5)+.012*p.x*p.z;
  vec4 b=noise3(p*vec3(4.4,59.,4.4),lod-.9);
  vec4 c=noise3(p*vec3(11.,177.,11.)+b.zww*.27,lod);
  vec4 d=noise3(vec3(lon.x*2.1,n.y*33.,lon.y*2.1),lod-1.);
  float heat=.43*a.w+.27*b.w+.15*c.z+.15*d.z;
  float hot=bell(7.8*band)*(.55*front+.51*trail+.27*tail);
  float edge=bell((abs(band)-.132)*29.)*(front+.54*trail);
  vec3 colour=mix(vec3(.012,.063,.305),vec3(.35,1.08,2.04),smoothstep(.32,.74,heat));
  colour+=vec3(.68,.78,.96)*smoothstep(.54,.84,heat);
  return colour+vec3(1.33,1.81,2.15)*(hot+.24*edge)*(.63+.69*b.w);
}
vec3 thermalMap(vec3 n,float lod,bool averaged){
  // Co-rotating longitudes, with a polar temperature excess. Emphasise
  // magnetic meridians in the colour map. No resolved map is available.
  vec3 local=averaged?n:n*magnetic;
  vec3 p=normalize(local+vec3(.0001));
  vec3 along=normalize(vec3(-p.y*p.x,1.-p.y*p.y,-p.y*p.z)+vec3(.00001));
  vec3 across=normalize(vec3(p.z,0.,-p.x)+vec3(.00001));
  vec4 a=noise3(4.2*p+.021*age*along,lod-4.);
  vec3 drift=(a.zww-.5)*.12+along*.052*sin(7.*p.y+.13*age);
  vec4 b=noise3((p+drift)*18.+age*.051*along,lod-2.);
  vec3 warped=p+drift*.45+.029*(b.zww-.5);
  vec4 c=noise3(warped*61.+b.wzz*1.73+.11*age*along,lod-.49);
  vec4 e=noise3(warped*195.+c.wzz*2.87+.24*age*along,lod+1.18);
  vec4 f=noise3(p*534.+e.zww*3.1+.3*age*along,lod+2.34);
  float braid=19.*dot(warped,across)+3.1*c.w;
  float lace=.62*bell(c.x*6.)+.5*bell(e.x*5.)+.29*bell(f.x*5.);
  float rough=.47*a.w+.31*b.z+.26*c.w+.13*e.z+.07*f.w;
  float curl=sin(51.*p.y+braid+2.46*b.z+.36*age)*sin(26.*p.z+1.26*c.z+.27*age);
  float fine=1.-smoothstep(-.3,2.7,lod);
  float heat=clamp(1.41*rough-.43+.19*lace*fine+curl*.056,0.,1.);
  float colat=length(local.xz);
  float oval=.151+.013*sin(14.*p.z+age*.78)+.024*(b.z-.5);
  float cap=bell(colat/.122)+.29*bell(colat/.293)+.29*bell((colat-oval)/.019);
  cap*=.79+.35*c.z+.23*(e.w-.5);
  float pole=averaged?.39*bell((abs(n.y)-.48)/.19):cap;
  vec3 c0=mix(vec3(.019,.036,.181),vec3(.116,.464,1.33),smoothstep(.069,.63,heat));
  vec3 c1=mix(c0,vec3(1.18,1.92,2.53),smoothstep(.47,.94,heat));
  c1+=vec3(.134,.475,.91)*fine*lace*heat;
  c1+=vec3(1.97,1.69,1.82)*pole*(.76+.93*rough);
  // At the grazing pass even a single polar cap can fill the lens.
  // Retain the temperature variations in its hot central region.
  float closeUp=1.-smoothstep(2.31,4.56,r);
  return c1*mix(1.,.68/(1.+.34*pole),closeUp);
}
vec3 photosphere(vec3 n,float mu,float footprint){
  // Blend radiance, never normals from opposing longitudes. The weights
  // sum to one, with a little sharp co-rotating detail even at full speed.
  float lod=log2(max(.0001,86.*footprint));
  float swept=.93*spinBlur;
  vec3 colour=vec3(0.);
  if(fullTurn>0.)colour+=thermalMap(n,lod,true)*fullTurn;
  if(fullTurn<1.)colour+=thermalMap(n,lod,false)*(1.-fullTurn-swept);
  if(swept>0.)colour+=sweptSurface(n,lod)*swept;
  float redshift=pow(lapse*inversesqrt(1.-compactness/r),4.);
  colour*=(.091+.909*pow(mu,.55))*2.77*redshift;
  return colour+vec3(.16,.55,1.43)*bell(23.*mu);
}

// Project the line integral of an expanding, hollow emission funnel.
// The transverse coordinate is the signed closest approach of each ray
// to the tilted magnetic axis. Endpoints in front of and behind the star
// have different visibility. Restrict flares to the local ray bundle.
vec3 beam(vec3 dir,float mu,float cover,float footprint){
  vec3 m=magnetic[1];
  float b=dot(dir,m);
  float a=dot(eye,m);
  float det=max(.00001,1.-b*b);
  float side=sqrt(det);
  float z=r*(a-b*dot(eye,dir))/det;
  float signZ=sign(z);
  float h=abs(z),s=dot(dir,m*z-eye*r);
  float q=dot(eye,cross(dir,m))*r/side;
  float dist=max(0.,h-1.);
  // A line of sight inside the cone passes close to the magnetic axis
  // at the camera itself. Only the part of the column beyond that
  // foreground contributes a resolved beam. Keep its angular width
  // bounded as the observer crosses the illuminated volume.
  float aperture=smoothstep(.24,.89,s/r);
  float w=.104+.081*dist+.023*sqrt(dist);
  float cone=min(w,.066*max(s,0.)+.014);
  // Project the angular velocity onto the local normal of the beam.
  // Broaden the trailing side and conserve flux as the footprint grows.
  float speed=z*dot(cross(vec3(0.,1.,0.),m),cross(dir,m))/side;
  float past=.5-.5*clamp(q*speed/max(.001,cone*cone),-1.,1.);
  float smear=spinBlur*abs(speed)*(.031+.126*past);
  float width=sqrt(cone*cone+footprint*footprint+smear*smear);
  float u=q/width;
  float t=age*1.7;
  float outward=log(1.+dist);
  float az=dot(magnetic[0],dir)*4.2;
  vec3 pos=vec3(u*1.9,outward*5.7-t,signZ*9.3+az);
  vec4 fluff=noise3(pos,.0);
  vec4 fibre=noise3(pos*vec3(7.,2.6,2.4)+fluff.wzz*.68,0.);
  float v=u+.127*(fluff.z-.5)+.058*sin(outward*4.-age*2.+az);
  float peak=bell(v*2.9)+.44*bell((abs(v)-.73)*6.9)+.296*bell(v*1.09);
  float thread=.83+.4*(fluff.z-.5)+.36*fibre.w+.21*bell(fibre.x*6.);
  float window=smoothstep(.71,1.23,h)*smoothstep(0.,.59,s);
  window*=(1.-smoothstep(64.,174.,h))*mix(1.,smoothstep(-.02,.19,signZ*a-.72*mu),cover);
  float view=smoothstep(.018,.21,side)*aperture;
  float power=cone/width*(1.19+.56*bell(outward-1.9))/(1.+.06*h);
  power*=window*view*(1.+.31*sin(t*2.-outward*6.+az)*smoothstep(.0,1.,outward));
  vec3 tint=mix(vec3(.114,.272,1.01),vec3(.63,1.58,2.29),bell(v*.98));
  vec3 jet=tint*power*thread*peak;
  jet+=power*vec3(.142,.153,.51)*bell(v*.71)*(.6+.34*fluff.z);
  jet+=power*vec3(.648,.781,.921)*bell(v*8.5)*thread;
  // Lose the glare early in a speed ramp, before it can jump between
  // widely separated positions. Keep the narrow luminous spine.
  float resolved=max(0.,1.-spinBlur-fullTurn);
  return jet*mix(.019+.049*bell(v*6.5),1.,pow(resolved,6.));
}
void main(){
  vec3 dir=normalize(sensor*optic);
  float c=-dot(dir,eye);
  vec3 side=dir+eye*c;
  float s=length(side);
  vec3 tanV=side/max(s,1.e-9);
  float size=clamp(s/limb,0.,1.);
  float mu=sqrt(max(0.,(1.-size)*(1.+size)));
  float cut=correction(s*inversesqrt(1.-compactness/r),compactness/r);
  float angle=flight(mu).x-cut;
  float reverse=flight(limb/max(s,1.e-8)).y;
  float escape=c>0.?pi+reverse-cut:cut;
  vec3 outgoing=normalize(eye*cos(escape)+tanV*sin(escape));
  vec3 n=normalize(eye*cos(angle)+tanV*sin(angle));
  float slope=max(1.e-8,fwidth(s));
  float width=clamp(.57*length(fwidth(outgoing)),pixel*.56,.24);
  float footprint=min(.57,.59*length(fwidth(n))+.19*pixel/limb);
  float disk=c>0.?1.-smoothstep(limb-.61*slope,limb+.61*slope,s):0.;
  float distance=max(0.,(s-limb)/max(limb,pixel));
  vec3 gas=vec3(0.),star=vec3(0.);
  if(disk<1.)gas=space(outgoing,width);
  if(disk>0.)star=photosphere(n,mu,footprint);
  vec3 light=mix(gas,star,disk*discPower);
  light+=vec3(.146,.66,1.55)*(.34*exp(-distance*20.)+.036*exp(-distance*2.33))*(1.-disk)*discPower;
  if(beamPower>.0001&&fullTurn<1.)light+=beam(dir,mu,disk,r*pixel*.61)*beamPower*(1.-fullTurn);
  // A faint persistent halo sits under the moving beam. Only the distant
  // approach uses the full time-averaged cone.
  float ambient=fullTurn+.093*spinBlur;
  if(ambient>.0001){
    float edge=abs(dot(tanV,vec3(0.,1.,0.)));
    float tilt=abs(eye.y);
    float cone=bell((edge-.48)/.173)+.23*bell((edge-.48)/.42);
    float broad=mix(cone,.54,tilt);
    float gain=beamPower*ambient*(1.-disk)*broad*exp(-distance*.32);
    light+=gain*vec3(.161,.472,1.13);
  }
  // Seen along the magnetic axis the two apparent edges of the cone
  // close around the hot cap. Keep the peak local to the stellar limb.
  float pulse=crossing*(.66+1.42*crossing*crossing)*smoothstep(2.7,6.1,r);
  float corona=.69*bell(distance*2.48)+.21*exp(-distance*1.46);
  light+=vec3(.36,.73,1.24)*pulse*corona*(1.-disk*.87);
  gl_FragColor=vec4(light*lensPower,lensPower);
}
