const float pi=3.14159265359;
vec2 flight(float f){
  float col=clamp(f,0.,1.)*1023.;
  int i=min(1022,int(col));
  return mix(texelFetch(table,ivec2(i,0),0).rg,texelFetch(table,ivec2(i+1,0),0).rg,col-float(i));
}
// The finite observer correction is shared by incoming and outgoing
// rays. Quadrature in s with x=(1-s²)/r keeps the limb well conditioned.
float term(float s,float k,float u){
  float x=1.-s*s;
  return s*inversesqrt(max(1.e-9,1.-k*k*x*x*(1.-u*x)));
}
float correction(float k,float u){
  return k*(.17132449*(term(.03376524,k,u)+term(.96623476,k,u))+
    .36076157*(term(.16939531,k,u)+term(.83060469,k,u))+
    .46791394*(term(.38069041,k,u)+term(.61930959,k,u)));
}
