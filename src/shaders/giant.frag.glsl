varying vec3 local;
varying vec3 pos;

void main(){
  vec3 n=normalize(local);
  vec3 view=normalize(-pos);
  float mu=clamp(dot(n,toStar*view),0.,1.);
  vec3 p=transport(n);
  vec2 large=texture(field,p).rg;
  float core=cell(large);
  float t=days*.012;
  vec3 offset=vec3(t*.5,-t,t*.37);
  vec3 advection=n*(.093*core+.023*mode);
  vec3 w=p.yzx*2.85+days*.009;
  vec2 stream=texture(field,p*.412+offset-advection*.13).ba-.5;
  vec3 curl=vec3(stream.y,stream.x,-stream.y+stream.x);
  vec2 roll=texture(field,w+.107*curl).rg;
  float plume=cell(roll);
  // Expanding bright granules fracture on the top of each broad swell.
  // Perturb all three coordinates so there is no longitude seam.
  vec3 q=p+curl*.022+advection*.076;
  vec2 eddy=texture(field,q*1.127+offset*.81).ba-.5;
  vec3 fold=q+.006*vec3(eddy,eddy.y-eddy.x);
  vec2 fine=texture(field,fold.zxy*12.1-offset).rg;
  vec2 ash=texture(field,fold*4.57+offset*1.07).ba-.5;
  vec2 lace=texture(field,fold.yzx*16.79-offset*1.9).ba-.5;
  float veins=texture(field,fold*46.51+offset*3.2).a-.5;
  float filaments=.28*(stream.x+eddy.y)+.24*(ash.x+ash.y)+.22*(lace.x+lace.y)+.17*veins;
  float trench=1.-smoothstep(.044,.238,large.x+.097*stream.y+.084*eddy.x+.055*ash.y);
  float broad=.62*core+.38*plume;
  float granular=cell(fine);
  float hot=.25+.66*broad+.28*(granular-.52)+filaments-.21*trench;
  // Low grazing rays see the slopes of the displaced mesh. The coarse
  // normal is blended very lightly so individual triangles never shine.
  vec3 facet=normalize(cross(dFdx(pos),dFdy(pos)));
  float tilt=clamp(dot(facet,view)-mu,-.23,.23);
  hot=mix(.587,hot+tilt*.49,detail);
  float hearth=smoothstep(.0,.72,hot);
  float foam=smoothstep(.51,1.046,hot);
  vec3 ember=mix(vec3(.138,.012,.002),vec3(1.67,.414,.061),hearth);
  vec3 plasma=mix(ember,vec3(3.51,1.65,.602),foam);
  // Wavelength-dependent limb darkening and the weak, coherent variation
  // of the whole disc. Both the displacement and the flux are enhanced.
  vec3 limb=mix(vec3(.251,.138,.078),vec3(1.),pow(mu,.64));
  float wave=1.+mode*(.106+.06*broad);
  vec3 light=plasma*limb*wave;
  light+=vec3(.342,.063,.009)*exp(-mu*15.)*(.56+plume);
  gl_FragColor=vec4(light*power,1.);
}
