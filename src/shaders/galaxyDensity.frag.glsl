varying vec2 q;
void main(){
  vec2 p=rotate2(barAngle)*((q-.5)*diameter);
  float r=length(p);
  if(r>1.23){
    gl_FragColor=vec4(0.);
    return;
  }
  // Unwind the material along the two arms. In this frame x measures
  // progress down an arm and y runs across its leading dust front.
  float turn=winding(r);
  vec2 flow=rotate2(.41*turn)*p;
  vec4 a=cloud(vec3(4.18*p,12.73));
  vec4 b=cloud(vec3(9.91*p,24.9)+a.yzx*1.32);
  vec4 c=cloud(vec3(flow*vec2(14.7,10.3),3.72)+1.27*b.yzw);
  vec4 d=cloud(vec3(flow*vec2(26.1,22.3),50.13)+1.67*c.zxy);
  vec4 e=cloud(vec3(flow*vec2(61.3,58.7),23.6)+1.78*d.ywx);
  vec4 f=cloud(vec3(p*167.43,35.7)+2.67*e.wyx);
  vec4 g=cloud(vec3(flow*216.,22.3)+2.15*f.yzx);
  vec4 h=cloud(vec3(p*552.,11.4)+2.39*g.xwz);
  vec4 k=cloud(vec3(p*1173.,31.9)+2.34*h.zwy);
  vec4 m=cloud(vec3(p*2371.,44.5));
  float fold=.39*a.x+.297*b.y+.182*c.w+.103*d.y+.058*e.x+.028*f.z;
  float angle=atan(p.y,p.x);
  float phase=angle+turn;
  float swing=smoothstep(.242,.68,r)*(.234*sin(7.2*r+2.1*p.x)+.185*sin(6.3*p.y-1.7*p.x));
  float arc=phase+swing+fold;
  float edge=1.-smoothstep(.833,1.112,r+.127*a.y+.078*b.z+.036*c.y-.026*e.w);
  float start=smoothstep(.226,.306,r+.037*a.w+.021*b.y);
  float young=smoothstep(.248,.352,r+.043*b.w+.032*c.z);
  // Two continuous, unequal stellar arms. Younger stars form in a
  // narrower ridge, displaced from the older stars by the passing wave.
  float arm=sin(arc);
  float major=bell(arm*3.12);
  float crest=bell(7.2*sin(arc-.046+.095*c.z+.056*d.y));
  float split=sin(phase+swing*.77+.66*fold-.28+.23*sin(9.3*r+2.2*p.y));
  float braid=bell(7.9*split)*smoothstep(-.38,.33,a.w+.76*b.z+.32*c.y);
  // Gas-rich minor arms have different pitch and break up into spurs.
  float second=phase+1.52+.73*log(max(.26,r)/.59)+.26*sin(7.17*p.y-1.1*p.x)+fold*1.28;
  float off=.23+.77*smoothstep(-.27,.28,a.z+.77*b.w+.41*c.x);
  float minor=bell(sin(second)*5.74)*smoothstep(.31,.49,r)*off;
  float spur=sin(angle+1.79*log(max(.2,r)/.56)+.44*sin(6.3*p.x)+fold);
  float branch=bell(7.3*spur)*smoothstep(.41,.52,r)*(1.-smoothstep(.64,.79,r));
  float feather=sin(phase-.63+2.12*(r-.55)+1.7*fold+.26*sin(9.1*p.y));
  float wisps=bell(9.7*feather)*smoothstep(.36,.69,r)*smoothstep(-.12,.31,b.x+.48*c.y);
  float small=.78*minor+.44*branch+.35*wisps;
  float cloudMass=.32*a.z+.41*b.w+.49*c.y+.51*d.x+.47*e.w+.39*f.z+.32*g.w+.26*h.x+.21*k.w;
  float seam=.53*b.x+.48*c.w+.43*d.z+.42*e.x+.39*f.y+.37*g.z+.34*h.w+.253*k.x+.19*m.z;
  float froth=.35*c.x+.4*d.w+.49*e.y+.56*f.x+.57*g.w+.57*h.y+.53*k.z+.42*m.x;
  float rough=.71*b.y+.61*c.x+.56*d.y+.61*e.z+.5*f.w+.55*g.y+.49*h.w;
  float lace=bell(7.2*(rough+.46*seam))+.51*bell(11.*(froth+.59*cloudMass));
  float back=bell(1.77*sin(arc-.097))*.41;
  float old=start*(back+.73*major+.38*braid+.081)+.53*small;
  float aging=edge*old*exp2(1.74*cloudMass+1.44*seam+1.55*froth);

  // A coherent leading edge, with gaps and small, frayed side lanes.
  // The pair of nearly straight ridges cross opposite sides of the bar.
  float ripples=.073*seam+.077*e.z+.064*f.y+.043*g.y+.024*h.z+.014*k.x;
  float ridge=sin(arc+.242+.067*rough)+ripples;
  float flank=sin(arc+.369+.129*c.z)+.86*ripples;
  float groove=sin(second+.176)+ripples;
  float dust=start*(1.44*bell(9.4*ridge)+1.12*bell(23.*flank)+.36*bell(17.*split));
  dust+=.92*bell(10.1*groove)*smoothstep(.26,.43,r)*off;
  float side=p.y*sign(p.x)+.032+.069*smoothstep(.171,.31,abs(p.x))
    +.017*seam+.011*cloudMass+.013*rough+.029*b.w;
  float inner=1.-smoothstep(.202,.306,abs(p.x));
  dust+=inner*(1.21*bell(102.*side)+.47*bell(43.*(side-.021)));
  dust+=.43*old+.52*small+.128+.157*lace;
  float streaks=.63*bell(8.*seam)+.69*bell(12.*(cloudMass+.31*froth));
  float column=edge*smoothstep(.013,.143,r)*dust*exp2(3.71*cloudMass+1.96*seam+1.32*rough)*(.46+1.24*streaks);

  // Bright OB associations trace a fragmented spine. Only a fraction of
  // their high-density knots still have ionized hydrogen around them.
  float clumps=smoothstep(-.22,.57,.48*a.w+.79*b.w+1.43*c.x+.81*d.y+.87*e.w+.65*f.w+.47*g.x);
  float arms=young*(.42*major+.48*crest+.41*braid+.032)+small;
  float regions=edge*arms*(.204+1.79*clumps+.46*lace);
  float shells=.67*bell(9.*(seam-.11))+.64*bell(13.*(froth+.1*cloudMass));
  float blues=regions*exp2(1.91*seam+3.51*froth+1.17*cloudMass)*(.59+.86*shells);
  // Recombination shells expand across the stream. Shape them in local
  // space to avoid stretching the knots into uniform, concentric dashes.
  vec4 seed=cloud(vec3(p*25.7,11.41)+.83*b.zxy);
  vec4 cloudlet=cloud(vec3(p*72.1,41.27)+1.08*seed.yzx+.82*d.zxy);
  vec4 shock=cloud(vec3(p*188.7,39.2)+1.13*cloudlet.yzw+1.72*f.yzw);
  float group=1.06*seed.x+.57*cloudlet.y+.42*shock.w+.32*d.y+.19*g.x;
  float knots=smoothstep(.217,.638,group);
  float filament=bell((.73*shock.y+.45*m.x+.63*g.z+.74*cloudlet.y)*9.1);
  float red=regions*knots*exp2(2.27*seam+2.52*froth)*(.36+2.36*filament);
  float sparks=smoothstep(.024,.539,seed.w+.72*cloudlet.x+.59*shock.x+.32*e.y);
  blues*=.51+2.57*sparks;
  gl_FragColor=sqrt(max(vec4(0.),vec4(aging,blues,column,red)/vec4(4.,16.,12.,9.)));
}
