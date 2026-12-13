uniform mat3 axes;
// Height and normals belong to the rotating rock. The stellar lighting and
// the moving cloud shadows are evaluated in separate spaces.
uniform sampler2D heights;
uniform sampler2D grain;
uniform vec3 light;
uniform vec3 localLight;
uniform float gain;
uniform float clock;
uniform float cold;
uniform float detail;
varying vec2 tex;
varying vec3 eye;
varying vec3 q;
varying vec3 n;
float value(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 a=(i.xy+vec2(13.,107.)*i.z+f.xy+.5)/256.;
  return mix(texture2D(grain,a,-10.).r,texture2D(grain,a+vec2(13.,107.)/256.,-10.).r,f.z);
}
float stone(vec3 p){
  return value(p)*.52+value(2.07*p-41.1)*.27+value(p*4.23+12.4)*.139+value(p*8.5)*.071;
}
float weather(vec3 p,float t){
  float theta=.4*p.y+.32*sin(p.y*10.-.2*t)+.23*t;
  p.xz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xz;
  float warp=stone(p*4.+t*.21);
  float vapor=stone(p*10.+warp*2.64+t*.56);
  float cirrus=stone(p*37.2+warp*5.3+vapor*2.9-t*.26);
  return smoothstep(.487,.754,vapor*.45+cirrus*.39+.23*warp)*smoothstep(.26,.74,warp);
}
void main(){
  vec3 p=normalize(q),N=normalize(n),V=normalize(eye);
  float sun=dot(N,light);
  float mu=max(.0,dot(N,V));
  // Orthogonal tangent axes on the equirectangular sphere. Sample across
  // one filtered texel, retaining the small crater rims in grazing light.
  vec2 footprint=max(fwidth(tex)*.69,vec2(1./4096.,1./2048.));
  float h=texture2D(heights,tex,-.37).r;
  float east=texture2D(heights,tex+vec2(footprint.x,0.),-.37).r;
  float west=texture2D(heights,tex-vec2(footprint.x,0.),-.37).r;
  float south=texture2D(heights,tex-vec2(0.,footprint.y),-.37).r;
  float north=texture2D(heights,tex+vec2(0.,footprint.y),-.37).r;
  vec3 T=normalize(axes*vec3(p.z,0.,-p.x));
  vec3 B=normalize(cross(N,T));
  vec2 slope=vec2(east-west,north-south)/
    (footprint*vec2(12.566*max(.26,length(p.xz)),6.283));
  vec3 face=normalize(N-(slope.x*T+slope.y*B)*gain);
  float cliff=1.-clamp(dot(N,face),0.,1.);
  float occ=clamp(1.+(4.*h-west-north-south-east)*1.7,.42,1.);
  float rough=stone(p*46.+h*1.94);
  float dust=mix(.5,stone(p*363.+rough*3.),detail);
  float albedo=clamp(h*.78+rough*.29+(dust-.5)*.2,.04,1.);
  float terminator=smoothstep(-.052,.072,sun);
  float lightness=clamp(dot(face,light),.0,1.);
  float diffuse=lightness/(.39+.55*mu+.37*lightness);
  // Basalt and old impact breccia on d. On b a hypothetical fractured
  // ice cap meets darker terrain, with high, wind-sheared cloud bands.
  vec3 rock=mix(vec3(.107,.079,.075),vec3(.52,.343,.218),smoothstep(.26,.75,albedo));
  float seam=abs(fract(h*10.4+rough*.36)-.5);
  float vein=smoothstep(.4,.477,seam)*smoothstep(.38,.693,rough);
  rock=mix(rock,vec3(.58,.509,.417),smoothstep(.601,.88,albedo));
  rock*=.68+.56*dust+cliff*.38+vein*.18*detail;
  vec3 stellar=vec3(1.98,1.04,.668);
  vec3 reflected=vec3(.094,.116,.19);
  float cloudy=0.,shadow=1.,frost=0.;
  float grazing=pow(1.-mu,4.);
  if(cold>.5){
    float ice=.66*albedo+.52*abs(p.y)+.09*rough;
    frost=smoothstep(.468,.566,ice);
    vec3 obsidian=mix(vec3(.028,.057,.084),vec3(.184,.219,.226),smoothstep(.17,.54,albedo));
    vec3 cap=mix(vec3(.226,.417,.483),vec3(.849,.884,.944),smoothstep(.494,.716,ice));
    float channel=abs(h-.451+.026*rough);
    cap*=1.-.37*exp(-channel*216.)-.24*cliff+.23*(dust-.5);
    rock=mix(obsidian,cap,frost);
    stellar=vec3(1.92,1.09,.843);
    reflected=vec3(.036,.102,.184);
    float t=clock*.019;
    vec3 viewDir=V*axes;
    vec3 shift=.012*(viewDir-p*dot(viewDir,p))/max(.17,mu);
    cloudy=.904*weather(p+shift,t);
    vec3 toward=localLight-p*dot(localLight,p);
    shadow=1.-.66*weather(p+toward*.023/max(.21,sun),t);
  }
  vec3 lit=rock*stellar*diffuse*terminator*shadow*1.16;
  vec3 ambient=rock*reflected*(.31+.87*max(.0,sun)+.3*rough);
  vec3 col=(lit+ambient)*occ;
  if(cold>.5){
    float twilight=smoothstep(-.158,.257,sun);
    float spec=pow(max(.0,dot(face,normalize(light+V))),76.);
    col+=vec3(1.,.81,.62)*spec*frost*terminator*.433*shadow;
    vec3 clouds=vec3(.84,.864,1.007)*(vec3(.037,.076,.156)+
      vec3(1.49,.969,.731)*twilight*(.46+.5*sun));
    col=mix(col,clouds,cloudy);
    vec3 sky=mix(vec3(.11,.312,.711),vec3(1.367,.463,.182),smoothstep(.1,.74,sun));
    col+=sky*(grazing+.056)*(twilight+.099)*1.33;
    col+=vec3(.077,.177,.49)*exp(-4.2*mu)*(.61+.52*sun);
  }else{
    col+=vec3(.043,.034,.035)*grazing*(.31+terminator);
  }
  gl_FragColor=vec4(col,1.);
}
