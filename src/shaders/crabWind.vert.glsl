uniform float shockR;
uniform float wind;
uniform float knots;
attribute vec4 seed;
#ifdef POLAR
attribute vec4 centre;
#endif
#ifdef STREAM
attribute vec4 group;
#endif
varying vec2 ribbon;
varying vec3 colour;
varying vec4 coords;
#ifdef WISPS
uniform float wispLight;
attribute vec4 arc;
// Every strand moves on the same non-circular front. The velocities are
// expressed in light-years per simulated year. Doppler weighting brightens
// the approaching near side of the torus without rotating the nebula.
vec3 front(float s,float r,float turn){
  float a=arc.x+arc.y*s;
  vec2 v=vec2(sin(a),cos(a));
  float bend=sin(3.*a+turn*.76)+.37*cos(7.*a-turn*1.52)+.13*sin(17.*a+turn*2.12);
  float w=sin(9.*a-turn*2.69+arc.w)+.44*cos(26.*a+turn*3.);
  float radius=r*(1.+.032*bend+.008*w)+seed.y;
  float h=r*(.037*sin(a*2.-turn*1.2)+.014*w)+seed.y*.58;
  return vec3(v.x*radius,h,v.y*radius);
}
#endif
void main(){
  float s=position.y*.5+.5;
  vec3 p,delta,energy;
  float width,brightness,reach;
  float grain=seed.w;
  #ifdef WISPS
    bool inner=arc.z<0.;
    float f=fract(arc.z/7.+years*.342);
    float flow=inner?0.:f;
    float turn=years*1.84-flow*3.73;
    float r=shockR+flow*(1.42-.31*flow);
    p=front(s,r,turn);
    delta=front(s+.004,r,turn)-p;
    width=seed.x*(1.+.32*cos(arc.w+s*5.71+turn*2.31))*(1.+1.62*flow);
    float power=inner?1.:(smoothstep(.0,.075,flow)*(1.-smoothstep(.66,1.,flow))*(1.23-.76*flow));
    brightness=power*seed.z*(.78+.26*sin(arc.w+turn*4.+s*2.7));
    float blue=smoothstep(.08,.8,flow);
    energy=mix(vec3(.235,1.05,1.63),vec3(.43,.213,.913),blue);
    if(inner)energy=mix(vec3(.46,1.05,1.48),vec3(1.26,1.32,1.71),seed.w);
    reach=band(s,.0,.19);
    coords=vec4(p*19.+vec3(arc.w,seed.w*2.3,-years*2.8),flow);
  #endif
  #ifdef POLAR
    float l=abs(centre.y),sg=sign(centre.y);
    float phase=years*.86-1.36*l;
    float coil=seed.x+seed.z*l*4.6+2.44*phase;
    float spread=centre.w*(.32+.83*smoothstep(.02,.44,l));
    float rad=seed.y*spread*(.84+.25*sin(3.*phase+seed.x));
    vec3 offset=vec3(cos(coil),0.,sin(coil))*rad;
    vec3 bend=vec3(sin(phase*2.05+sg),0.,cos(phase*2.48+sg))*l*.044;
    p=centre.xyz+bend+offset;
    delta=vec3(.29*smoothstep(.2,1.63,l)*sg,sg,-.12);
    float k=sin(14.*l-9.11*years+sg*.72)+.44*cos(23.*l-16.1*years+.62*seed.x);
    float knot=.32+.87*pow(.5+.5*cos(21.7*l-13.81*years+sg),4.);
    width=spread*(seed.w<.5?2.91:seed.w<1.5?.87:.039+.22*fract(seed.w))*(1.+.23*k);
    brightness=(.63+.32*k+.57*knot)*(sg<0.?.65:1.);
    brightness*=seed.w<.5?.069:seed.w<1.5?.54:.047;
    energy=mix(vec3(.148,.52,1.47),vec3(.87,1.48,1.78),min(1.,knot*.62+.22*seed.y));
    energy=mix(energy,vec3(.527,.179,.751),smoothstep(.76,1.,s));
    reach=smoothstep(.014,.135,s)*(1.-smoothstep(.71,1.,s));
    coords=vec4(p*16.+vec3(0.,-years*sg*7.92,seed.x),s);
  #endif
  #ifdef STREAM
    float f=fract(group.z+years*.414*group.w);
    float a=group.x+.14*f;
    vec3 normal=normalize(vec3(sin(a),group.y,cos(a)));
    p=normal*(.281+f*1.46);
    delta=normal;
    width=seed.x;
    energy=mix(vec3(.281,.662,1.29),vec3(.89,1.37,1.7),seed.w);
    brightness=(.11+.72*seed.z)*knots;
    reach=band(f,0.,.21);
    coords=vec4(p,0.);
  #endif
  vec3 v=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 tanV=mat3(modelViewMatrix)*delta;
  vec3 path=normalize(tanV);
  vec3 ray=normalize(v);
  vec3 side=normalize(cross(ray,path)+vec3(.0000001));
  float pix=max(1.e-7,-v.z/(focal*scaleLy));
  float w=sqrt(width*width+pix*pix*1.56);
  v+=side*position.x*w*scaleLy;
  #ifdef STREAM
    v+=path*position.y*max(1.21*pix,seed.y)*scaleLy;
  #endif
  #ifdef WISPS
    vec3 radial=normalize(mat3(modelViewMatrix)*p);
    brightness*=.88*wispLight/pow(1.+.39*dot(ray,radial),2.25);
  #endif
  float fade=smoothstep(2.3,8.,length(v)/(w*scaleLy));
  colour=energy*(wind*brightness*reach*width/w*fade);
  ribbon=vec2(position.x,position.y);
  gl_Position=projectGas(v);
}
