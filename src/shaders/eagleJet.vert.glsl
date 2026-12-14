attribute vec4 path,line;
uniform float knot,outflow;
varying vec3 energy,world,fluid;
varying vec4 thread;
const vec3 shockRed=vec3(1.65,.14,.042);
const vec3 oxygen=vec3(.156,.63,1.31);

// The forward shell and the sheared streamers behind it share this
// contact surface. The wave travels over the nose and down the flanks.
float impact(float u,float pole){
  return max(.0,pole)*gauss((age-422.-u*(2.7+1.7*u))*.98);
}
vec3 front(float pole,vec3 radial,float u,float end,float radius,float seed,out vec3 material){
  vec3 forward=pole*axis;
  material=radial*u*1.19+forward*(u*u*.87-age*.026)+vec3(seed*13.);
  vec4 roll=eddy(material*.86);
  vec4 crease=eddy(material*3.17+.27*roll.zxy);
  float uneven=.24*(roll.r-.5)+.089*(crease.y-.5);
  float height=u*u*(1.34+.19*radial.y+.14*radial.z)+uneven*u;
  float pressure=impact(u,pole)*step(.995,end);
  float s=end*bowRange-radius*height+.047*pressure;
  float radiusAt=radius*u*(.84+.23*(roll.z-.5)+.098*(crease.g-.5)+.092*radial.y);
  return jetPoint(s*pole)+radial*radiusAt;
}
void main(){
  float u=position.y*.5+.5;
  float pole=path.x,seed=path.w;
  vec3 forward=pole*axis;
  vec3 right=normalize(cross(forward,vec3(0.,0.,1.)));
  vec3 up=cross(forward,right);
  #if defined(SHOCK)
    float a=position.x*pi;
    vec3 radial=cos(a)*right+sin(a)*up;
    world=front(pole,radial,u,path.y,path.z,seed,fluid);
    float pulse=impact(u,pole)*step(.995,path.y);
    float cooled=smoothstep(.08,.76,u);
    vec3 hot=mix(vec3(.58,.876,1.61),shockRed,cooled);
    vec3 red=mix(vec3(1.,.36,.13),vec3(1.25,.054,.027),u);
    energy=mix(hot,red,seed*.49)*line.x;
    energy*=1.-smoothstep(.58,1.,u);
    thread=vec4(u,sin(a),cos(a),pulse);
  #elif defined(WAKE)
    float a=path.y;
    float tip=path.z;
    vec3 radial=cos(a)*right+sin(a)*up;
    vec3 pos=front(pole,radial,tip,1.,1.,pole>0.?.19:.63,fluid);
    float phase=2.*pi*line.w;
    vec3 side=cross(forward,radial);
    float twist=sin(phase+u*7.7-age*.61);
    float neck=.53/(1.+.53*tip);
    float dist=u*line.z;
    vec3 direction=radial*(neck+.146*twist)+side*(line.y+.073*sin(phase+age*.76));
    vec3 center=pos+dist*(direction/(1.+u)-forward);
    float px=length(center-eye)/focal;
    float width=path.w*(.38+1.75*u);
    float size=sqrt(sq(width)+sq(px));
    vec3 crossView=normalize(cross(direction-forward,eye-center)+vec3(1.e-7));
    world=center+crossView*size*position.x;
    float flash=impact(tip+u*.39,pole);
    energy=mix(vec3(.32,.68,1.11),shockRed,sat(.44+tip*.43+u*.57));
    energy*=width/size*line.x*(.56+1.7*flash)*smoothstep(.0,.086,u)*(1.-smoothstep(.14,1.,u));
    fluid+=vec3(1.71*line.w,dist*.71-.086*age,phase);
    thread=vec4(position.x,u,tip,flash);
  #else
    float d=u*bowRange;
    float width=.013+.0056*d;
    float a=path.y+u*line.z*18.3+.19*age;
    float wave=d*3.47-.972*age;
    float expansion=1.+.32*sin(wave+seed*1.4)+.19*sin(d*7.31-age*1.96);
    float knotLight=gauss((d-knot)/(.092+width*1.8));
    float spread=width*1.86*path.z*expansion*(1.+.31*knotLight);
    vec3 center=jetPoint(pole*d)+spread*(right*cos(a)+up*sin(a));
    vec3 view=normalize(eye-center);
    vec3 across=normalize(cross(forward,view)+vec3(1.e-7));
    float px=length(eye-center)/focal;
    float beam=width*line.x;
    float resolved=sqrt(sq(beam)+sq(px));
    world=center+across*resolved*position.x;
    float compression=1.16*gauss(3.74*sin(1.61*d-age*.452+sin(d)*.41))+
      .69*gauss(5.45*sin(3.14*d-age*.94));
    float sheath=sat(.09+1.04*path.z+.122*sin(d*1.83));
    vec3 col=mix(oxygen,shockRed,sheath);
    col=mix(col,vec3(1.19,.801,.54),.51*knotLight);
    energy=col*line.y*(.63+compression+2.88*knotLight)*beam/resolved;
    energy*=smoothstep(.0,.078,d)*(1.-smoothstep(.972,1.,u));
    fluid=vec3(seed*6.1,.32*d-.081*age,path.y);
    thread=vec4(position.x,d,path.z,knotLight);
  #endif
  energy*=outflow;
  gl_Position=projectEye(world);
}
