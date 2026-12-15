varying vec4 streamLight;
varying vec2 streamUV;
void main(){
  float width=max(0.,1.-abs(streamUV.y));
  float along=max(0.,4.*streamUV.x*(1.-streamUV.x));
  gl_FragColor=streamLight*(.27+.73*width)*width*along;
}
