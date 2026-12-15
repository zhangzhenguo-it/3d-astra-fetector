varying vec2 q;
uniform vec3 guide;
uniform vec4 sources[STAR_COUNT];
uniform float lens;
uniform sampler2D catalogue;
// Resolve the sky in the *escaping* direction. Every duplicate comes
// from the same background point, including the parity-reversed image.
vec3 distant(vec3 ray,float pixel,float warp){
  vec2 uv=vec2(.5+atan(ray.z,ray.x)/TAU,.5+asin(clamp(ray.y,-1.,1.))/PI);
  float lod=log2(max(1.,(pixel+.18*warp)*float(textureSize(catalogue,0).x)/TAU));
  vec3 stars=textureLod(catalogue,uv,lod).rgb;
  vec3 sky=bulge(ray,vec3(0.),pixel);
  vec3 light=(sky*.54+stars*.41)*mix(vec3(.82,.93,1.39),vec3(1.37,1.29,1.43),smoothstep(50.,740.,observerR));
  float width=min(.15,pixel+.33*warp);
  float radius=length(ray-guide);
  if(radius<.117){
    float area=.0000029+.41*width*width;
    float point=exp(-radius*radius/area)*.0000029/area;
    float glow=.41*exp(-radius*240.)+.027*exp(-radius*41.);
    light+=vec3(.59,.84,1.39)*(4.3*point+glow)*(1.-smoothstep(.08,.117,radius));
  }
  // The stars resolved on the way in, now effectively at infinity.
  for(int j=0;j<STAR_COUNT;j++){
    vec4 s=sources[j];
    float r=length(s.xyz-ray);
    float size=.0000024+.41*width*width;
    light+=vec3(.55,.78,1.)*s.w*(3.1*exp(-r*r/size)*.0000024/size+
      .29*exp(-r*175.)+.018*exp(-r*36.));
  }
  return light;
}
void main(){
  vec3 dir=sight(q);
  float c=dot(-observerUnit,dir);
  vec3 side=dir+c*observerUnit;
  float s=length(side);
  vec3 tangent=side/max(1.e-8,s);
  Orbit ray=nullRay(c,s);
  float pixel=1./focal;
  float beam=observerR*pixel;
  float gap=abs(ray.b-bc);
  float warp=beam/max(.0001,gap)*min(1.,bc/ray.b);
  vec3 light=vec3(0.);
  if(ray.escapes){
    vec3 source=observerUnit*cos(ray.end)+tangent*sin(ray.end);
    light=distant(source,pixel,warp);
  }
  if(c>0.&&ray.b<73.){
    vec3 p=equator*observerUnit,v=equator*tangent;
    vec3 gas=sheets(ray,p,v,beam,warp);
    if(ray.b<57.)gas+=envelope(ray,p,v,beam);
    if(flare>.0001&&ray.b<10.3)gas+=flareLight(ray,p,v,beam,warp);
    float dark=smoothstep(2.46,5.23,ray.b);
    float k=cross(p,v).z;
    float boost=pow(clamp(1./(1.+.39*k),.66,1.59),2.26);
    // Preserve the unresolved higher orders over a finite pixel.
    float sigma=max(.017,.72*beam);
    float ring=.017/sigma*bell(gap/sigma);
    float broad=exp(-gap*12.3);
    vec3 rim=mix(vec3(1.58,.34,.073),vec3(1.23,.917,.56),sat(.62-.69*k));
    gas+=rim*(1.72*ring+.23*broad)*boost;
    float inner=mix(.023,1.,dark);
    light+=gas*inner*smoothstep(.6,5.,900./observerR);
  }
  gl_FragColor=vec4(light*lens,lens);
}
