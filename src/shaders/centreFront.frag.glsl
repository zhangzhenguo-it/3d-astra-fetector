// Fine, obliquely cut interfaces at the full sensor pitch. Perturb
// 3D positions before sampling, so rims shear past each other in depth.
varying vec2 q;
vec4 surface(vec3 ray,vec4 plane){
  float d=dot(ray,plane.xyz);
  if(d>=-.13)return vec4(0.);
  float t=(plane.w-dot(eye,plane.xyz))/d;
  if(t<.34)return vec4(0.);
  vec3 p=eye+ray*t;
  float scale=t/focal;
  float visible=columnWeight(p,t)*smoothstep(.13,.62,-d);
  if(visible<.0001)return vec4(0.);
  vec4 a,b,c;
  vec3 v=curlAt(foldAt(p),a,b,c);
  vec4 f=eddy(v,4.*scale);
  vec3 loc=rotateField*v*2.09+1.26*f.yzw;
  vec4 g=eddy(loc,9.*scale);
  vec4 m=eddy(rotateField*loc*2.23+1.37*g.xyz,19.*scale);
  vec4 n=eddy(loc.yzx*4.62+2.1*m.yzw,48.*scale);
  vec4 o=eddy(rotateField*loc*10.51+m.wyx+1.85*n.yzx,119.*scale);
  float front=distanceToGas(p,a,b,c)+.641*f.w+.33*g.z+.162*m.w+.068*n.z+.038*o.x;
  float suture=.91*b.w+.73*c.w+.57*f.y+.33*g.x+.21*m.x+.122*n.y+.075*o.w;
  float crease=.66*c.z+.56*f.x+.34*g.y+.27*m.w+.143*n.z+.089*o.x;
  float dark=exp2(2.31*(a.w+b.x+.76*c.y+.57*f.y+.22*g.w));
  float skin=exp(-1.21*abs(front+.24));
  float lace=bell(13.*suture)+.74*bell(15.*crease)+.52*bell(17.*(suture+.174));
  float crown=bell(3.14*(front+.12));
  float cold=smoothstep(-.13,.74,front);
  float amount=visible*sat(.67*dark)*cold;
  vec3 light=incidence(p);
  float heat=light.x+.24*light.y+.27*light.z;
  vec3 edge=mix(vec3(.093,.112,.159),vec3(.94,.341,.098),sat(2.4*heat));
  float ion=exp2(2.14*(a.x+b.w+.69*c.x+.46*f.z+.28*g.w+.19*m.y));
  float loose=exp(-.47*abs(front+1.27));
  vec3 thin=(edge*heat+vec3(.079,.208,.53)*light.y)*(.28+.72*lace);
  vec3 col=(ion+.15)*thin*(.36*skin+.72*crown+.14*lace*loose);
  col*=sqrt(sat(dark*.73))*(1.-cold*.75);
  float strand=exp(-9.1*abs(crease+.34*suture))*loose;
  float cut=.79*smoothstep(-.08,.42,crease+.37*suture)*skin;
  float opacity=visible*sat(.68*amount+.48*cut+.21*strand);
  return vec4(visible*(col+vec3(.004,.008,.017)*strand)+opacity*vec3(.00083,.00067,.0013),opacity);
}
// Near cliffs cast sharp silhouettes on the luminous back wall. The
// spurs have different depths, shear rates and illumination directions.
vec4 cliff(vec3 ray,vec4 plane,vec4 profile,float arm){
  float slope=dot(plane.xyz,ray);
  if(slope>=-.19)return vec4(0.);
  float t=(plane.w-dot(eye,plane.xyz))/slope;
  if(t<=.21)return vec4(0.);
  vec3 p=eye+t*ray;
  float edge=smoothstep(.26,2.52,t)*smoothstep(.19,.6,-slope);
  float px=t/focal;
  vec3 n=rotateField*(p*vec3(1.,.694,1.)+age*vec3(.003,.0012,.0007)*arm);
  vec4 a=eddy(n*.46,px),b=eddy(rotateField*n*1.14+1.59*a.zwy,px*1.6);
  vec3 q0=n.zxy*2.21+2.6*a.ywx+1.61*b.yxz;
  vec4 c=eddy(q0,4.*px);
  vec4 d=eddy(rotateField*q0*2.16+1.74*c.xyz,9.*px);
  vec4 e=eddy(q0.yzx*4.41+1.1*d.wzy,21.*px);
  vec4 f=eddy(q0*9.7+1.8*e.wzy,49.*px);
  vec4 g=eddy(q0.zxy*21.3+1.4*f.yxz,109.*px);
  float y=arm*p.y;
  float x=p.x-profile.x+.231*y+.73*a.y+.4*b.z;
  float branch=bell(.69*x)+.42*bell(1.3*(x+2.56))+.28*bell(2.09*(x-2.18));
  float s=profile.y+profile.w*p.x+profile.z*branch-y+
    2.27*a.x+1.29*b.w+.68*c.y+.256*d.z+.14*e.x+.077*f.w+.038*g.z
    +.68*bell(4.57*(b.x+.4*c.z))*branch;
  float body=smoothstep(-.09,.25,s);
  float dust=.71*b.z+.63*c.w+.44*d.x+.37*e.y+.23*f.y+.122*g.y;
  float tangency=.77*c.y+.49*d.w+.38*e.z+.16*f.y+.081*g.x;
  float streak=bell(14.*tangency)+.67*bell(21.*(dust-.11));
  float thick=exp2(3.81*dust);
  float rim=exp(-5.63*abs(s+.049))+.36*exp(-1.44*abs(s+.12));
  float alpha=1.-exp(-(.28*rim+body*3.29+streak*.54*exp(-.91*abs(s)))*thick);
  vec3 fire=arm>0.?vec3(.273,.097,.026):vec3(.075,.123,.229);
  fire=mix(fire,vec3(.42,.146,.043),1.-smoothstep(41.,52.,plane.w));
  vec3 lit=fire*(rim*(.21+streak)+.113*streak*exp(-abs(s)))*(.62+.49*b.y+.59*d.x)*sqrt(thick);
  vec3 charcoal=vec3(.0023,.00173,.00297)*(.71+1.21*sat(dust))*(1.-.58*body);
  charcoal+=fire*.049*exp2(2.61*(a.z+b.y+.39*f.w))*exp(-.56*abs(s))*(.29+.71*streak);
  return edge*vec4(charcoal*alpha+lit*(1.-.78*body),alpha);
}
// Long twisting filaments at the near edge of the molecular ridge.
vec4 braids(vec3 ray,vec4 plane,float side){
  float slope=dot(ray,plane.xyz);
  if(slope>=-.19)return vec4(0.);
  float t=(plane.w-dot(eye,plane.xyz))/slope;
  if(t<.43)return vec4(0.);
  vec3 p=eye+t*ray;
  float width=t/focal;
  vec3 v=p*vec3(.69,.56,.83)+age*vec3(.0017,.0004,.0009);
  vec4 a=eddy(rotateField*v,width);
  vec4 b=eddy(rotateField*v.zxy*2.23+1.24*a.wyz,width*2.5);
  vec4 c=eddy(v*4.7+1.3*b.xyw,width*6.);
  vec4 d=eddy(v.yzx*13.3+1.38*c.zxy,width*17.);
  vec4 e=eddy(v*29.+1.27*d.yzw,width*39.);
  float x=p.x+.56*a.x;
  float y=p.y+side*(.74+.177*x+1.79*cos(.26*x+1.11))+.54*a.y+.28*b.w+.129*c.x+.054*d.y+.027*e.z;
  float fall=bell(x*.092)*smoothstep(.43,3.28,t)*smoothstep(.19,.63,-slope);
  float crest=.37*sin(x*1.18)+.27*b.z+.17*c.w;
  float bundle=bell(.84*y);
  vec4 delta=vec4(y)+vec4(crest,-.61*crest+.33,.116,.61*crest-.26);
  float strands=dot(exp(-abs(delta)*min(18.,.89/width)),vec4(.74,.31,.76,.49));
  float gas=exp2(2.83*(a.w+.72*b.y+.53*c.y+.32*d.w+.19*e.x));
  float fibers=bell(12.*(c.y+.56*d.x+.241*e.y));
  vec3 lit=side>0.?vec3(.185,.075,.041):vec3(.023,.109,.222);
  float wave=bell(.71*(y+.19))*(.46+fibers);
  float dense=exp(-3.1*abs(y-.13))*gas;
  float alpha=1.-exp(-.72*dense*wave);
  vec3 tint=lit*.24*gas*(.58+fibers)*(.35*wave+strands)*bundle;
  return fall*vec4(tint,alpha);
}
vec4 over(vec4 f,vec4 b){return f+(1.-f.a)*b;}
void main(){
  vec3 dir=sight(q);
  vec4 a=surface(dir,vec4(.092,-.273,1.,53.5));
  vec4 b=surface(dir,vec4(-.19,.18,1.,46.1));
  vec4 c=surface(dir,vec4(.167,.234,1.,39.3));
  vec4 d=surface(dir,vec4(-.137,-.22,1.,34.2));
  vec4 e=surface(dir,vec4(.241,-.074,1.,29.9));
  vec4 shelf=cliff(dir,vec4(.17,-.31,1.,58.7),vec4(-3.82,-3.46,4.43,-.097),1.);
  vec4 arch=cliff(dir,vec4(-.13,.26,1.,50.7),vec4(2.77,-4.32,4.1,.18),-1.);
  vec4 rift=cliff(dir,vec4(-.22,-.14,1.,43.6),vec4(-.37,-2.57,2.96,-.063),1.);
  vec4 wisp=braids(dir,vec4(.156,-.124,1.,47.8),-1.);
  vec4 dust=braids(dir,vec4(-.206,.15,1.,36.34),1.);
  vec4 veil=over(a,over(b,over(c,over(d,e))));
  gl_FragColor=over(shelf,over(arch,over(wisp,over(rift,over(dust,veil)))))*zone;
}
