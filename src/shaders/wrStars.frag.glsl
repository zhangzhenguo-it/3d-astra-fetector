// A ray through a dense clumped wind photosphere (WC9) or the hotter
// patches and darkened limb of the hydrogen-rich companion. Close pass
// detail remains fixed on each rotating star as the camera goes around.
varying vec2 q;

vec4 tex(vec3 p,float footprint){
  return textureLod(cells,p/64.,max(0.,log2(max(footprint,.001))))-.5;
}
vec3 rotateStar(vec3 n,float spin){
  n.xy=rot(spin)*n.xy;
  return n;
}
vec4 sphere(vec3 ray,vec3 centre,float radius,float blue){
  vec3 c=(centre-eye)/radius;
  float l=dot(c,ray);
  float px=length(c)/focal;
  if(l<=0.||px>3.5)return vec4(0.);
  vec3 offset=ray*l-c;
  float r=length(offset);
  if(r>12.)return vec4(0.);
  float spin=age*mix(.032,.021,blue)+2.1*blue;
  float clock=(age-(blue>.5?377.:314.))*.62;
  vec3 tangent=rotateStar(offset/max(1.e-6,r),spin);
  vec3 view=rotateStar(ray,spin);
  float mask=1.-smoothstep(1.78,3.5,px);
  float radius2=sq(r);
  float coronaDist=max(0.,r-1.);
  float near=1.-smoothstep(.03,.37,px);
  vec3 hot=mix(vec3(1.09,.56,.159),vec3(.171,.519,1.13),blue);
  vec3 cold=mix(vec3(.86,.128,.032),vec3(.044,.174,.678),blue);
  vec3 color=vec3(0.);
  float opacity=0.;
  float limb=1.;
  // Resolve the wind as several strata, sheared in the radial
  // direction. The WC9 pseudo-photosphere has no sharp solid edge.
  if(near>.001&&r<7.9){
    vec3 d=tangent*.96-.28*view;
    vec3 u=d*5.2+vec3(.06*clock,0.,-.21*clock);
    vec4 w=tex(u,px*5.);
    float wind=0.;
    for(int k=0;k<4;k++){
      float h=float(k);
      vec3 stream=normalize(tangent+view*(h-1.26)*.19);
      float advection=clock*(.65+.069*h)-1.4*log(1.+coronaDist)+h*3.71;
      vec3 a=stream*13.2+vec3(.173,-.25,.35)*advection+w.yzx*.79;
      vec4 e=tex(a,px*13.);
      vec4 f=tex(a*3.6+e.wzy*.85+vec3(0.,0.,advection),px*45.);
      float lobe=.79*e.x+.55*f.y+.34*w.z;
      wind+=exp2(4.2*lobe)*.25;
    }
    limb+=near*(.029-.025*blue)*(w.x+.51*w.y+.27*w.z);
    float veil=.37*exp(-coronaDist*6.)+.149*exp(-coronaDist*1.76)+.017*exp(-coronaDist*.51);
    color+=mix(hot,cold,smoothstep(.02,1.35,r-1.))*veil*wind*near*(1.-.61*blue)*
      (1.-smoothstep(4.6,7.9,r));
  }
  float aa=max(.002,.64*px);
  float cover=1.-smoothstep(limb-aa,limb+aa,r);
  if(cover>0.){
    float mu=sqrt(max(0.,1.-radius2));
    vec3 n=normalize(offset-ray*max(.001,mu));
    vec3 p=rotateStar(n,spin);
    float pixel=px/max(.16,mu);
    // Advected cells with a second scale of hot streams. A much
    // broader scattering envelope surrounds the stripped core.
    vec3 x=p*3.92+vec3(.023,.097,-.04)*clock;
    vec4 a=tex(x,4.*pixel);
    vec4 b=tex(2.67*x+.97*a.yzx,11.*pixel);
    vec3 warped=normalize(p+.068*a.wxy+.04*b.yzw);
    vec4 g=tex(warped*28.+.61*b.xyz+vec3(.11*clock),pixel*31.);
    vec4 d=tex(warped*77.+g.ywx*1.23-vec3(.13*clock),pixel*89.);
    vec4 f=tex(warped*213.+1.12*d.xyz,pixel*235.);
    float cell=mix(.64,lanes(102.*warped+g.wyz,.38*clock),1.-smoothstep(.003,.023,pixel));
    float convection=dot(vec4(a.x,b.y,g.z,d.w),vec4(.58,.53,.44,.32))+.23*f.x;
    float crest=gauss((a.w+.56*b.y+.39*g.x+.21*d.y+.11*f.w)*10.);
    float textureWR=.76+.53*cell+.19*crest+.12*d.w;
    float brilliance=exp2(1.39*convection)*textureWR;
    vec3 line=mix(-axis,axis,1.-blue);
    float irradiation=.21*sat(dot(n,line));
    float shade=.31+.68*pow(mu,.73)+irradiation;
    vec3 plasma=mix(vec3(1.19,.79,.519),vec3(.512,.849,1.41),blue);
    vec3 light=mix(hot,plasma,sat(.24+.64*brilliance+.12*mu));
    float level=mix(4.29,.73,closePass);
    vec3 surface=light*brilliance*shade*level;
    surface+=cold*(.079+.18*crest+.26*sat(1.-mu*7.));
    color+=cover*surface;
    opacity=cover;
  }
  // Diffuse scattering joins the diffraction point as the stars
  // shrink below a pixel. Avoid a step at the edge of either halo.
  vec3 aureole=mix(hot,vec3(.568,.763,1.),.21);
  float rim=.61*exp(-18.*coronaDist)+.15*exp(-3.2*coronaDist);
  color+=aureole*rim*(1.-cover*.79)*(1.-.6*blue);
  color+=aureole*(1.-smoothstep(8.,12.,r))*.073/(.41+radius2);
  return vec4(color,opacity)*mask;
}
void main(){
  vec3 ray=lineOfSight(q);
  vec4 a=sphere(ray,primary,radiusA,0.);
  vec4 b=sphere(ray,secondary,radiusB,1.);
  gl_FragColor=dot(ray,secondary-primary)>0.?a+(1.-a.a)*b:b+(1.-b.a)*a;
}
