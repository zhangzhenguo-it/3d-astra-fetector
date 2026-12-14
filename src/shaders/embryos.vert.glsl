attribute vec4 centerRadius,normalSpin,profile;
varying vec3 source,axisY,axisX;
varying vec4 state;
varying float scale,transit,angular;
void main(){
  vec3 start=eye-proto;
  vec3 delta=centerRadius.xyz-start;
  float d=length(delta);
  source=delta;
  axisY=normalSpin.xyz;
  axisX=normalize(cross(axisY,vec3(.159,.901,-.18)));
  scale=centerRadius.w;
  transit=(age-328.)*normalSpin.w;
  angular=focal*scale/d;
  state=profile;
  // A fractional view through the near wall as we leave the first disk.
  // Only reveal sources in the part of the column reached by the pullback.
  float opening=openingAt(start,centerRadius.xyz);
  vec3 c=delta*sensor;
  float z=-c.z;
  #ifdef POLAR
    float r=scale*6.8;
  #else
    float r=scale*2.75;
  #endif
  // Tangent silhouette of the entire emitting volume; it can extend
  // beyond the visible rectangle even when the centre is off screen.
  float k=max(.00001,(z-r)*(z+r));
  vec2 box=(c.xy*z+position.xy*r*sqrt(c.xy*c.xy+k))/(k*field);
  if(z<=r)box=position.xy;
  gl_Position=vec4(box,nebulaDepth,1.);
  if(z<=-r||opening<.00001||any(greaterThan(abs(c.xy),max(0.,z)*field+r*sqrt(1.+field*field)))){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // The deeper, younger sources are usually much redder. Integrate the
  // foreground optical depth once per vertex, not at every disk pixel.
  float tau=foregroundColumn(start,delta);
  state.y*=factory*opening*(.09+.91*exp(-.51*tau));
  state.z=1.-(1.-state.z)*exp(-.36*tau);
}
