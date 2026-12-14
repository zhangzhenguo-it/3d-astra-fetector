// The hot back wall, intervening dust and the inner clearing have
// independent curvature and depth. Integrate each narrow front at its
// actual crossing, retaining strands narrower than the long gas step.
varying vec2 q;
uniform sampler2D light;
uniform vec3 diskEye;
uniform mat3 disk;
uniform float reservoir,factory;
vec3 wall(vec3 ro,vec3 rd,vec3 axis){
  vec3 p=ro/axis,d=rd/axis;
  float k=dot(d,d);
  float foot=-dot(p,d)/k;
  vec3 n=p+foot*d;
  float h=1.-dot(n,n);
  float w=sqrt(max(0.,h)/k);
  return vec3(foot-w,foot+w,smoothstep(0.,.22,h));
}
vec4 wideField(vec3 eyeLY,vec3 ray,float nearView){
  // The far side of the broken shell carries the emissivity recovered
  // from WFI. Sampling in *physical* coordinates keeps the folds fixed
  // during the approach and produces foreshortening on the way out.
  vec3 path=wall(eyeLY-vec3(-2.65,7.,9.7),ray,vec3(38.5,35.8,15.3));
  if(path.z<=0.||path.y<=0.)return vec4(0.);
  vec3 p=eyeLY+ray*path.y;
  vec4 spin0=eddy(tumble*p*.034+vec3(.12,.31,.17));
  vec3 b=p+ray*((spin0.r-.5)*1.64);
  vec3 u=b+vec3(.71,1.16,.92)*(spin0.gba-.5);
  vec4 a=texture(stir,tumble*(u*.079));
  vec4 k=texture(stir,u*.273+.34*a.bar);
  vec3 v=u+.32*(a.xyz-.5)+.113*(k.xyz-.5);
  vec4 f=texture(stir,tumble*v*1.19+.27*k.xyz);
  vec4 silk=texture(stir,tumble*(v*3.74+.27*f.yxz));
  vec2 uv=fieldUV(b.xy+.21*(a.xy-.5)+.094*(k.xy-.5));
  vec4 gas=texture(medium,uv);
  float density=.5*a.r+.33*k.r+.17*f.b;
  float threads=(.51*f.w+.49*silk.a-.5)+.73*(k.g-.5);
  float vein=gauss((f.g+.34*silk.b-.72)*14.);
  float edges=gas.a-.5;
  float bright=exp2(1.68*edges+1.13*threads+1.72*(density-.5));
  float knots=vein*sat(.33+threads+.91*edges);
  float red=sq(gas.r),hot=sq(gas.g);
  float warmth=smoothstep(.02,.36,gas.r-gas.g);
  float front=sat(3.4*gas.b+.79*vein+.37*threads);
  vec3 oxygen=mix(vec3(.112,.328,.738),vec3(.177,.689,.81),sat(.43+.41*k.y+edges));
  vec3 hydrogen=mix(vec3(.77,.074,.097),vec3(1.03,.173,.038),.28+.66*warmth);
  vec3 ions=hydrogen*max(0.,red-.99*hot)+oxygen*hot;
  ions+=vec3(.857,.481,.117)*(front*.13+.59*knots)*red*(.15+.85*warmth);
  ions+=vec3(.028,.218,.337)*hot*knots;
  float weight=path.z*smoothstep(.05,5.,path.y);
  // Foreground dust has a shorter sightline to the observer. A second
  // sample of the absorption field moves across the emitting cavity.
  vec3 veil=wall(eyeLY-vec3(-2.,6.,-8.9),ray,vec3(38.,35.,13.35));
  vec3 m=eyeLY+ray*veil.y;
  vec4 d=texture(stir,tumble*m*.072+.091);
  vec4 veilData=texture(medium,fieldUV(m.xy+vec2(-.56,.86)+.77*(d.xy-.5)));
  float crossing=veil.z*smoothstep(2.,10.,veil.y);
  float cold=veilData.b*crossing*(.34+1.14*d.r);
  float extinct=exp(-4.1*gas.b-2.87*cold);
  vec3 emission=ions*mix(.69,.43,nearView)*bright;
  vec3 color=emission*extinct+vec3(.011,.007,.018)*red*(1.-extinct);
  float alpha=1.-extinct*exp(-red*1.82);
  return vec4(color,alpha)*weight;
}
vec4 innerWall(vec3 ro,vec3 ray){
  // Inside M16 even a sideways view sees the blue ionisation cavity.
  // Detail is evaluated on the inner surface, never in screen space.
  vec3 reach=wall(ro-vec3(.24,2.12,.68),ray,vec3(15.,18.,15.7));
  vec3 p=ro+ray*reach.y;
  vec4 a=texture(stir,tumble*p*.063+vec3(.51,.0,.22));
  p+=ray*(a.y-.5)*1.57;
  vec3 lifted=p+1.18*(a.bra-.5);
  vec4 b=texture(stir,.214*tumble*lifted);
  vec3 r=lifted+.39*(b.rbg-.5);
  vec4 c=texture(stir,tumble*(r*.83));
  vec4 e=texture(stir,r*3.43+.42*c.zxy);
  vec4 f=texture(stir,tumble*(r*12.16+.31*e.yxw));
  float scale=.56*a.x+.44*b.w;
  float strata=.46*b.g+.27*c.b+.17*e.x+.10*f.y;
  float thread=gauss(12.*(.52*c.y+.35*e.r+.13*f.g-.53));
  // The OB association illuminates a pocket just behind the summits.
  // The darker lower bank receives scattered red light instead.
  vec3 offset=ro-vec3(.12,1.13,-.37);
  vec3 delta=offset+ray*max(0.,-dot(offset,ray));
  vec3 lane=delta+.56*(b.rga-.5)+.19*(c.gbr-.5);
  float aperture=exp(-dot(lane*vec3(.41,.63,.55),lane*vec3(.41,.63,.55)));
  float local=1.-smoothstep(1.65,6.,length(ro));
  aperture*=1.-local*(.49+.21*ray.z);
  float h=lane.y+.34*ray.y+.58+local*(1.82*ray.y+.47*ray.z+.82*(b.r-.5));
  float warm=1.-smoothstep(-3.1,-.36,h+.84*(a.y-.5));
  float field=smoothstep(.24,.82,scale*.37+strata*.63);
  float filaments=.28+1.12*field+.58*thread*(c.w+.51*f.a-.54);
  vec3 cold=mix(vec3(.023,.037,.081),vec3(.047,.116,.201),field);
  cold=mix(cold,vec3(.046,.197,.281),aperture*(.47+.44*b.g));
  vec3 umber=mix(vec3(.046,.021,.029),vec3(.18,.084,.046),field);
  vec3 sky=mix(cold,umber,warm);
  float flame=sat(.36*aperture+.52*field)*gauss((h+1.2)*1.21);
  sky+=vec3(.143,.081,.018)*flame;
  vec3 ir=mix(vec3(.015,.013,.039),vec3(.052,.118,.331),field);
  ir+=vec3(.213,.052,.013)*warm*flame;
  sky=mix(sky,ir,infrared);
  float rift=smoothstep(.37,.81,.47*a.b+.29*b.x+.14*c.x+.1*e.g);
  float strength=(.46+.57*aperture+.29*field)*(.33+.76*filaments)*(.63+.69*rift);
  strength*=mix(1.57,1.,infrared)*(1.-.27*local*(1.-infrared));
  return vec4(sky*strength,.18+.33*field)*reach.z*smoothstep(.2,5.,reach.y);
}
// Trace two distinct dusty fronts at their real projected depths.
// The near and far roots meet smoothly when seen edge on. Only the
// receding side remains in the field of view after entering a shell.
vec3 dustFront(vec3 eyeLocal,vec3 rd,float radius,float seed){
  vec3 ro=eyeLocal/radius;
  vec3 path=wall(ro,rd,vec3(1.,1.27,.92));
  if(path.z<=0.||path.y<=0.)return vec3(0.);
  vec3 light=vec3(0.);
  for(int i=0;i<2;i++){
    float t=i==0?path.y:path.x;
    if(t<=0.)break;
    vec3 p=ro+rd*t;
    float angle=abs(normalize(p).y);
    p.xz=turn((age-272.)*.009+seed)*p.xz;
    vec4 u=texture(stir,p*.67+seed);
    vec4 v=texture(stir,tumble*(p*2.33+.42*(u.xyz-.5)));
    vec4 w=texture(stir,p*8.46+.35*v.xyz);
    vec4 f=texture(stir,tumble*(p*31.29+.32*w.yxz));
    float opening=angle+.35*(u.g-.5)+.17*(v.g-.5)+.071*(w.r-.5);
    float ring=gauss(12.*(opening-.623));
    float ridge=sq(sat(.74*u.w+.66*v.w+.38*w.w+.22*f.w-.57));
    float thread=gauss((.41*u.x+.31*v.x+.21*w.b+.07*f.a-.49)*24.);
    vec3 fire=mix(vec3(.137,.034,.009),vec3(.031,.094,.214),smoothstep(.57,.81,opening));
    light+=fire*ridge*(.24+ring)*(.68+.78*thread)*smoothstep(.04,.64,t)*(i==0?1.:.67);
  }
  return light*path.z;
}
vec3 infallingDust(vec3 dir){
  vec3 ro=diskEye*disk,rd=dir*disk;
  vec3 near=dustFront(ro,rd,2010.,.23);
  vec3 far=dustFront(ro,rd,8970.,3.17);
  return (near+far*.64)*(.18+.82*reservoir);
}
void main(){
  vec4 base=texture2D(light,q);
  vec3 ray=toRay(q);
  if(inside<1.){
    vec3 ro=(eye-pivot)*modelLY;
    float close=innerView();
    vec4 lines=vec4(0.);
    if(close<1.)lines+=wideField(ro,ray,close)*(1.-close);
    if(close>0.)lines+=innerWall(ro,ray)*close;
    // Foreground absorption fades with its emitting layer, including
    // the last frame on either side of the fully enclosed view.
    lines*=exposureM16*(1.-inside);
    base.rgb=base.rgb*(1.-.81*lines.a)+lines.rgb;
    base.a+=(1.-base.a)*lines.a;
  }
  if(inside>0.){
    if(factory>0.&&inside==1.){
      // Resolve the finer folds at the actual scattering distance.
      vec3 offset=eye-proto;
      float along=4.*(base.a-.5)-dot(offset,ray);
      vec3 p=offset+ray*max(.04,along);
      vec4 a=texture(stir,tumble*p*1.14);
      vec3 u=p+.087*(a.zxy-.5);
      vec4 b=texture(stir,tumble*u*3.57);
      vec4 c=texture(stir,u*12.2+.39*b.yzx);
      vec4 d=texture(stir,tumble*(u*35.4+.59*c.zxy));
      float ridge=gauss(15.*(.48*a.g+.31*b.r+.21*c.b-.56));
      float variation=1.51*(a.w-.5)+1.26*(b.g-.5)+.83*(c.w-.5)+.79*(d.r-.5);
      vec3 tint=vec3(.071,.181,.356)*ridge*(.34+.77*d.a);
      float relief=factory*(1.-smoothstep(349.,352.,age));
      base.rgb*=mix(vec3(1.),exp2(variation)*(.85+tint),relief);
      base.a=1.;
    }
    base.rgb+=inside*(1.-.71*factory)*infallingDust(ray);
  }
  gl_FragColor=base;
}
