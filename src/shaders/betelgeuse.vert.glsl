varying vec3 local;
varying float relief;
void main(){
  local=normalize(position);
  relief=rise(local,flowDomain(local))*detail;
  gl_Position=projectLocal(local*(1.+relief));
}
