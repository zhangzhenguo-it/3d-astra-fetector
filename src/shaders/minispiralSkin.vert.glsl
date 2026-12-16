attribute vec2 lane;
// Thin, nearly edge-on facets can cover a single MSAA sample while
// their pixel centre lies far outside the triangle. Interpolate inside.
centroid varying vec4 advected;
centroid varying vec3 offset;
centroid varying float expanse;
flat varying vec2 indexArm;
void main(){
  float k=lane.x,j=lane.y;
  int id=int(k);
  vec4 obj=shape[id];
  float t=position.x,s=angles[id].x+t*angles[id].y;
  vec2 sc=vec2(cos(s),sin(s));
  vec2 P=obj.xy*(sc-vec2(obj.z,0.));
  vec2 side=-normalize(sc/obj.xy);
  float x=current(s,obj.x,obj.z);
  vec2 bend=sweep(x,k);
  float scale=breadth(t,k);
  vec4 a=cloud(vec3(x*.836,j*3.3,k*13.314));
  vec4 b=cloud(vec3(x*2.64,j*2.39,k*3.62)+1.26*a.xyz);
  float angle=.241+.927*j+.71*a.y+.53*sin(x*.92+j)+.38*b.w;
  vec2 n=vec2(cos(angle),sin(angle));
  vec2 up=vec2(-n.y,n.x);
  float m=position.y;
  float l=j<.5?1.31:j<2.5?1.29:j<3.5?.89:1.74;
  vec2 p=n*l*m+up*((.48*a.x+.29*b.y)+.37*sq(m)+.28*sin(2.37*j));
  p+=j<.5?vec2(.12,-.16):vec2(.71*a.w,1.37*b.z)+.73*vec2(cos(j*2.1),sin(j*2.1));
  // The outer parts of the stream are being stripped. These edges
  // splay out, then curl back into the denser central filament.
  p+=smoothstep(1.5,5.,j)*vec2(1.43,-.71)*(2.8*a.y+1.2*b.x);
  vec3 v=vec3(x*9.8+9.42*k,p*1.81+j);
  vec4 c=cloud(v+1.19*b.yzx);
  vec4 f=cloud(rotateField*v*2.4+1.44*c.zwy);
  vec2 delta=p+.38*c.xy+.151*f.zw;
  vec2 h=obj.w*(scale*delta+bend);
  vec3 local=basis[id]*vec3(P+h.x*side,h.y);
  // This source varies along the 704 segments of a stream, not across
  // its width. Interpolate it on the same surface as the flow.
  expanse=ionEnergy(x,t,k);
  offset=local-eye;
  advected=vec4(x,m,t,dot(delta,delta));
  indexArm=lane;
  gl_Position=frame(offset);
}
