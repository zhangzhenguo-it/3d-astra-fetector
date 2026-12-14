uniform mat3 disk;
uniform vec3 diskEye;
varying vec3 energy;
varying vec3 thread;
#ifndef BUNDLE
varying vec3 locus;
#endif
void main(){
  #ifdef BUNDLE
  // The surrounding disks apply their own absorption after this pass.
  float cover=1.;
  #else
  vec3 eyeLocal=diskEye*disk;
  vec3 d=locus-eyeLocal;
  float t=-dot(eyeLocal,d)/max(.000000001,dot(d,d));
  float cover=smoothstep(stellarRadius-.0007,stellarRadius+.0002,length(eyeLocal+d*clamp(t,0.,1.)));
  if(eyeLocal.y*locus.y<0.){
    float r=length(eyeLocal-d*eyeLocal.y/d.y);
    cover*=1.-.97*smoothstep(.041,.085,r)*(1.-smoothstep(98.,136.,r));
  }
  #endif
  vec3 uv=vec3(thread.x*.105,thread.y*.27,thread.z*45.);
  vec4 hot=texture(stir,uv);
  vec4 grain0=texture(stir,tumble*(uv*4.17+.38*hot.yzx));
  float x=thread.x+.27*(hot.r-.5)+.16*(grain0.z-.5);
  float filament=.72*gauss(2.42*x)+.68*gauss(7.36*x);
  float advect=.16+.91*hot.w+.67*grain0.g+1.18*gauss(3.4*sin(thread.y*pi));
  #ifdef ARCH
    advect*=.84+.56*grain0.w;
  #endif
  gl_FragColor=vec4(energy*filament*advect*cover*(1.-smoothstep(.7,1.,abs(thread.x))),1.);
}
