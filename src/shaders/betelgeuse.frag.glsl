varying vec3 local;
varying float relief;
vec4 drift(vec3 p){return texture(turbulence,p)-.5;}
void main(){
  vec3 n=normalize(local);
  vec3 v=normalize(eye-n*(1.+relief));
  float mu=clamp(dot(n,v),0.,1.);
  vec3 p=flowDomain(n);
  float t=age*.0017;
  vec2 cellsA=texture(cells,p*.316+vec3(.52,.126,t)).rg;
  vec2 cellsB=texture(cells,p.yzx*.954+vec3(.7,-t*1.6,.29)).rg;
  float large=centreOf(cellsA),small=centreOf(cellsB);
  // Outward flow creases over the convective crowns, then folds into
  // branching cool lanes. The fine coordinates follow the displaced gas.
  vec3 w=p+n*(.046*large+.067*relief-.24*t);
  vec4 rolls=drift(w*2.31+vec3(t,-t,t*2.1));
  vec3 q=w+.037*rolls.rgb;
  vec4 folds=drift(q.yzx*5.59+vec3(.3,-t*3.,t*3.9));
  vec3 a=q+folds.brg*.014;
  vec2 cellC=texture(cells,a*3.68-vec3(1.2,-.7,1.)*t*2.03).rg;
  vec4 grain=drift(a.zxy*17.36+vec3(2.1,-7.1,.42)*t);
  vec4 lace=drift((a+grain.rgb*.0043)*47.06-t*8.36);
  vec4 fine=drift(a.yzx*145.+t*15.);
  float fleck=fine.a;
  vec2 granules=texture(cells,(a+.0021*lace.bgr)*25.5+vec3(.47,t*7.9,.21)).rg;
  float sparks=drift(a.yzx*419.+vec3(15.6,-17.9,26.3)*t).a;
  float filigree=1.-smoothstep(.018,.176,abs(granules.x+.37*fine.r+.215*sparks));
  float wisps=drift(n*172.+p*36.+grain.rgb*.58+vec3(.5,1.1,-.78)*t*13.).a;
  float fineHeat=.117*(centreOf(granules)-.5)-.061*filigree+.154*sparks+.148*wisps;
  float threads=rolls.a*.29+folds.a*.32+grain.a*.25+lace.a*.194+fleck*.142;
  float down=1.-smoothstep(.01,.31,cellsA.x+.28*rolls.g+.26*folds.a+.069*grain.r);
  float crack=1.-smoothstep(.02,.193,cellsB.x+.254*rolls.a+.12*grain.g);
  float band=1.-smoothstep(.02,.22,abs(cellsB.x+.22*rolls.a+.126*grain.r-.244));
  float granule=centreOf(cellC);
  vec3 coord=n*(1.+relief);
  vec3 normalCell=normalize(cross(dFdx(coord),dFdy(coord)));
  float facing=clamp(dot(v,normalCell)-mu,-.42,.42);
  vec4 weather=drift(n*.234+vec3(.73,.48,-t*.46));
  float base=.401+.24*large+.212*small+1.44*relief+.218*(granule-.54);
  base+=.218*weather.r-.11*weather.g+(.048+.065*small)*weather.a;
  float heat=base+threads+fineHeat-.149*down-.118*crack+.064*band+.131*facing;
  float vent=exp(-dot(p.xy,p.xy)*8.5)*smoothstep(.55,.91,n.z);
  float crown=smoothstep(.28,.98,heat+.37*rolls.r+.24*folds.a);
  heat+=(.085+.16*crown)*event.y*vent-.155*event.z*smoothstep(.4,.99,n.z+.13*rolls.b);
  heat=mix(.637,heat,detail);
  // The cool giant is brightest in the infrared. Keep the deepest
  // lanes wine-red even when a few hot crowns reach the film shoulder.
  vec3 plasma=mix(vec3(.068,.0016,.0034),vec3(.718,.018,.007),smoothstep(.045,.532,heat));
  plasma=mix(plasma,vec3(2.43,.161,.022),smoothstep(.399,.829,heat));
  plasma=mix(plasma,vec3(4.52,.823,.146),smoothstep(.714,1.104,heat));
  plasma+=vec3(4.2,3.02,1.35)*smoothstep(.968,1.31,heat);
  vec3 limb=mix(vec3(.191,.067,.053),vec3(1.),pow(mu,.89));
  vec3 light=plasma*limb*(1.+pulse*.116);
  light+=vec3(.68,.052,.019)*exp(-mu*21.)*(.28+.67*crown)*detail;
  light+=event.y*vent*vec3(1.7,.317,.061)*(.16+.76*crown);
  // A bright front sweeps across the upwelling prior to separation.
  // Break it up along the crests so it never makes a circular flash.
  float shock=length(n.xy+.083*rolls.rg+.026*folds.xy)-(age-92.)*.021;
  float wake=exp(-96.*shock*shock)*vent*event.y;
  light+=vec3(3.42,1.39,.52)*wake*(.12+1.26*crown)*(.39+mu);
  gl_FragColor=vec4(light*resolved,1.);
}
