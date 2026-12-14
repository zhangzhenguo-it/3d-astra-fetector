// Only the *diffuse* radiation goes through this long integration.
// The narrower fronts have their own intersections on the full sensor.
varying vec2 q;
uniform vec3 diskEye;
uniform mat3 disk;
uniform float reservoir;
vec3 coreLight(vec3 ray){
  // Surround the AU-scale disk with a bipolar clearing. Parameterise
  // each ray by angle from its closest point to the protostar. Equal
  // angle intervals gather equal shares of a softened inverse-square
  // radiation field and keep the sampling dense at the inner wall.
  vec3 ro=diskEye*disk/1560.,rd=ray*disk;
  float focus=-dot(ro,rd);
  vec3 center=ro+focus*rd;
  float b=dot(center,center);
  float chord=sqrt(max(0.,121.-b));
  float m=sqrt(.38+b);
  float start=atan(max(-chord,-focus)/m);
  float stepAngle=(atan(chord/m)-start)/16.;
  vec3 light=vec3(.0037,.0019,.0062);
  float through=1.;
  if(stepAngle<=0.)return light;
  for(int i=0;i<16;i++){
    float t=m*tan(start+(float(i)+.5)*stepAngle);
    vec3 p=center+rd*t;
    float r=sqrt(max(.00001,b+t*t));
    vec3 w=p/(.73+.26*r);
    vec4 a=textureLod(stir,tumble*w*.23+vec3(0.,age*.001,.37),.66);
    vec4 v=textureLod(stir,tumble*(w*.91+.4*a.yzx),1.15);
    float column=.61*a.g+.39*v.y;
    float opening=abs(p.y)/r+.39*(column-.5)+.036*log(r+.11);
    float ridge=gauss((opening-.64)*9.7);
    float pole=smoothstep(.51,.86,opening);
    float wall=(1.-smoothstep(6.4,11.,r))*smoothstep(.041,.34,r);
    float shape=(1.-.86*pole+.24*ridge)*(.15+sq(1.62*v.w))*(.29+1.67*a.r);
    float weight=wall*stepAngle/m;
    vec3 fire=mix(vec3(.141,.023,.006),vec3(.034,.093,.207),pole);
    vec3 dust=mix(vec3(.079,.017,.008),vec3(.019,.046,.137),pole);
    light+=through*weight*shape*(fire*(.084+1.08*ridge+.61*pole)+dust*(.13+.67*column));
    through*=exp(-weight*shape*(.18+1.67*gauss(opening*3.3)));
  }
  return light*(.24+.76*reservoir);
}
// At the widest view we see both near and far clusters through the same
// ribbons of dust. Accumulate a representative depth for the finer wisps.
vec4 nurseryCloud(vec3 ray){
  vec3 eyeLocal=eye-proto;
  float mid=-dot(eyeLocal,ray);
  vec3 closest=eyeLocal+mid*ray;
  float reach=sqrt(max(0.,4.-dot(closest,closest)));
  float lo=max(-mid,-reach);
  float ds=max(0.,reach-lo)/44.;
  float column=0.,along=0.,weight=0.;
  vec3 light=vec3(0.);
  if(ds>0.)for(int i=0;i<44;i++){
    float t=lo+(float(i)+.5)*ds;
    vec3 p=closest+t*ray;
    vec4 warp;
    vec4 w=strandAt(p,warp);
    if(w.r+w.g+w.b<.006)continue;
    vec4 curls=textureLod(stir,tumble*p*1.47+.34*warp.yzx,.93);
    float ridge=smoothstep(.17,.74,.68*warp.z+.32*curls.r);
    float tau=extinction(w,warp)*(.26+1.24*curls.g+.38*curls.w)*ds;
    float pass=exp(-column-.5*tau);
    float dust=w.r*(.48+.82*curls.w)*(.32+1.02*warp.g);
    vec3 blue=vec3(.062,.219,.58)*(.6+.81*curls.b);
    vec3 fire=vec3(.94,.26,.073)*(.56+.83*warp.g);
    vec3 reflection=mix(vec3(.106,.036,.037),blue*.61,ridge);
    vec3 color=dust*reflection*(1.-.87*w.a);
    color+=(fire*w.g*(.53+ridge)+blue*w.b)*(.38+1.13*curls.r);
    light+=pass*ds*color;
    float amount=pass*(tau+.81*ds*(w.g+w.b));
    weight+=amount;
    along+=amount*t;
    column+=tau;
  }
  vec3 backdrop=vec3(.012,.018,.051)*exp(-column);
  return vec4(light+backdrop,.5+.25*along/max(.00001,weight));
}
void main(){
  vec3 ray=toRay(q);
  vec3 ro=(eye-pivot)*modelLY-lobe;
  float b=dot(ro,ray);
  vec3 nearest=ro-ray*b;
  float square=1764.-dot(nearest,nearest);
  vec3 light=vec3(0.);
  float through=1.;
  if(square>0.&&inside<1.){
    float s=sqrt(square);
    float lo=max(0.,-b-s),hi=-b+s;
    float ds=max(0.,hi-lo)/26.;
    float depth=lo+ds*.5;
    float close=innerView();
    float footprint=clamp(log2(max(26.,length(ro)*35./focal)),4.7,9.);
    for(int i=0;i<26;i++){
      if(depth>=hi)break;
      vec3 p=ro+depth*ray;
      vec4 a=textureLod(stir,tumble*p*.022+vec3(.13,.00019*age,.67),.75);
      vec3 x=p+5.7*(a.gbr-.5);
      vec4 g=textureLod(stir,x*.051+(a.xyz-.5)*.41,1.34);
      vec3 w=x+1.92*(g.yzx-.5);
      float radius=length(w*vec3(.94,1.09,1.27));
      float skirt=1.-smoothstep(22.,36.,radius);
      vec2 field=textureLod(medium,fieldUV(w.xy+lobe.xy+vec2(.21,-.087)*w.z),footprint).rg;
      float billows=smoothstep(.16,.82,.52*a.r+.48*g.b);
      float mass=skirt*gauss((w.z+.39*w.x-.29*w.y+3.)*.094)*(.11+1.78*billows*billows);
      float hot=sq(field.g);
      float hydrogen=max(.0,sq(field.r)-1.13*hot);
      vec3 h=vec3(1.,.075,.052)*hydrogen;
      vec3 o=vec3(.092,.414,.881)*hot;
      float cavity=gauss((radius-13.)*.142)*(.21+.91*a.b)*(.12+1.34*billows);
      float cold=smoothstep(-12.,5.,p.y+5.2*(g.r-.5));
      vec3 dust=mix(vec3(.53,.172,.073),vec3(.073,.282,.53),cold);
      dust=mix(dust,vec3(.06,.125,.416),infrared*.84);
      vec3 emitted=(h+o)*mass*.018*(1.-.95*close)+dust*cavity*(.00048+.0047*close);
      float soot=smoothstep(.39,.81,.63*g.g+.37*a.a);
      float opacity=mass*(.46+soot*1.14)*(sq(field.r)+.58*hot)+cavity*close*.57;
      light+=ds*through*emitted;
      through*=exp(-.048*ds*opacity);
      depth+=ds;
    }
  }
  if(inside>0.){
    vec3 core=coreLight(ray);
    if(factory>0.){
      vec4 web=nurseryCloud(ray);
      core=mix(core,web.rgb+.29*core,factory);
      // A fully enclosed view is opaque. Its spare channel carries
      // scattering depth until the enclosing cloud starts to open.
      if(inside==1.){
        gl_FragColor=vec4(core,web.a);
        return;
      }
    }
    light=mix(light,core,inside);
    through*=1.-inside;
  }
  gl_FragColor=vec4(light,1.-through)*exposureM16;
}
