// Bake the STScI positioning reference, in its original units, into
// signed distance and exposure to NGC 6611. No base or print supports.
// Rebuild through eagle.mjs. Only the compact volume goes to the browser.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <stdexcept>
#include <vector>
using namespace std;

struct V {
  float x,y,z;
  V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
  V operator*(float f) const {return {x*f,y*f,z*f};}
  float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
  V cross(V b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  float length() const {return sqrtf(dot(*this));}
  V unit() const {return *this*(1/max(1e-9f,length()));}
};
constexpr int W=208,H=320,D=384,N=W*H*D;
constexpr V low={-26,-31,-30};
constexpr float resolution=4;
int offset(int x,int y,int z){return x+W*(y+H*z);}
vector<float> sd(N,24);
vector<uint8_t> parity(N);

// Near the ridges retain sub-voxel detail from all 737,170 facets.
// A half-open triangle test counts each ray crossing only once.
float edge2(V a,V p){V v=p-a*clamp(a.dot(p)/max(a.dot(a),1e-15f),0.f,1.f);return v.dot(v);}
void triangle(V a,V b,V c){
  V ab=b-a,bc=c-b,ca=a-c,n=ab.cross(c-a);
  V i=n.cross(ab),j=n.cross(bc),k=n.cross(ca);
  if(n.x!=0){
    const int by=ceil(min({a.y,b.y,c.y})),ey=floor(max({a.y,b.y,c.y}));
    const int bz=ceil(min({a.z,b.z,c.z})),ez=floor(max({a.z,b.z,c.z}));
    auto left=[](V v,V d){
      const double e=double(v.y)*d.z-double(v.z)*d.y;
      return e>0||(e==0&&(v.z>0||(v.z==0&&v.y<0)));
    };
    const float dir=n.x>0?1:-1;
    for(int z=bz;z<=ez;z++)for(int y=by;y<=ey;y++){
      V p{0,float(y),float(z)};
      if(left(ab*dir,p-a)&&left(bc*dir,p-b)&&left(ca*dir,p-c)){
        int x=ceil(n.dot(a-p)/n.x);
        if(x>0&&x<W)parity[offset(x,y,z)]^=1;
      }
    }
  }
  n=n.unit();
  if(n.dot(n)<.5f)return;
  int bx=ceil(min({a.x,b.x,c.x})-1.3f),ex=floor(max({a.x,b.x,c.x})+1.3f);
  int by=ceil(min({a.y,b.y,c.y})-1.3f),ey=floor(max({a.y,b.y,c.y})+1.3f);
  int bz=ceil(min({a.z,b.z,c.z})-1.3f),ez=floor(max({a.z,b.z,c.z})+1.3f);
  if(bx<0||by<0||bz<0||ex>=W||ey>=H||ez>=D)throw runtime_error("Geometry outside volume");
  for(int z=bz;z<=ez;z++)for(int y=by;y<=ey;y++)for(int x=bx;x<=ex;x++){
    V p{float(x),float(y),float(z)};
    float d=abs(n.dot(p-a)),&s=sd[offset(x,y,z)];
    if(d>=min(s,1.31f))continue;
    if(i.dot(p-a)<0||j.dot(p-b)<0||k.dot(p-c)<0)d=sqrtf(min({edge2(ab,p-a),edge2(bc,p-b),edge2(ca,p-c)}));
    s=min(s,d);
  }
}
// Extend the narrow band for empty-space skipping. A symmetric stencil
// keeps the four pieces disconnected even in the narrowest clefts.
void sweep(int direction){
  vector<pair<int,float>> steps;
  for(int z=-1;z<=0;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    int d=offset(x,y,z);
    if(d<0)steps.emplace_back(d*direction,sqrtf(x*x+y*y+z*z));
  }
  for(int r=W*H+W+1;r<N-W*H-W-1;r++){
    int p=direction>0?r:N-1-r;
    float s=sd[p];
    if(s<1.25f)continue;
    for(auto [d,l]:steps)s=min(s,sd[p+d]+l);
    sd[p]=s;
  }
}
float sample(V p){
  int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);
  if(x<0||x>=W-1||y<0||y>=H-1||z<0||z>=D-1)return 24;
  auto f=&sd[offset(x,y,z)];
  auto plane=[&](int i){
    return (1-p.y+y)*((1-p.x+x)*f[i]+(p.x-x)*f[i+1])+
      (p.y-y)*((1-p.x+x)*f[i+W]+(p.x-x)*f[i+1+W]);
  };
  return (1-p.z+z)*plane(0)+(p.z-z)*plane(W*H);
}
float exposure(V p,float d){
  // A finite cluster casts soft shadows. The concave underside of a
  // finger and the strongly irradiated scalp need different emissivities.
  V toCluster=((V{29,168,-3}-low)*resolution-p).unit();
  float visible=1,cosine=0;
  for(float r:{2.f,5.f,10.f,18.f,29.f,45.f,67.f,90.f,118.f,155.f,204.f}){
    float s=sample(p+toCluster*r);
    if(r<=10)cosine+=clamp((s-d)/r,-1.f,1.f)/3;
    visible=min(visible,clamp(.56f+3.65f*(s-max(0.f,d))/(r+4),0.f,1.f));
  }
  return (.085f+.915f*visible)*clamp(.29f+.74f*cosine,.035f,1.f);
}
#include "molecular-cloud.hpp"

int main(int argc,char **argv){
  if(argc!=3)throw runtime_error("Usage: pillars positioning.stl volume.raw");
  ifstream input(argv[1],ios::binary);
  input.seekg(80);
  uint32_t count=0;
  input.read((char*)&count,4);
  if(count!=737170)throw runtime_error("Expected STScI all four pillars, no base");
  for(unsigned i=0;i<count;i++){
    V face[4];
    input.read((char*)face,48);
    input.ignore(2);
    auto voxel=[](V p){return (V{p.x,p.z,-p.y}-low)*resolution-V{.5,.5,.5};};
    triangle(voxel(face[1]),voxel(face[2]),voxel(face[3]));
  }
  sweep(1);sweep(-1);
  unsigned odd=0,inside=0;
  for(int i=0;i<N;i+=W){
    bool inverted=false;
    for(int j=i;j<i+W;j++){
      inverted^=parity[j];
      if(inverted){sd[j]=-sd[j];inside++;}
    }
    odd+=inverted;
  }
  printf("%d facets, %d interior cells, %d open rows\n",count,inside,odd);
  if(odd>3)throw runtime_error("Check mesh parity");
  vector<uint8_t> data(2*N);
  for(int z=0;z<D;z++)for(int y=0;y<H;y++)for(int x=0;x<W;x++){
    const int p=offset(x,y,z);
    const float d=sd[p];
    data[2*p]=lround(clamp(104.f+7.f*d,0.f,255.f));
    if(d>-10&&d<19)data[2*p+1]=lround(255*exposure({float(x),float(y),float(z)},d));
  }
  ofstream out(argv[2],ios::binary);
  out.write((char*)data.data(),data.size());
  auto bank=molecular::build();
  out.write((char*)bank.data(),bank.size());
  if(!out)throw runtime_error("Cannot write volume");
}
