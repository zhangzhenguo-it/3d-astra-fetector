varying vec2 offsetOnGrain;
varying vec4 radiance;
varying vec3 plumeSeed;
void main(){
  vec2 p=offsetOnGrain;
  float d=dot(p,p);
  if(d>1.)discard;
  float m=1.-d;
  float profile=m*m;
  if(plumeSeed.z<.5){
    vec3 k=vec3(plumeSeed.xy,2.)+vec3(p*2.7,.13*age);
    vec4 n=eddy(k);
    float scatter=.77+n.y+.44*eddy(k*2.8+n.yzw).x;
    profile*=max(.08,scatter);
  }else{
    profile*=.24+1.39*exp(-7.*d);
  }
  gl_FragColor=radiance*profile;
}
