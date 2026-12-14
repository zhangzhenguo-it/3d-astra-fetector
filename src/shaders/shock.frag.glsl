varying vec3 gas;
varying vec3 view;
centroid varying float edge;
void main(){
  // Path length through a corrugated emitting layer peaks along folds.
  vec3 n=normalize(cross(dFdx(view),dFdy(view)));
  float grazing=abs(dot(n,normalize(view)));
  float ridge=bell(grazing*7.6)+.31*bell(grazing*2.6);
  vec3 p=gas*1.43;
  vec4 a=flow3(p*.47),b=flow3(p*2.11+2.37*a.yzw);
  vec4 c=flow3(7.39*p+2.7*b.yzw+years*.032);
  float noise=dot(vec3(a.w,b.z,c.w),vec3(.52,.319,.161));
  float near=smoothstep(.01,.27,length(view)/scaleLy);
  // MSAA can extrapolate a grazing triangle's cosine beyond its
  // vertices at a pixel centre. Keep its exponential in [0,1] even
  // for a barely covered sample, before the HDR bloom pass.
  float skin=.13+ridge+.54*exp(-max(edge,0.)*11.);
  float barb=bell(c.x*6.7);
  float hair=bell(b.x*9.1)+.42*barb;
  float density=smoothstep(.361,.72,noise);
  float holes=smoothstep(.217,.704,noise+.18*b.y);
  vec3 col;
  #if FRONT == 0
    // X-ray synchrotron rims, fragmented into several overlapping arcs.
    float flash=bell((grazing+.26*(noise-.5))*14.);
    float edgeLight=.42*skin+.66*flash+.16*hair;
    col=mix(vec3(.028,.198,.751),vec3(.21,.72,1.42),barb)*edgeLight;
    col*=shock*(.16+1.51*density)*(.043+1.42*skin);
  #elif FRONT == 1
    // Collisionally heated dust in the irregular layer just downstream.
    float heat=smoothstep(-.29,.64,.71*gas.y/8.-gas.x/17.+.61*(b.w-.41));
    vec3 cool=vec3(.038,.139,.27),hot=mix(vec3(.56,.057,.012),vec3(1.4,.44,.085),density);
    col=mix(cool,hot,heat)*(.43+1.63*skin)*(.17+.76*hair+.19*barb)*density;
    col*=.83*shock;
  #else
    vec3 ion=mix(vec3(.025,.24,.327),vec3(.79,.082,.043),smoothstep(.22,.78,a.z));
    col=ion*(.08+.27*ridge+.28*hair)*density;
  #endif
  // Keep absorbing dust dark against the far wall, especially inside.
  float tau=(.018+.20*holes)*density;
  float weight=near*level;
  gl_FragColor=vec4(col*weight*holes,tau*weight);
}
