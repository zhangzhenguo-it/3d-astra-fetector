varying vec2 q;
// Integrate emission through a volume above and below the midplane.
// Sample in polar angle along the geodesic. A path approaching b_crit
// naturally spends longer in the inner volume and forms multiple images.
vec3 envelope(Orbit ray,vec3 cam,vec3 tangent,float beam){
  float h=ray.b*cross(cam,tangent).z;
  float span=min(ray.end,6.28);
  float da=span/float(GAS_STEPS);
  vec3 sum=vec3(0.);
  for(int i=0;i<GAS_STEPS;i++){
    float a=(float(i)+.5)*da;
    float r=ray.b/max(.00001,geodesicQ(ray,a));
    if(r>57.||r<2.52)continue;
    vec3 p=cam*cos(a)+tangent*sin(a);
    float d=log(r/8.);
    float width=beam/max(r,3.);
    float flow=phaseTime*.143-d*1.68;
    vec2 xy=mat2(cos(flow),-sin(flow),sin(flow),cos(flow))*p.xy;
    vec3 loc=vec3(xy*2.46,d*3.7+p.z*3.84+.012*phaseTime);
    vec4 f=eddy(loc,width*8.);
    vec4 g=eddy(rotateField*loc*2.73+1.73*f.zxy,width*24.);
    float v=p.z+.137*f.w+.069*g.y;
    float thick=exp(-35.6*v*v);
    vec4 folds=eddy(rotateField*loc.zxy*6.1+g.xzy*1.34,focal>500.?width*63.:width*78.);
    float heat=1.15*f.x+.81*g.z+.72*g.w+.64*folds.x;
    float clumps=exp2(3.76*heat);
    float shell=exp(-abs(d)*1.91)*smoothstep(2.76,5.06,r)*(1.-smoothstep(28.,57.,r));
    float ds=min(6.,da*r*r/max(.05,ray.b));
    vec3 color=redshifted(p,r,h,heat);
    vec3 smoke=mix(vec3(.029,.025,.091),vec3(.216,.045,.014),thick);
    vec3 source=smoke*.009+color*thick*.0063;
    float boundary=bell((abs(v)-.314-.108*f.y-.021*g.w)*24.);
    source+=vec3(.0031,.0075,.018)*boundary*sat(.39-g.x+folds.y);
    sum+=source*shell*clumps*ds;
  }
  return sum;
}

void main(){
  vec3 tangent;
  Orbit ray=trace(q,tangent);
  vec3 gas=vec3(0.);
  if(ray.inward&&ray.b<57.){
    gas=envelope(ray,equator*observerUnit,equator*tangent,observerR/focal);
  }
  gl_FragColor=vec4(gas,1.);
}
