// Original speculative *height* fields. No observational surface maps exist
// for either planet. The renderer supplies colour, light, ice, cloud and relief.
// Output is one equirectangular unsigned 8-bit scalar per grid point.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <vector>
#include <thread>
#include <random>
using namespace std;
namespace {
constexpr int W=4096,H=W/2,n=128;
constexpr double pi=3.141592653589793;
struct V{
  double x,y,z;
  V operator+(V a) const{return {x+a.x,y+a.y,z+a.z};}
  V operator*(double k)const{return {x*k,y*k,z*k};}
  double dot(V a)const{return x*a.x+y*a.y+z*a.z;}
};
double lattice[n*n*n];
vector<double> relief(W*H);
vector<V> sphere(W*H);
double sq(double f){return f*f;}
double edge(double x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
double lerp(double x,double y,double a){return x+a*(y-x);}
double field(V p){
  int i=int(floor(p.x)),j=int(floor(p.y)),k=int(floor(p.z));
  auto s=[](int i,int j,int k){return lattice[(i&127)+128*(j&127)+16384*(k&127)];};
  double a=edge(p.x-i),b=edge(p.y-j),c=edge(p.z-k);
  auto layer=[&](int z){
    return lerp(lerp(s(i,j,z),s(i+1,j,z),a),lerp(s(i,j+1,z),s(i+1,j+1,z),a),b);
  };
  return lerp(layer(k),layer(k+1),c);
}
double terrain(V p,int oct,double gain=.511){
  double amp=.63,v=0;
  for(int i=0;i<oct;++i){
    v+=field(p)*amp;
    p={1.51*p.z-1.35*p.y+23.577,2.043*p.x-7.448,1.35*p.z+1.51*p.y-18.75};
    amp*=gain;
  }
  return v;
}
double highlands(V p,bool b){
  V w={terrain(p*3.94,6),terrain(p*4.63,5),terrain(p*4.15,6)};
  V v=p+w*(b?.215:.167);
  double plate=terrain(v*(b?2.93:3.16),8,.55);
  double billow=terrain(v*8.03,7,.603);
  double shear=terrain(p*32.+w*3.69,6,.64);
  double seam=abs(terrain(v*6.2+w*.48,8,.576));
  double mountain=pow(1.-min(1.,seam),5.)*(.67+.37*billow+.28*shear);
  double rough=terrain(p*84.,5,.61);
  if(b){
    double rift=abs(terrain(p*4.72+w*.31,8,.524));
    double fracture=.047*exp(-rift*110.)+.032*exp(-rift*26.);
    return .492+.396*plate+.095*billow+.034*shear+.03*rough+
      mountain*.248*edge(plate*4.+.54)-fracture;
  }
  double flow=terrain(v*3.54,6);
  double channel=.039*exp(-75.*abs(flow-.086));
  return .435+.217*plate+.084*billow+.035*shear+.033*rough+
      .152*mountain*edge(plate*3.+.65)-channel;
}
void impact(mt19937 &engine,double r){
  auto u=[&](){return engine()/4294967296.;};
  double lat=asin(u()*2-1),lon=u()*pi*2,turn=u()*19;
  V c={cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon)};
  V along={-sin(lon),0,cos(lon)},across={-sin(lat)*cos(lon),cos(lat),-sin(lat)*sin(lon)};
  int x0=int(lon*W/(2*pi)),y0=int((.5-lat/pi)*H);
  double height=(.096+.097*u())*min(1.,pow(r*84.,.47));
  double extent=2.2*r,limit=cos(extent),slope=1./(2.*(1.-cos(r)));
  int dy=2+int(extent*H/pi),dx=abs(lat)+extent>=pi*.5?W/2:
    min(W/2,2+int(asin(min(1.,sin(extent)/cos(lat)))*W/(2*pi)));
  for(int y=max(0,y0-dy);y<=min(H-1,y0+dy);y++){
    for(int x=x0-dx;x<x0+dx;x++){
      auto idx=y*W+(x&(W-1));
      auto p=sphere[idx];
      double cosine=p.dot(c);
      if(cosine<limit)continue;
      double theta=atan2(across.dot(p),along.dot(p));
      double grains=field(p*(10./r));
      double z=sqrt(max(0.,(1.-cosine)*slope))*(1.+.019*grains+
        .022*sin(5.*theta+turn)+.021*cos(3.*theta-turn));
      double floor=-.8*(1.-edge((z-.55)*2.15));
      double rim=exp(-sq((z-.985)*9.))*(.634+.184*grains);
      double peak=r>.016?.482*exp(-sq(z*6.3))*(1.+grains*.284):.0;
      double ray=pow(abs(sin(21.*theta+turn+.25*grains+z)),8.);
      double outer=edge((z-1.)*8.)*exp(-(z-1.)*4.2)*(.21+.236*ray+.083*grains);
      relief[idx]+=height*(floor+rim+peak+outer);
    }
  }
}
// Small lit globes for the chapter picker, sampled from the same terrain.
void icon(bool b,FILE* output){
  const V key={b?.73:-.73,.334,.596};
  constexpr int size=128;
  for(int j=0;j<size;++j)for(int i=0;i<size;++i){
    double x=(i+.5)/64.-1,y=1-(j+.5)/64.,r2=x*x+y*y;
    if(r2>=1){fwrite("\0\0\0\0",1,4,output);continue;}
    double z=sqrt(1.-r2);
    V p={x,y,z};
    int u=int(atan2(z,x)*W/(2*pi)),v=int((.5-asin(y)/pi)*H);
    auto h=[&](int a,int c){return relief[(v+c)*W+u+a];};
    double stone=h(0,0),sun=p.dot(key);
    double normal=clamp(sun+(h(-2,0)-h(2,0))*(b?1.:-1.)*3.8+(h(0,-2)-h(0,2))*1.6,0.,1.);
    double ice=edge((.69*stone+.48*abs(y)-.371)*10.);
    double cloud=.67*edge((terrain(p*9.,7)+.17)*2.);
    V color=b?V{.19,.284,.382}+V{.633,.674,.67}*max(ice,cloud):
      V{1.45,.947,.711}*clamp(.06+stone*1.39,0.,1.);
    double intensity=.04+.09*max(0.,sun)+normal*edge((sun+.05)*12.);
    V lit=color*intensity+(b?V{.044,.177,.365}:V{.125,.062,.033})*pow(1.-z,2.);
    for(double c:{lit.x,lit.y,lit.z})putc(int(255.*sqrt(clamp(c,.0,1.))+.5),output);
    putc(255,output);
  }
}
}
int main(int count,char**args){
  bool b=count>1&&args[1][0]=='b';
  mt19937 engine(b?1271:901);
  for(double &v:lattice)v=engine()/2147483648.-1.;
  vector<thread> pool;
  for(int k=0;k<8;k++)pool.emplace_back([=]{
    for(int y=k;y<H;y+=8){
      double lat=pi*(.5-(y+.5)/H);
      for(int x=0;x<W;x++){
        double lon=(x+.5)*2*pi/W;
        V p={cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon)};
        sphere[y*W+x]=p;
        relief[y*W+x]=highlands(p,b);
      }
    }
  });
  for(auto &t:pool)t.join();
  if(!b)for(int i=0;i<110000;i++){
    double r=.247*pow(1.+i*.516,-.47);
    impact(engine,r);
  }
  if(count>2){
    FILE* out=fopen(args[2],"wb");
    if(!out)return 1;
    icon(b,out);fclose(out);
  }
  for(double value:relief)putchar(int(.5+255.*clamp(value,.0,1.)));
}
