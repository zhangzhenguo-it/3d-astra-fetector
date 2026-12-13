uniform float clock;
uniform float detail;
varying vec4 ribbon;
void main(){
  float u=ribbon.x,h=ribbon.y,phase=clock*.77;
  float width=max(.001,fwidth(u));
  float train=.5+.5*sin(19.*u-2.17*phase+.9*sin(28.*u+phase));
  float rays=.31*sin(126.*u+5.*train-phase)+.24*sin(331.*u+phase*2.+5.*train);
  float fine=.17*sin(620.*u-3.*phase+5.*train+.39*h);
  float structure=.46+.37*train+rays*(1.-smoothstep(.003,.019,width))
    +fine*(1.-smoothstep(.002,.006,width));
  float lit=(1.-smoothstep(-.42,.18,ribbon.z))*(1.-.64*ribbon.w);
  float power=smoothstep(.0,.094,h)*exp(-h*2.78)*(1.-smoothstep(.42,1.,h));
  vec3 colour=mix(vec3(.037,.873,.681),vec3(.253,.163,.946),smoothstep(.13,.66,h));
  gl_FragColor=vec4(colour*power*max(.0,structure)*lit*(.39+.87*detail),1.);
}
