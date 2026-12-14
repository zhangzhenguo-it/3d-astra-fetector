attribute vec4 root;
attribute vec4 seed;
varying vec3 uvw;
varying vec3 emission;
varying float strength;
void main(){
  float u=position.y+.5;
  float time=pulseTime;
  float phase=seed.z;
  float wave=sin(phase+u*5.-time*.73);
  vec3 p,travel;
  float width,flux;
  #ifdef CAPTURE
    vec3 delta=root.xyz-vec3(1.,0.,0.);
    float a=atan(-delta.y,-delta.x);
    float progress=u*(.71+.29*u);
    float r=mix(length(delta.xy),.033+.039*seed.w,progress);
    float trail=.024*(1./r-1./length(delta.xy));
    float curl=trail+2.85*pow(progress,6.);
    float angle=a*(1.-progress*.74)+curl*(.74+.6*seed.w);
    angle+=u*(.124*wave+.068*sin(phase*2.2+progress*9.-time));
    float z=delta.z*pow(1.-progress,1.36)+.023*u*wave*(1.-u);
    vec3 flowDir=vec3(cos(angle),sin(angle),0.);
    p=vec3(1.,0.,z)-r*flowDir;
    travel=normalize(flowDir+cross(flowDir,vec3(0.,0.,1.))*(.08+curl*2.1));
    width=seed.y*(.54+1.29*u)*(1.-.48*progress);
    float boost=smoothstep(.18,.92,u);
    emission=mix(vec3(.19,.51,1.31),vec3(1.26,.525,.24),smoothstep(.62,.97,u));
    flux=.012+.036*seed.w;
    flux*=1.03-.72*boost;
  #else
    float h=seed.x*u*(.17+.83*u)*(.82+.18*sin(time*.53+phase));
    vec3 d=normalize(root.xyz);
    vec3 side=normalize(cross(d,vec3(0.,0.,1.)));
    vec3 lift=cross(side,d);
    float capture=pow(max(d.x,0.),5.);
    vec3 drift=side*(.072*wave+.24*h+.08*(seed.w-.5))+lift*(.057*sin(phase*2.+u*7.-time*.7));
    travel=normalize(d+drift+vec3(capture*h*1.8,0.,0.));
    p=root.xyz*.991+h*travel;
    width=seed.y*(.46+u*1.4);
    float limb=1.-smoothstep(.09,.85,abs(dot(normalize(observer-p),d)));
    emission=mix(vec3(.295,.726,1.37),vec3(.089,.248,.84),smoothstep(0.,.27,h));
    flux=(.34+.66*seed.w)*(.045+.955*limb)*exp(-h*3.76)*mix(.38,.096,smoothstep(.11,.31,seed.x));
    flux*=1.-smoothstep(.34,.63,h)*capture;
  #endif
  vec3 view=observer-p;
  vec3 edge=normalize(cross(travel,normalize(view))+vec3(.00007));
  p+=edge*position.x*width;
  uvw=vec3(position.x,u,phase);
  strength=windPower*flux*smoothstep(.032,.31,length(view));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_Position.xy*=zoom;
}
