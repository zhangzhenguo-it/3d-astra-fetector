attribute vec4 parcel;
attribute vec4 axis;
attribute vec4 emission;
varying vec2 uv0;
varying vec3 energy;
varying vec4 local;
uniform vec3 gasSamples;
void main(){
  float weight=gasSamples.y*(1.-smoothstep(gasSamples.x*.66,gasSamples.x,float(gl_InstanceID)));
  float area=gasSamples.z;
  float kind=floor(emission.w),seed=fract(emission.w);
  float radius=length(parcel.xyz);
  float speed=.011+seed*.006+min(radius*.0008,.007)+.005*step(2.5,kind);
  vec3 n=parcel.xyz/radius;
  vec3 p=parcel.xyz+n*speed*years;
  // Knots do not move in unison. Faster fragments overtake the reverse
  // shock, brighten temporarily, and sweep out wakes as they decelerate.
  p+=vec3(-n.y,n.x,n.y*n.z)*years*(.0019*seed-.00095);
  float hot=bell((length(p)-6.52-.49*sin(radius*4.+seed*6.28))/.21);
  vec3 centre=(modelViewMatrix*vec4(p,1.)).xyz;
  vec3 dir=mat3(modelViewMatrix)*axis.xyz/scaleLy;
  float length2=max(1.e-6,dot(dir.xy,dir.xy));
  vec2 along=dir.xy*inversesqrt(length2),across=vec2(-along.y,along.x);
  float span=mix(1.,axis.w,sqrt(length2));
  float px=max(.00001,-centre.z/focal);
  float size=scaleLy*parcel.w*area;
  vec2 e=vec2(span,1.)*size;
  vec2 reach=sqrt(e*e+vec2(1.12*px*px));
  vec2 d=position.xy*reach;
  vec3 v=centre+vec3(along*d.x+across*d.y,0.);
  uv0=position.xy;
  float coverage=axis.w*size*size/(reach.x*reach.y);
  float haze=smoothstep(1.05,3.05,length(centre)/max(size,.001));
  float fade=1.-smoothstep(.062,.26,reach.y/max(-centre.z,.0001));
  float power=(.77+.42*seed+.79*hot)*haze*coverage*fade;
  energy=emission.rgb*level*power*density*weight/(area*area)*(kind<.5?.42:kind<1.5?.29:kind<2.5?.35:.61);
  local=vec4(p*1.57+seed*21.,min(1.,size/max(px,1.e-5)*.29));
  // A nearby ellipsoid can cover the whole screen even after its
  // contribution has faded to zero. Reject all four corners together.
  gl_Position=power>0.&&centre.z<0.?projectGas(v):vec4(2.,2.,2.,1.);
}
