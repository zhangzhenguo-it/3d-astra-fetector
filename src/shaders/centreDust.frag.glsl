varying vec2 q;
void main(){
  vec3 ray=sight(q);
  if(ray.z>-.08){gl_FragColor=vec4(0.);return;}
  vec3 light=vec3(0.);
  float pass=1.;
  const float stride=40./float(COLUMN_STEPS);
  float ds=stride/abs(ray.z);
  // Sample fixed depths on both sides of the probe, so a moving
  // observer never drags a screen-space dither through the dust.
  for(int k=0;k<COLUMN_STEPS;k++){
    float z=61.-(float(k)+.5)*stride;
    float r=(z-eye.z)/ray.z;
    if(r<.21)continue;
    vec3 p=eye+ray*r;
    float support=columnWeight(p,r);
    vec2 h=banks(p);
    float ridge=max(h.x,h.y);
    if(ridge< -7.2)continue;
    vec4 a,b,c;
    vec3 v=curlAt(foldAt(p),a,b,c);
    vec4 d=cloud(v);
    float wall=distanceToGas(p,a,b,c)+.641*d.w;
    float fog=.97*a.w+.69*b.x+.66*c.y+.396*d.y;
    float dust=exp2(3.77*fog);
    float filament=bell(2.52*(wall+.164));
    float veil=bell(.56*(wall+.78));
    float dense=smoothstep(-.54,1.29,wall);
    float tau=ds*support*dust*(.063*veil+.66*dense+.088*filament);
    float tr=exp(-tau);
    vec3 local=incidence(p);
    float top=smoothstep(1.,5.4,p.y-.31*p.x);
    float depth=max(0.,wall+.08);
    float shade=exp(-1.39*depth*sqrt(dust));
    vec3 sky=mix(vec3(.012,.016,.043),vec3(.005,.007,.014),top);
    vec3 scatter=vec3(.022,.051,.092)*local.z+vec3(.035,.089,.19)*local.y;
    vec3 heat=vec3(.61,.161,.032)*local.x+vec3(.15,.046,.015)*local.z+
      vec3(.21,.051,.017)*local.y;
    vec3 dark=vec3(.00034,.00031,.00062)+sky*.11*shade;
    float ion=exp2(1.98*(a.x+b.w+.73*c.x+.46*d.z));
    vec3 limb=(.62*filament+.49*veil)*heat*ion;
    vec3 gas=limb+scatter*bell(.46*(wall+1.18))*(.73+.74*fog);
    float absorb=1.-tr;
    light+=pass*(dark*absorb+support*gas*shade*exp(-.48*tau)*ds*(.14+.11*dust));
    pass*=tr;
    if(pass<.001)break;
  }
  gl_FragColor=vec4(light,1.-pass)*zone*smoothstep(.15,.78,-ray.z);
}
