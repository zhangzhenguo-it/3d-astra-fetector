// Thin, nearly edge-on facets can cover a single MSAA sample while
// their pixel centre lies far outside the triangle. Interpolate inside.
centroid varying vec4 advected;
centroid varying vec3 offset;
flat varying vec2 indexArm;
void main(){
  float k=indexArm.x,j=indexArm.y;
  float d=length(offset),x=advected.x,m=advected.y,t=advected.z;
  float edge=envelopeAt(t,k)*smoothstep(.041,.31,d)*(1.-smoothstep(.53,1.,abs(m)));
  float px=clamp(fwidth(m)+fwidth(x)*2.,.00005,.22);
  float drift=(age-480.)*.0081;
  float expanse=ionEnergy(x,t,k);
  vec3 p=vec3(x*8.45,m*2.16,k*17.79+j*4.861+drift);
  // Recirculation along torn edges. Twist an off-axis parcel before
  // sampling the smaller scales so it has a trailing wake.
  vec4 curl=cloud(p*vec3(.217,.371,1.));
  vec2 knotPos=vec2(fract(p.x*.31+.27*j),.5+.28*m)-.5;
  float wind=4.21*exp(-33.*dot(knotPos,knotPos))*(1.+curl.y);
  vec2 spiral=mat2(cos(wind),-sin(wind),sin(wind),cos(wind))*knotPos;
  p.xy+=(spiral-knotPos)*vec2(2.7,6.8)+.89*curl.xy;
  vec4 a=eddy(p*vec3(.45,.37,1.),px*1.4);
  vec4 b=eddy(rotateField*(p*vec3(.99,1.46,1.))+1.14*a.yxz,px*3.1);
  vec3 warp=p*vec3(1.77,3.3,1.)+1.71*a.xyz+1.18*b.wyx;
  vec4 c=eddy(rotateField*warp,px*7.);
  vec4 f=eddy(warp.zxy*2.13+1.61*c.xzw,px*15.);
  vec4 g=eddy(rotateField*warp*4.91+1.34*f.zwy+.68*c.xyw,px*36.);
  vec4 h=eddy(warp*10.7+1.31*g.wzy,px*78.);
  vec4 r=eddy(warp.yzx*24.6+1.4*h.yzw,px*168.);
  float body=b.y+.58*c.z+.436*f.w+.271*g.x+.154*h.y+.074*r.z;
  float corrugation=.71*b.z+.389*c.x+.21*f.x+.107*g.y+.058*h.z+.026*r.w;
  float crosswind=1.13*a.x+corrugation;
  float y=m+.65*crosswind+.23*a.z;
  float temp=sat(.31+.61*a.w+.8*b.y+.81*c.y+.41*f.y);
  float bar=barAt(k,t);
  float clumps=exp2(4.21*(.95*a.y+body));
  float bright=bell(y*2.4)+.28*bell(y*1.2);
  float cut=exp(-max(.0,-y)*7.1);
  float wave=b.w+.72*c.y+.438*f.z+.21*g.w+.13*h.x+.071*r.y;
  float aperture=.029+px*.79;
  vec4 shift=vec4(y,y+.182+.271*wave,y-.218-.27*a.y,wave-.31*m);
  vec4 peaks=exp(-abs(shift)/aperture);
  float lines=dot(peaks,vec4(1.,.43,.34,.29))*.027/aperture;
  float ridges=bell((body-.18)/(.047+px*.48))+.41*bell((wave+.12)/(.06+px*.33));
  vec3 fire=dye(k,temp,bar);
  float source=exp(-.31*max(advected.w,0.))*edge*(j<.5?.81:j<2.5?.54:.43);
  float pockets=smoothstep(-.294,.38,curl.w+.79*a.z+.41*b.x+.25*c.w);
  source*=expanse*(.17+1.31*pockets);
  float knot=smoothstep(.17,.69,body+.52*a.x);
  float glow=(.093+.24*ridges)*bright*(.25+.75*cut)+lines*(.68+.98*knot);
  vec3 warm=mix(vec3(1.32,.385,.13),vec3(.218,.461,1.03),sat(k));
  // The sheared sheet carries much smaller isotropic condensations.
  // Account for foreshortening across a fold without blowing up its rim.
  vec3 pos=(offset+eye)*41.+vec3(age*.007,k,age*-.016);
  float w=clamp(length(fwidth(pos)),.0001,5.);
  vec4 fluff=eddy(rotateField*pos+2.39*b.zyx,w);
  vec4 mist=eddy(pos.zxy*2.73+fluff.xwy*1.92,w*2.8);
  vec4 lace=eddy(rotateField*pos*7.2+1.83*mist.yzw,w*7.3);
  float density=fluff.x+.76*mist.y+.49*lace.z;
  clumps*=exp2(2.42*density)*.83;
  vec3 col=glow*(fire+.32*temp*temp)*clumps;
  col+=fire*bell((density-.28)/(.089+.11*w))*.16*bright*smoothstep(-.31,.49,wave);
  col+=warm*bright*bell((crosswind+.44)/(.08+px))*(.32+knot);
  col+=vec3(.59,.81,1.07)*knot*knot*(ridges+.19)*(.54+bright);
  float opacity=.26*bright*cut*clumps;
  col*=.66;
  col+=vec3(.21,.43,.69)*.26*bright*ridges*(1.-pockets);
  gl_FragColor=ion*source*vec4(col,min(opacity,.55));
}
