attribute vec4 parcel;
attribute vec4 axis;
attribute vec4 emission;
uniform vec3 gasSamples;
varying vec2 uv0;
varying vec3 energy;
varying vec4 local;
void main(){
  float count=gasSamples.x;
  float lod=gasSamples.y*(1.-smoothstep(.66*count,count,float(gl_InstanceID)));
  float kind=floor(emission.w),seed=fract(emission.w);
  vec3 p=parcel.xyz;
  // Slow homologous expansion preserves neighbouring ridges. The blue
  // synchrotron continuum curls up against the dense optical filaments.
  vec3 wobble=vec3(sin(1.6*p.y+p.z),cos(1.3*p.z-p.x),sin(p.x+1.5*p.y));
  p+=years*(p*.0011+wobble*(kind<.5?.0061:.00063));
  vec3 centre=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 dir=mat3(modelViewMatrix)*axis.xyz/scaleLy;
  float ell=max(1.e-6,dot(dir.xy,dir.xy));
  vec2 along=dir.xy*inversesqrt(ell),across=vec2(-along.y,along.x);
  float span=mix(1.,axis.w,sqrt(ell));
  float px=max(1.e-5,-centre.z/focal);
  float size=scaleLy*parcel.w*gasSamples.z;
  vec2 reach=vec2(span,1.)*size;
  reach=sqrt(reach*reach+vec2(1.36*px*px));
  vec2 d=position.xy*reach;
  vec3 v=centre+vec3(along*d.x+across*d.y,0.);
  float coverage=axis.w*size*size/(reach.x*reach.y);
  float fade=smoothstep(1.,4.,length(centre)/size)*(1.-smoothstep(.034,.22,reach.y/max(.001,-centre.z)));
  float ripple=dot(wobble,vec3(.53,.81,-.32));
  float fire=.81+.17*sin(ripple*3.+years*.76)+.17*seed;
  energy=emission.rgb*level*fade*fire*lod*coverage/(gasSamples.z*gasSamples.z);
  energy*=kind<.5?vec3(.68,.79,1.)*density:vec3(1.28,.92,.84);
  uv0=position.xy;
  local=vec4(p*3.81+seed*91.+wobble*years*.292,min(1.,size/px*.36));
  gl_Position=fade>0.&&centre.z<0.?projectGas(v):vec4(2.,2.,2.,1.);
}
