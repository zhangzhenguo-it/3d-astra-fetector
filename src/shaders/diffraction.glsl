// Integrate exp(-rate * abs(x)) over a pixel. With a single sample
// a thin streak pulses as the star crosses successive pixel rows.
float lineLight(float x,float rate,float width){
  float d=abs(x)*rate;
  float h=.5*width*rate;
  float a=d-h;
  float edge=exp(-abs(a));
  return ((a<0.?2.-edge:edge)-exp(-d-h))/(2.*h);
}
