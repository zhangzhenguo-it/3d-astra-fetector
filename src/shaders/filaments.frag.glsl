varying vec3 energy;
varying vec4 st;
varying vec3 gas;
void main(){
  vec3 p=gas*8.91;
  vec4 cell=flow3(p+vec3(.17*years,st.x*.63,st.z));
  float high=flow3(p*3.04+1.73*cell.yzw).w;
  float vein=st.x+.36*(cell.z-.5)+.15*(high-.5);
  float profile=bell(2.17*vein)+.43*bell(7.6*vein);
  float knots=.13+2.27*smoothstep(.24,.91,.65*cell.w+.35*high);
  float clump=bell(7.*(st.y-.38-.23*sin(st.z+years*.17)));
  float trail=profile*knots*(.69+.72*clump)*band(st.y,0.,.162);
  gl_FragColor=vec4(energy*trail*(1.-smoothstep(.64,1.,abs(st.x))),1.);
}
