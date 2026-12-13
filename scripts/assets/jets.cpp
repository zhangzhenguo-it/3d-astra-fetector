// Tileable tracers for the gas giant. Three scalars with different lifetimes
// ride the curl of a periodic stream function. No illumination is baked in.
// c++ -std=c++17 -O3 scripts/assets/jets.cpp -o .work/jets
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <thread>
#include <vector>
using namespace std;
constexpr int N=2048;
constexpr float pi=3.14159265359f;
struct XY{
  float x,y;
  XY operator+(XY b)const{return {x+b.x,y+b.y};}
  XY operator*(float s)const{return {x*s,y*s};}
};
static inline float grid(int x,int y,int maskx,int masky,uint32_t seed){
  uint32_t n=(x&maskx)*0x8da6b343u^(y&masky)*0xd8163841u^seed;
  n=(n^(n>>16))*0x7feb352du;
  n=(n^(n>>15))*0x846ca68bu;
  return (n^(n>>16))*4.656612873077392578e-10f-1.f;
}
float f(float x){return x*x*x*(10.f+x*(-15.f+x*6.f));}
float df(float x){return 30.f*x*x*(1.f-x)*(1.f-x);}
float mixf(float a,float b,float t){return a+t*(b-a);}
float field(XY p,int nx,int ny,int seed,XY *grad=nullptr){
  float u=p.x*(float(nx)/N), v=p.y*(float(ny)/N);
  int x=int(floorf(u)),y=int(floorf(v));
  float dx=u-x,dy=v-y,tx=f(dx),ty=f(dy);
  const auto g=[&](int i,int j){return grid(x+i,y+j,nx-1,ny-1,seed);};
  float a=g(0,0),b=g(1,0),c=g(0,1),d=g(1,1);
  float lo=mixf(a,b,tx),hi=mixf(c,d,tx);
  if(grad)*grad={df(dy)*(hi-lo),-df(dx)*mixf(b-a,d-c,ty)};
  return mixf(lo,hi,ty);
}
template<class Fn>void eachRow(Fn fn){
  vector<thread> workers;
  unsigned m=min(12u,max(1u,thread::hardware_concurrency()));
  for(unsigned k=0;k<m;k++)workers.emplace_back([&,k]{for(int y=int(k);y<N;y+=m)fn(y);});
  for(auto&t:workers)t.join();
}
static XY wind[N*N];
static uint8_t tracer[N*N*3];
XY velocity(XY p){
  int x=int(floorf(p.x)),y=int(floorf(p.y));
  float dx=p.x-x,dy=p.y-y;
  auto g=[&](int i,int j){return wind[((y+j)&(N-1))*N+((x+i)&(N-1))];};
  return (g(0,0)*(1-dx)+g(1,0)*dx)*(1-dy)+(g(0,1)*(1-dx)+g(1,1)*dx)*dy;
}
int main(){
  eachRow([](int y){
    float v=y*2*pi/N;
    for(int x=0;x<N;x++){
      XY p{float(x),float(y)},d;
      // Sum the curls of periodic stream functions at different wavelengths.
      float u=x*2*pi/N;
      XY w={.36f*sinf(7*v+.61f*sinf(4*v))+.17f*cosf(16*v)+.12f*sinf(37*v),.11f*cosf(13*u)};
      float scale=.85f;
      for(int k=8;k<=256;k*=2){
        field(p,k,k,73*k,&d);
        w=w+d*scale;
        // Integer rotations preserve both periods and break the grid axes.
        field({p.x-p.y,p.x+p.y},k,k,157*k,&d);
        w=w+XY{d.x+d.y,d.y-d.x}*(scale*.49f);
        scale*=.69f;
      }
      wind[y*N+x]=w;
    }
  });
  eachRow([](int y){
    for(int x=0;x<N;x++){
      XY p{float(x),float(y)};
      float dye=0,thick=0,high=0;
      // Midpoint backtracing. Inject fresh eddies at smaller scales with
      // shorter lifetimes. Older layers stretch into long folded filaments.
      for(int k=1;k<=58;k++){
        XY w=velocity(p);
        p=p+velocity(p+w*(-.815f))*(-1.63f);
        if(k==4)high+=field(p,512,512,711)*.49f;
        if(k==8){
          dye+=field(p,256,256,337)*.27f;
          high+=field({p.x+p.y,p.x-p.y},128,128,105)*.57f;
        }
        if(k==14){
          dye+=field(p,128,256,917)*.41f;
          high+=field(p,64,128,133)*.58f;
        }
        if(k==23){
          thick+=field(p,64,64,946)*.53f;
          high+=field(p,32,32,589)*.49f;
          dye+=field(p,32,128,99)*.56f;
        }
        if(k==37){
          dye+=field(p,32,32,76)*.61f;
          thick+=field(p,16,32,242)*.76f;
        }
        if(k==58){
          dye+=field(p,16,32,759)*.40f;
          thick+=field(p,8,16,225)*.55f;
        }
      }
      auto pack=[](float v){return uint8_t(clamp(128.f+104.f*v,0.f,255.f));};
      auto pixel=tracer+3*(y*N+x);
      pixel[0]=pack(dye);pixel[1]=pack(thick);pixel[2]=pack(high);
    }
  });
  return fwrite(tracer,1,sizeof(tracer),stdout)==sizeof(tracer)?0:1;
}
