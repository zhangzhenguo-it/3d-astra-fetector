attribute vec4 leftEnd;
attribute vec4 rightEnd;
attribute vec4 curvature;
attribute vec4 filaments;
varying vec3 energy;
varying vec4 st;
varying vec3 gas;
vec3 trace(float t,float thin,vec3 lateral){
  vec3 p=mix(leftEnd.xyz,rightEnd.xyz,t);
  float a=leftEnd.w,c=sin(pi*t);
  vec3 warp=shear(p*2.42+years*.027)+.36*shear(p*8.3-years*.034);
  vec3 arc=curvature.xyz*(1.+thin*.68*filaments.x+.33*cos(6.3*t+a));
  arc+=lateral*(filaments.y*.076+.023*sin(a+filaments.z*4.+t*9.));
  p+=warp*.174+arc*c;
  float distance=length(p);
  // Homologous expansion in the interior, decelerating toward the rim.
  p*=1.+years*mix(1./350.,.0021,smoothstep(4.,7.1,distance));
  return p;
}
uniform vec3 fibreSamples;
void main(){
  float weight=fibreSamples.y*(1.-smoothstep(fibreSamples.x*.66,fibreSamples.x,float(gl_InstanceID)));
  float area=fibreSamples.z;
  float t=position.y*.5+.5;
  float kind=rightEnd.w,seed=leftEnd.w;
  vec3 axis=normalize(rightEnd.xyz-leftEnd.xyz);
  vec3 lat=normalize(cross(axis,curvature.xyz)+vec3(.00001));
  float thin=1.-filaments.w;
  vec3 p=trace(t,thin,lat);
  vec3 v=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 slope=mat3(modelViewMatrix)*(trace(t+.01,thin,lat)-p);
  vec3 across=normalize(cross(v,slope)+vec3(.00001));
  float bulge=.93+.21*sin(21.*t+seed)+.13*sin(39.*t-seed);
  float w=curvature.w*bulge*scaleLy*area*(kind>1.5?mix(1.,.14,t):1.);
  float pixel=max(.00001,-v.z/focal),span=length(vec2(w,pixel*.97));
  v+=position.x*span*across;
  gl_Position=projectGas(v);
  float edge=smoothstep(.074,.31,-v.z/scaleLy);
  float power=level*edge*w/span*(.45+.72*filaments.z)*(.096+.214*thin);
  vec3 color;
  if(kind<.5){
    float ch=.5+.5*sin(seed+p.z*.29);
    color=mix(vec3(.08,.63,.96),vec3(.23,.975,.62),ch)*oxygen;
  }else{
    float ch=smoothstep(-.42,.76,sin(dot(p,vec3(1.,.41,.77)))+.38*sin(seed));
    color=mix(vec3(.18,.61,1.23),vec3(1.39,.23,.064),ch);
    if(kind>1.5)color=mix(color,vec3(1.18,.647,.282),.61);
  }
  energy=color*power*weight/area;
  st=vec4(position.x,t,seed,thin);
  gas=p;
}
