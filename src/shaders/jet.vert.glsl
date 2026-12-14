// Distances in binary separations. Jet speed gives a pitch in *space*,
// independent of the display rate of the gas. The tube samples the wind
// direction at launch, not the direction at the observer's present time.
attribute vec4 strand;
uniform vec3 pole;
uniform vec3 observerUnit;
uniform float observerR;
uniform float rg;
uniform float zoom;
uniform float pitch;
uniform float beta;
uniform float orbitalRadius;
uniform float pulseTime;
uniform float jetPower;
uniform float radio;
uniform float pixel;
varying vec4 gas;
varying vec3 gain;
void main(){
  float signZ=strand.x;
  vec3 axis=pole*signZ;
  float range=observerR*rg;
  vec3 eye=observerUnit*range;
  float s=position.y+.5;
  // Log spacing resolves the funnel a few GM/c² from the hole. Switch
  // to equal lengths with equal slope before the first helical turn so
  // that even the most distant bends are sampled by many segments.
  float joinAt=760.;
  float start=6.4*rg;
  float logSpan=log(joinAt/start);
  float u=s*(logSpan+11000./joinAt-1.);
  float z=u<logSpan?start*exp(u):joinAt*(1.+u-logSpan);
  float travel=z+beta*(length(axis*z-eye)-range);
  float turn=6.28318530718*travel/pitch;
  vec3 wind=vec3(cos(turn),-sin(turn),0.);
  vec3 tangent=vec3(-wind.y,wind.x,0.);
  vec3 launch=orbitalRadius*(wind+turn*tangent-vec3(1.,0.,0.));
  float lateral=.081*(z<.002?z*z*(1.-z/.54)/.72:z-.36*log(1.+z/.36));
  vec3 p=launch+z*axis+lateral*wind;
  vec3 velocity=axis+.081*z/(z+.36)*wind;
  vec3 direction=normalize(velocity-.081*turn*tangent);
  vec3 sight=normalize(eye-p);
  vec3 side=normalize(cross(direction,sight)+vec3(1.e-6));
  float wave=log(1.+z/(7.*rg));
  float knots=wave*5.7-pulseTime*2.83;
  float twist=sin(2.7*wave-1.94*pulseTime)+.48*cos(knots);
  float cone=1.28*rg+(.018+.013*exp(-z*3.))*z;
  float width=cone*(1.+.108*twist+.083*sin(knots*.46));
  float spread=1.;
  if(strand.y>1.5){
    float phase=strand.z+strand.w*(wave*3.2-1.38*pulseTime)+.37*twist;
    vec3 a=normalize(cross(direction,vec3(0.,1.,0.)));
    vec3 b=cross(a,direction);
    p+=width*(.31+.73*fract(strand.y))*(a*cos(phase)+b*sin(phase));
    width*=.052+.164*fract(strand.y);
    spread=.21;
  }else if(strand.y>.5){
    width*=3.83;
    spread=.168;
  }else{
    width*=.86;
  }
  float minWidth=length(eye-p)*pixel;
  float actual=max(width,1.37*minWidth);
  p+=position.x*actual*side;
  // Fade the ballistic model into the ray-integrated hot funnel. The
  // inner disc hides the receding jet until it clears the bright band.
  float impact=length(cross(p,observerUnit))*observerR/length(eye-p);
  float cover=smoothstep(4.8,6.5,impact);
  float aZ=dot(eye,pole),bZ=dot(p,pole);
  if(aZ*bZ<0.){
    float radius=length(mix(p,eye,bZ/(bZ-aZ)))/rg;
    float band=26.+.132*observerR*sqrt(smoothstep(52.,930.,observerR));
    cover*=.065+.935*smoothstep(.61,1.52,radius/min(band,.075/rg));
  }
  // Surface brightness of continuous approaching/receding flows.
  float mu=dot(normalize(velocity),sight);
  float ratio=sqrt(1.-beta*beta)/(1.-beta*mu);
  float brightness=clamp(pow(ratio,2.25),.235,2.85);
  float fade=smoothstep(6.4,16.,z/rg)*(1.-smoothstep(4350.,11000.,z));
  float profile=mix(.15+1.23/(1.+pow(z*.97,.53)),1.12,radio);
  float flux=jetPower*brightness*spread*fade*profile*width/actual;
  flux*=cover*smoothstep(.017,.24,length(eye-p)/range);
  gas=vec4(position.x,wave,strand.z,strand.y);
  vec3 shade=mix(vec3(.115,.301,1.22),vec3(.152,.844,1.85),.5+.5*signZ);
  gain=shade*flux;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_Position.xy*=zoom;
}
