attribute vec4 head;
attribute vec3 profile;
varying vec3 localEye,entry;
varying vec4 shapeInfo;
varying float weight;
void main(){
  // Local +Y points to the stars. The shielded tail of each finger
  // thus points back to its own anchor on the pillar.
  vec3 up=normalize(cluster-head.xyz);
  vec3 right=normalize(cross(up,vec3(0.,0.,1.)));
  mat3 basis=mat3(right,up,cross(right,up));
  localEye=(eye-head.xyz)*basis/head.w;
  // Stretch the gap between the two hemispheres. This rounded hull
  // bounds even very long wind shadows without cutting across the root.
  entry=position*vec3(2.96,3.81,2.96);
  if(position.y<0.)entry.y-=profile.x+1.65;
  shapeInfo=vec4(profile,head.w);
  weight=smoothstep(1.1,4.8,focal/length(localEye))*
    (1.-smoothstep(30.,52.,length(head.xyz-eye)));
  gl_Position=projectEye(head.xyz+basis*entry*head.w);
}
