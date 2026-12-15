centroid varying vec3 place;
centroid varying vec3 normalFront;
centroid varying float stream;
flat varying float stratum;
centroid varying float weight;
// Smooth velocity variation across cell boundaries before displacing
// the mesh. The shorter waves belong in the emissivity, not the outline.
vec4 waveAt(vec3 p){
  vec3 f=fract(p-.5);
  return eddy(p+f*(f*(3.-2.*f)-1.),1.);
}
void main(){
  float r=position.x*.5+.5;
  float phi=position.y*3.14159265;
  float dist=r*r*1.63;
  float downstream=dist/max(.035,gap);
  float time=(age-420.)*.32;
  vec3 around=vec3(-axis.y,axis.x,0.)*cos(phi)+vec3(0.,0.,sin(phi));
  vec3 p=around*dist;
  float s=gl_InstanceID==0?0.:gl_InstanceID==1?-1.:1.;
  vec4 a=waveAt(9.7*p+vec3(-.33,.7,.29)*(time-downstream));
  vec4 b=waveAt(23.*p+.79*a.xyz+vec3(.42*time,-time,0.));
  float ripple=.27*a.w+.107*b.x+.088*sin(7.*phi+2.*time-18.*dist);
  float curved=.44*(sqrt(.0225+dist*dist)-.15);
  // The downstream contact is swept back by the orbital motion.
  float lag=.46*dist*dist/(.38+dist);
  vec3 along=axis*(curved+gap*(.043*s+ripple*smoothstep(.0,.35,dist)));
  place=apex+spin(p+along,-lag);
  // Differentiate the swept bow before adding small eddies. A normal
  // from each projected triangle jumps at every grazing edge.
  float shear=.46*dist*(.76+dist)/sq(.38+dist);
  vec3 tangent=around+axis*(.44*dist/sqrt(.0225+dist*dist));
  tangent.xy-=shear*vec2(-p.y-along.y,p.x+along.x);
  vec3 normal=cross(tangent,cross(axis,around));
  normalFront=spin(normalize(normal),-lag);
  stratum=s;
  stream=dist;
  gl_Position=projectPair(place);
  // Looking through the bow, the two thin skins overlap the contact
  // surface. Deposit their light there. Only resolve the split towards
  // the limb, where both profiles emerge in the X-ray view.
  float incidence=abs(dot(normalFront,normalize(place-observer)));
  float split=xray*(1.-smoothstep(.099,.354,incidence));
  weight=s==0.?1.+.64*(1.-split):.32*split;
  if(s!=0.)gl_Position.z=gl_Position.w*(1.+.0004*(.002-split));
}
