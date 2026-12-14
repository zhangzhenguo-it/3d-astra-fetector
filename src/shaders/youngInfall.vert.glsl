// Follow the local feeder filament down to the rotating disk. The two
// bundles curl in the same direction but settle from opposite faces.
attribute vec4 centerRadius,normalSpin,profile;
attribute vec3 inlet;
varying vec3 energy,thread;
vec3 arc(float u,float branch,float fiber){
  vec3 pole=normalSpin.xyz;
  vec3 supply=(inlet-centerRadius.xyz)/centerRadius.w;
  vec3 x=normalize(supply-pole*dot(supply,pole));
  vec3 z=cross(x,pole);
  float seed=profile.x+branch*2.573;
  float radius=clamp(length(supply),2.04,3.89)*(1.+.057*fiber);
  float r=radius*exp(-u*(1.32+.29*cos(seed)));
  float side=sign(dot(supply,pole))*(1.-2.*branch);
  float height=side*(.27+.84*abs(dot(normalize(supply),pole))+.065*fiber);
  float sweep=1.7+.91*sin(seed*4.);
  float angle=branch*(pi+.69*cos(seed*2.))+.058*fiber
    -sign(normalSpin.w)*u*(sweep+.55*u)-.37*(age-328.)*normalSpin.w*u;
  vec3 p=cos(angle)*x+sin(angle)*z+pole*(height*pow(max(0.,1.-u),1.35));
  vec3 fold=eddy(vec3(.31*u,seed,.078*fiber+.017*age)).xyz-.5;
  return centerRadius.w*r*(p+fold*.088);
}
void main(){
  float lane=mod(float(gl_InstanceID),6.);
  float branch=step(3.,lane),fiber=mod(lane,3.)-1.;
  float u=.5+.5*position.y;
  vec3 start=eye-proto;
  vec3 p=arc(u,branch,fiber);
  vec3 delta=centerRadius.xyz+p-start;
  vec3 tangent=arc(u+.004,branch,fiber)-p;
  vec3 across=normalize(cross(delta,tangent)+vec3(1.e-12));
  float radius=length(p)*mix(.078,.029,abs(fiber));
  float pixel=length(delta)/focal;
  float width=sqrt(sq(radius)+sq(1.64*pixel));
  vec3 c=(delta+position.x*across*width)*sensor;
  gl_Position=projectLocal(c);
  float opening=openingAt(start,centerRadius.xyz);
  float fade=opening*factory*smoothstep(2.8,12.,centerRadius.w/pixel);
  fade*=smoothstep(.0,.24,u)*(1.-smoothstep(.76,1.,u));
  float through=exp(-.58*foregroundColumn(start,delta));
  float heat=profile.y*(1.-.58*profile.z)*mix(.067,.104,abs(fiber));
  vec3 tint=mix(vec3(.78,.186,.092),vec3(1.38,.59,.158),u);
  energy=tint*heat*through*fade*radius/width;
  thread=vec3(position.x,4.4*u-(age-328.)*(.39+.08*cos(profile.x))+profile.x+branch*.47,
    profile.x+.31*lane);
}
