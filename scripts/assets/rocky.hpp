// Shared spherical terrain sampler and impact relief for the exoplanets.
#pragma once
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
}
