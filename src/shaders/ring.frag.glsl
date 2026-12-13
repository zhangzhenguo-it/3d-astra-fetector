uniform sampler2D ring;
uniform vec3 sunlight;
uniform vec3 axis;
uniform float fade;
varying vec3 normalV;
varying vec3 pos;
varying vec3 local;
void main(){
  vec3 point=normalV*0.+local;
  vec3 p=normalize(pos);
  float radius=length(point);
  float x=(radius-1.12)/1.20;
  float shadow=length(cross(sunlight,point));
  float lit=mix(.022+.978*smoothstep(.985,1.02,shadow),1.,step(0.,dot(point,sunlight)));
  float dust=abs(dot(axis,p));
  #ifdef URANIAN
    float a=.0;
    for(int i=0;i<10;i++){
      float fi=float(i);
      a+=.37*exp(-abs(x-.295-.058*fi-.015*sin(fi*42.))/.00128);
    }
    a+=.025*exp(-abs(x-.568)/.156);
    gl_FragColor=vec4(vec3(.31,.45,.52)*lit,a*fade);
  #else
    vec4 map=texture2D(ring,vec2(x,.5));
    vec3 color=pow(map.rgb,vec3(1.87))*1.55*vec3(1.19,1.14,1.11);
    // Low-pass unresolved radial lanes before they shimmer or alias.
    float px=max(1.e-7,fwidth(x));
    float lanes=cos(x*2328.)*(1.-smoothstep(.00038,.00163,px));
    float gaps=cos(x*634.39+.74*sin(x*194.))*(1.-smoothstep(.002,.0049,px));
    color*=.965-.047*lanes+.041*gaps;
    float transmission=dot(axis,sunlight)*dot(axis,p)>0.?.52:1.;
    float opacity=1.-pow(max(0.,1.-map.a),.85/sqrt(max(dust,.05)));
    gl_FragColor=vec4(color*lit*transmission,opacity*fade);
  #endif
}
