attribute vec3 foot;
attribute vec4 bend;
attribute vec4 parcel;
varying vec3 sampleAt;
varying vec4 tint;
varying vec3 ribbon;
void main(){
  float u=position.y+.5;
  vec3 p=flowDomain(foot);
  float level=rise(foot,p);
  vec3 tangent=cross(foot,bend.xyz);
  float phase=parcel.z+.107*age;
  float agitation=.5+.5*sin(phase);
  float reach=parcel.x*(.54+.43*agitation+level*3.51);
  float h=reach*u;
  vec3 base=foot*(.989+level+h);
  vec3 motion=eddy(foot*.48+vec3(.13*parcel.z,0.,-age*.0039)-foot*h*.41).rgb;
  vec3 knot=base+motion*(h*.24)+h*(bend.xyz*(u*bend.w+.17*sin(phase-u*5.))+
    tangent*(.097*cos(phase+u*6.)));
  vec3 direction=normalize(knot-foot*(.93+level));
  vec3 width=normalize(cross(eye-knot,direction));
  float f=(.41+.89*u)*parcel.y;
  vec3 pos=knot+width*f*position.x;
  sampleAt=pos;
  ribbon=vec3(position.x,u,parcel.w);
  vec3 colour=mix(vec3(1.32,.043,.007),vec3(2.19,.293,.081),agitation);
  float edge=1.-smoothstep(.08,.57,abs(dot(normalize(eye-knot),foot)));
  float power=(.19+.91*edge)*(.22+agitation*agitation)*(.67+level*4.4);
  tint=vec4(colour,power*detail*(.039+.076*exp(-h*8.)));
  gl_Position=projectLocal(pos);
}
