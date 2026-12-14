// Each source has a flared, differentially rotating, optically thick
// disk. Work in units of its own outer radius, with a physical spin axis.
// The cold midplane can obscure both the far rim and the central star.
uniform vec2 resolution;
varying vec3 source,axisY,axisX;
varying vec4 state;
varying float scale,transit,angular;
void main(){
  vec3 ray=toRay(gl_FragCoord.xy/resolution);
  float along=dot(source,ray);
  vec3 nearest=(ray*along-source)/scale;
  float d=length(nearest);
  if(d>2.74||along<=0.)discard;
  vec3 axisZ=cross(axisX,axisY);
  mat3 basis=mat3(axisX,axisY,axisZ);
  vec3 ro=nearest*basis,rd=ray*basis;
  float seed=state.x,lum=state.y,buried=state.z;
  float width=1./max(1.,angular);
  float face=abs(rd.y);
  float speed=sign(transit);
  vec3 golden=mix(vec3(1.,.216,.046),vec3(1.,.557,.172),.5+.5*cos(5.*seed));
  vec3 copper=mix(golden,vec3(1.,.158,.032),buried);
  vec3 blue=mix(vec3(.14,.23,.61),vec3(.42,.57,.87),.5+.5*sin(seed*11.));
  float pulse=.88+.12*sin(seed*13.+3.2*transit);
  // The two warm-facing walls of the cleared envelope. Variations are
  // stationary in the local frame as the camera arcs between filaments.
  float lod=clamp(log2(max(1.,width*34.)),0.,4.);
  vec4 a=textureLod(stir,ro*.29+vec3(seed,.18,.041*transit),lod);
  vec4 v=textureLod(stir,ro*.87+seed+.37*a.yzx,min(5.,lod+1.41));
  float w=abs(ro.y)+.19*(a.g-.5);
  float hourglass=gauss((length(ro.xz)-.56*w-.29-.32*(v.g-.5))*6.2);
  float wisps=.32+.92*v.r+.98*a.a;
  float veil=gauss(d*(.98-.27*buried))*(1.-smoothstep(1.74,2.73,d));
  vec3 cocoon=mix(copper,blue,smoothstep(.31,.85,w+.37*(v.z-.5))*(1.-buried));
  vec3 rgb=cocoon*veil*wisps*(.043+.088*buried+.119*hourglass)*pulse;
  float through=1.,transmission=1.;
  // Restrict the integration to the intersection of a sphere and a
  // thick slab. Edge-on disks show two bright rims and a dark lane.
  if(d<1.08){
    float reach=sqrt(max(0.,1.16-d*d));
    float center=-ro.y/(rd.y<0.?-max(face,.0001):max(face,.0001));
    float halfSpan=(.25+.42*width)/max(.0001,face);
    float first=max(-reach,center-halfSpan),last=min(reach,center+halfSpan);
    float ds=max(0.,last-first)/14.;
    vec3 light=vec3(0.);
    float family=floor(mod(seed*15.7,3.))+1.;
    if(ds>0.)for(int i=0;i<14;i++){
      float t=first+(float(i)+.5)*ds;
      vec3 p=ro+rd*t;
      float r=length(p.xz);
      if(r>.998)continue;
      float height=.018+.105*r*r+.43*width;
      if(abs(p.y)>height*2.56)continue;
      float az=atan(p.z,p.x+.00001);
      float k=log(.09+r);
      // Gas overtakes the trailing arms. Give the density pattern a
      // slower shear so the arms keep their handedness during the orbit.
      float phase=az+transit*(.58+1.38/(r+.32));
      float turnRate=1.63+.83*sin(4.9*seed);
      float spiral=az+transit*(1.07+.33/(r+.32))-speed*turnRate*k+seed;
      vec3 map=vec3(cos(phase),sin(phase),k+seed);
      vec4 flow=textureLod(stir,.38*map+seed,lod+1.-r);
      float crest=gauss(2.5*sin(.5*family*spiral+.66*(flow.r-.5)));
      float arm=mix(.24,crest,smoothstep(.72,2.42,r*angular/family));
      float wave=.21*sin(2.*az+seed+3.*k)+.48*(flow.b-.5);
      float lane=abs(p.y/height+wave);
      float gap=1.-.76*gauss(26.*(r-.58-.113* sin(7.*seed)));
      float outer=1.-smoothstep(.69,.995,r);
      float density=outer*gap*gauss(lane*1.16)*(.32+.95*flow.g+.55*arm);
      float tau=ds*density/height*(1.68+.99*buried);
      float weight=1.-exp(-tau);
      float rim=gauss((lane-1.02)*1.82);
      float fire=.19+.62*arm+.66*flow.w+.098*cos(37.*k+seed);
      vec3 thermal=mix(copper,vec3(1.23,.79,.39),.63*(1.-buried)*(1.-r));
      vec3 dust=thermal*fire*(.084+.92*rim)*(.58+1.08*arm)*(1.19-.79*r);
      dust+=blue*rim*(.067+.55*flow.g)*r*(1.-.64*buried);
      dust*=.18+.82*smoothstep(.12,.79,lane+.16*face);
      light+=through*weight*dust;
      through*=1.-weight;
      if(t<0.)transmission=through;
    }
    rgb=rgb*(.34+.66*through)+light*(1.59-.6*buried)*pulse;
  }
  // The disk stays resolved long after the central point falls below
  // a pixel. Convolve its core with the aperture instead of blinking out.
  float sigma=sqrt(.00154+1.17*width*width);
  float pinpoint=gauss(d/sigma)*(2.31+2.44*face);
  float halo=gauss(d*4.21)*.57+.26*gauss(1.92*d);
  vec3 core=mix(vec3(1.,.89,.64),copper,buried*buried);
  float hot=(.12+.88*transmission)*(.19+.81*face)*pulse;
  rgb+=core*(pinpoint+halo)*hot;
  rgb+=copper*.074*(.6+.4*wisps)*gauss(d*1.77);
  float extinction=(1.-through)*min(1.,lum*2.);
  gl_FragColor=vec4(rgb*lum,extinction);
}
