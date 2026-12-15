centroid varying vec3 localPosition;
centroid varying vec3 arrival;
void main(){
  float s=position.x;
  vec2 rim=position.yz;
  float parcel=s/pitch-turns;
  vec3 uvw=vec3(7.7*parcel,1.62*rim);
  float old=smoothstep(90.,1600.,s);
  float corrugation=dot(eddy(uvw).xy,vec2(.052,.034))+
    dot(eddy(uvw*3.12).zw,vec2(.018,.014));
  float wave=corrugation*(.26+.74*old)+.042*old*sin(5.6*parcel+rim.x*3.+rim.y);
  vec3 p=outflow(s,rim,wave);
  localPosition=p;
  arrival=position;
  vec3 cam=toCamera(p);
  gl_Position=vec4(cam.xy/field,-cam.z*.99964,-cam.z);
}
