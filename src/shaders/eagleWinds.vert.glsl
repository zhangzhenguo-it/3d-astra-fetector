attribute vec4 origin;
attribute vec4 params;
varying vec4 sphere,source;
void main(){
  sphere=origin;
  source=params;
  vec3 delta=origin.xyz-eye;
  float d=length(delta);
  // The perspective silhouette of an off-axis sphere is an ellipse
  // shifted away from the optical axis. Bound it by its four tangent
  // rays so a wide lens never cuts a straight edge across a wind shell.
  vec3 center=delta*sensor;
  float z=-center.z,r=origin.w;
  vec2 bounds=position.xy;
  if(z>r){
    float k=(z-r)*(z+r);
    vec2 extent=r*sqrt(center.xy*center.xy+k);
    bounds=(center.xy*z+position.xy*extent)/(k*field);
  }
  gl_Position=vec4(bounds,nebulaDepth,1.);
  if(source.z>.5){
    source.x*=smoothstep(336.,348.,age)*(1.-smoothstep(367.,378.,age));
  }else{
    source.x*=smoothstep(-40.,-19.,age)*smoothstep(.39,3.7,focal/d)*(1.-smoothstep(54.,72.,age));
  }
  if(source.x<.001||d<r||z<=-r)gl_Position=vec4(2.,2.,2.,1.);
}
