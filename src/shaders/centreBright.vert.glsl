attribute vec3 origin;
attribute vec4 spectrum;
uniform vec3 inner;
uniform float timeLapse,lens;
varying vec2 delta;
varying vec3 energy;
varying float radius,spread,strength,wind;
void main(){
  bool tracking=spectrum.w<0.,companion=spectrum.w< -1.5;
  vec3 rel=tracking?origin-inner:origin-eye;
  float d=length(rel);
  float size=clamp(resolution.y/1040.,.61,2.33);
  float k=spectrum.x;
  float m=spectrum.y;
  float nearness=clamp(11./(.037+d),.019,13.);
  float power=m*nearness;
  float gain=localLight*level*smoothstep(.0001,.008,d)*(1.-.91*timeLapse);
  if(spectrum.w>=1.&&spectrum.w<3.){
    gain*=1.-smoothstep(.75,3.87,d);
  }
  bool association=spectrum.w>5.5;
  if(association){
    gain*=cluster*(1.-smoothstep(334.,388.,age));
    power=m*clamp(sqrt(73./(.1+d)),.4,2.3);
  }else if(spectrum.w>4.5){
    gain=level*smoothstep(362.,414.,age)*(1.-smoothstep(618.,658.,age));
    power=m*min(6.81,5.7/(.09+d));
  }else if(spectrum.w>2.5){
    gain*=smoothstep(89.,108.,age)*(1.-smoothstep(138.,158.,age));
    power=m*min(3.,11./(.57+d));
  }
  if(tracking){
    gain=timeLapse;
    power=(m+.29)*clamp(5160./(338.+d),.38,2.8);
    // Follow the fainter S301 only when within range. Its much smaller
    // orbit outruns the wider field near the end of the time-lapse.
    if(companion){
      power=(m+.058)*clamp(9380./(858.+d),.21,3.42);
      gain*=.97-.52*smoothstep(701.,727.,age);
    }else if(m<.2){
      power=m*min(51.,3270./(21.+d));
      gain*=.44+.56*smoothstep(779.,791.,age);
    }else if(m<1.){
      power*=1.52;
    }
  }
  bool member=spectrum.w==0.||association;
  vec3 extinction=vec3(1.);
  float crowded=age>1198.?smoothstep(.041,.63,length(eye)/focal)*smoothstep(78.,410.,length(eye)):0.;
  if(member&&cluster>0.){
    gain*=1.-crowded;
    float light=cluster*(1.-.75*smoothstep(212.,246.,age));
    if(!association){
      float bright=.021+1.82*m*m+.84*pow(spectrum.z,19.)*(.14+1.41*m);
      power=mix(power,bright*clamp(sqrt(98./(.34+d)),.52,3.8),light);
    }
    float tau=nuclearLane(rel/max(.001,d),d).x;
    extinction=mix(extinction,transmitted(tau),cluster);
  }
  if(member&&gain*power*extinction.r<.000025){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // The high-resolution stellar profiles are normalized separately
  // from the faint unresolved light at the centre.
  strength=smoothstep(.097,1.78,power);
  wind=spectrum.w>1.5&&!association?1.:0.;
  float l=min(2.6,sqrt(power));
  radius=size*(7.2+66.*l+27.*strength);
  spread=max(.64,size*(.36+.93*l+.54*strength+.37*wind));
  float photon=3.24*power/(.69+.27*power)+2.35*l*strength;
  vec3 col=k<.51?mix(vec3(1.63,.242,.048),vec3(1.16,.896,.56),smoothstep(.0,.51,k)):
    mix(vec3(1.16,.896,.56),vec3(.295,.579,1.47),smoothstep(.51,.92,k));
  if(member&&cluster>0.){
    float visible=smoothstep(.02,.91,extinction.g);
    float bright=smoothstep(.09,1.46,power)*visible;
    float detail=cluster*(1.-.62*smoothstep(220.,260.,age));
    // Bound the profile of faint stars. Let only bright sources
    // diffract, with the attenuated flux determining spike length.
    radius=mix(radius,size*(6.+15.*l+bright*(48.+66.*spectrum.z)),detail);
    spread*=1.+detail*(.17+.24*bright);
    strength*=mix(1.,(.49+.5*spectrum.z)*visible,detail);
    wind+=detail*bright*.59;
    col=mix(col,mix(vec3(1.69,.36,.074),vec3(.211,.611,1.78),smoothstep(.22,.89,k)),.23*detail);
  }
  if(member)radius=mix(radius,5.*spread,crowded);
  if(tracking&&!companion){
    float s2=step(1.,m);
    float s301=(1.-step(.2,m))*smoothstep(779.,795.,age);
    float nearS29=step(.5,m)*(1.-s2)*smoothstep(754.,760.,age)*(1.-smoothstep(764.,771.,age));
    radius*=1.+.32*s301+.17*nearS29;
    spread*=1.+.36*s301+.27*nearS29;
    photon*=1.+.34*s301+.57*nearS29;
    radius*=1.+.37*s2;
    spread*=1.+.49*s2;
    photon*=1.+.41*s2;
    col=mix(col,vec3(.531,.79,1.55),s2*smoothstep(726.,740.,age)*(1.-smoothstep(740.,754.,age)));
  }
  energy=col*photon*gain*extinction;
  vec4 p=frame(rel);
  delta=position.xy*radius;
  p.xy+=delta*(2.*p.w/resolution);
  gl_Position=p.w>0.?p:vec4(2.,2.,2.,1.);
}
