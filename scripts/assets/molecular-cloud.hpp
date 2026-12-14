// Diffuse material outside the STScI positioning reference. All distances
// below use its x,z,-y coordinate system. Keep this field separate so the
// four measured outlines, their depths and the summit anchors stay intact.
namespace molecular {
constexpr int nx=176,ny=160,nz=192;
constexpr V origin={-88,-109,-80};
inline float saturate(float f){return clamp(f,0.f,1.f);}
inline float ramp(float a,float b,float x){
  float t=saturate((x-a)/(b-a));
  return t*t*(3-2*t);
}
inline float join(float a,float b,float k){
  float h=max(k-abs(a-b),0.f);
  return min(a,b)-h*h*(.25f/k);
}
float hash3(int x,int y,int z){
  uint32_t h=uint32_t(x)*0x8da6b343u+uint32_t(y)*0xd8163841u+uint32_t(z)*0xcb1ab31fu;
  h=(h^(h>>16))*0x7feb352du;
  h=(h^(h>>15))*0x846ca68bu;
  return float((h^(h>>16))>>8)/8388608.f-1;
}
float noise(V p){
  int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);
  auto blend=[](float a,float b,float w){return a+(b-a)*w;};
  float u=ramp(0,1,p.x-x),v=ramp(0,1,p.y-y),w=ramp(0,1,p.z-z);
  auto row=[&](int j,int k){return blend(hash3(x,j,k),hash3(x+1,j,k),u);};
  auto plane=[&](int k){return blend(row(y,k),row(y+1,k),v);};
  return blend(plane(z),plane(z+1),w);
}
// A branch follows the wind shadow of each head. Cross-sections flare
// into the bank downstream. The bends, grooves and skirts stay fixed
// in world space when the camera orbits across the sightline.
struct Spur { V top,foot; float tip,width,splay; };
constexpr Spur spurs[]={
  {{-12,14,-16},{-15,-27,-20},3.4,13.9,.83},
  {{ -3, 4,-15},{ -6,-35,-21},1.8,10.6,1.15},
  {{-17,11,-17},{-24,-26,-21},1.2, 4.9,1.37},
  {{-14,10,  1},{-13,-24,  3},4.5,14.2,.85},
  {{ -5, 7,  4},{ -9,-27,  5},4.2,10.4,.72},
  {{ -1, 4,  3},{ -3,-24,  4},1.7, 8.3,.59},
  {{-19, 6,  1},{-24,-30,  7}, .9, 4.3,1.19},
  {{  5,11, 22},{  2,-30, 28},2.7,12.4,1.14},
  {{  7, 4, 23},{ 12,-35, 32},1.2,10.2,1.11},
  {{ -1, 0, 23},{ -8,-32, 26},2.4, 9.4,.98},
  {{ 17,15, 54},{ 11,-34, 68},1.34, 9.1,.87},
  {{ 18,10, 57},{ 16,-27, 66},1.46, 3.4,1.24},
  // Filaments below the edge-on lip of pillar 3. Keep them at the
  // depth of that lip, well in front of the adjacent central pillar.
  {{ 13,14, 53},{  4,-21, 57},.82, 3.2,.72},
  {{ 11,14, 53},{  7,-17, 62},.94, 1.8,.85},
  {{9.5,14, 54},{  5, -7, 62},.69, 1.2,.72},
  {{ 15,16, 52},{ 12,-20, 67},.81, 2.1,.93},
  {{ 14,12, 55},{ 13, -7, 64},.44, 1.1,.65},
  // The second sunlit rampart crossing the lower part of the HST field.
  {{-16,-7,39},{-28,-52,43},1.4, 9.4,1.34},
  {{-13,-14,41},{-14,-57,56},3.8,18.4,.73},
  {{ -2,-14,46},{ -8,-60,57},6.7,21.9,.84},
  {{  6,-16,45},{  8,-46,45},4.8,12.5,1.22},
  {{ 28,-15,11},{ 16,-65,20}, .9, 6.6,.83},
  {{-41,-12,-28},{-46,-42,-20},1.8,11.5,.83},
  {{-48,-6,-29},{-57,-41,-31},1.1,6.6,.98},
  {{ 43,-23,28},{ 36,-68,38},1.8,14.7,1.07},
  {{ 39,-14,-46},{ 35,-59,-53},2.2,14.3,.92},
  {{-23, -9,-48},{-33,-52,-43}, .8,11.4,.69}
};
float material(V p){
  V u=p*.038f;
  V bend={noise(u),noise(u+V{4,2,-8}),noise(u+V{-9,4,3})};
  float weight=.28f+.82f*ramp(11,-35,p.y);
  V q=p+bend*(5.3f*weight);
  V v=q*.117f;
  V curl={noise(v+V{-3,9,1}),noise(v+V{2,-5,6}),noise(v)};
  q=q+curl*(2.72f*weight);
  float ridges=abs(noise({q.x*.22f,q.y*.105f,q.z*.26f}));
  float grain=noise(q*.449f+curl*.34f);
  // Erode the bank into an amphitheatre. There is no geometric floor,
  // hard crop plane or physical connection between the four tips.
  float slope=.0068f*(q.x-.21f*q.z)*(q.x-.21f*q.z)+.005f*q.z*q.z;
  float d=q.y+29+slope+10*noise(q*.048f)+3.8f*curl.x;
  d=-join(-d,83+q.y-.5f*slope+6.f*curl.z,11);
  for(const auto& s:spurs){
    float span=s.top.y-s.foot.y;
    float f=saturate((s.top.y-q.y)/span);
    V r=q-(s.top+(s.foot-s.top)*f);
    r.z/=s.splay;
    float width=s.tip+(s.width-s.tip)*f*(.74f+.26f*f);
    float radius=r.length()-width;
    d=join(d,radius,.96f+.27f*width);
  }
  return d+(1.21f*(ridges-.29f)+.68f*grain)*(.81f+weight);
}
int index(int x,int y,int z){return x+nx*(y+ny*z);}
vector<uint8_t> build(){
  const int count=nx*ny*nz;
  vector<float> field(count);
  vector<uint8_t> data(count*2);
  for(int z=0;z<nz;z++)for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
    V p=origin+V{x+.5f,y+.5f,z+.5f};
    float d=material(p);
    // Dissolve into wisps well before the texture boundary.
    float bound=min({p.x+88,88-p.x,p.y+109,51-p.y,p.z+80,112-p.z});
    float feather=1-ramp(0,24,bound);
    field[index(x,y,z)]=-join(-d,bound-13.f-4.f*noise(p*.118f)*feather,5.f);
  }
  auto sample=[&](V p){
    int x=int(floorf(p.x)),y=int(floorf(p.y)),z=int(floorf(p.z));
    if(x<0||x>=nx-1||y<0||y>=ny-1||z<0||z>=nz-1)return 28.f;
    float a=p.x-x,b=p.y-y,c=p.z-z;
    const float *f=field.data()+index(x,y,z);
    auto plane=[&](int n){
      return (1-b)*((1-a)*f[n]+a*f[n+1])+b*((1-a)*f[n+nx]+a*f[n+nx+1]);
    };
    return (1-c)*plane(0)+c*plane(nx*ny);
  };
  unsigned mass=0;
  for(int z=0;z<nz;z++)for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
    int i=index(x,y,z);
    float d=field[i];
    mass+=d<0;
    data[i*2]=lroundf(clamp(88+7.5f*d,0.f,255.f));
    if(d< -9.5f||d>10.f)continue;
    V p={float(x),float(y),float(z)},dir=(V{29,168,-3}-origin-p).unit();
    float visible=1,incidence=0;
    for(float r:{1.3f,2.7f,5.f,9.f,16.f,28.f,46.f,65.f,86.f}){
      V q=p+dir*r;
      float a=sample(q);
      if(r<=5)incidence+=clamp((a-d)/r,-1.f,1.f)/3;
      // Include shadows cast by the high-resolution clouds onto the bank.
      float b=::sample((q+origin-low)*resolution-V{.5,.5,.5})/resolution;
      visible=min(visible,clamp(.56f+2.9f*(min(a,b)-max(d,0.f))/(r+1.2f),0.f,1.f));
    }
    data[i*2+1]=lroundf(255*(.093f+.907f*visible)*clamp(.25f+.74f*incidence,.04f,1.f));
  }
  printf("Molecular bank: %d interior cells\n",mass);
  return data;
}
}
