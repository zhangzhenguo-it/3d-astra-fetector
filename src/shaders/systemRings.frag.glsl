uniform sampler2D rings;
uniform vec3 sunlight;
uniform vec3 axis;
uniform float polarRatio;
uniform float sizeOverRange;
varying vec3 point;
varying vec3 pos;

// Gaussian integration of subpixel strands. Their total flux, rather
// than the number of covered sample points, controls the distant rings.
float strand(float radius,float centre,float width,float footprint){
  float s=sqrt(width*width+footprint*footprint);
  float x=(radius-centre)/s;
  return width/s*exp(-x*x);
}
void main(){
  vec3 V=normalize(-pos);
  vec3 L=normalize(sunlight-sizeOverRange*point);
  float r=length(point);
  float footprint=max(.0001,.43*fwidth(r));
  // Transform the ray into a unit sphere before testing for eclipse.
  vec3 d=normalize(L+axis*(dot(axis,L)*(1./polarRatio-1.)));
  float b=dot(point,d);
  float impact=length(cross(d,point));
  float penumbra=.014+fwidth(impact)*.64;
  float sun=b<0.?smoothstep(1.-penumbra,1.+penumbra,impact):1.;
  float opening=abs(dot(axis,V));
  float lit=abs(dot(axis,L));
  #ifdef URANUS
    float thin=.42*strand(r,1.655,.009,footprint);
    thin+=.69*strand(r,1.760,.012,footprint);
    thin+=.37*strand(r,1.843,.014,footprint);
    thin+=.27*strand(r,1.912,.011,footprint);
    thin+=.92*strand(r,2.007,.018,footprint);
    thin+=.14*strand(r,1.534,.013,footprint);
    float alpha=thin+.04*exp(-abs(r-1.794)*6.);
    vec3 colour=vec3(.22,.302,.36)*(.14+.86*sun)*(.51+.49*lit);
  #else
    float x=(r-1.12)/1.20;
    vec4 grain=texture2D(rings,vec2(x,.5),-.39);
    float incidence=dot(axis,L)*dot(axis,V);
    float trans=mix(.39,1.,smoothstep(-.05,.045,incidence));
    float alpha=1.-pow(max(.0,1.-grain.a),.94/max(.26,pow(opening,.54)));
    float division=strand(r,1.948,.033,footprint);
    float encke=strand(r,2.214,.006,footprint);
    float fRing=strand(r,2.305,.006,footprint);
    alpha=alpha*(1.-.71*division)*(1.-.68*encke)+fRing*.61;
    vec3 ice=pow(max(vec3(0.),grain.rgb),vec3(1.84))*vec3(1.99,1.895,1.77);
    ice+=fRing*vec3(.34,.31,.255);
    float light=(.14+.86*pow(lit,.55))*(.79+.21*opening)*trans;
    float planet=exp(-2.31*(r-1.12))*max(0.,-b/r);
    vec3 colour=ice*(light*(.041+.959*sun)+.172*planet);
  #endif
  gl_FragColor=vec4(colour,clamp(alpha,0.,1.));
}
