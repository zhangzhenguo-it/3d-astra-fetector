// Offline volume integrator for steam and cloud particles. The RGBA atlas
// stores direct transmittance, upward scatter, core glow and optical depth.
#include <cmath>
#include <cstring>
#include <algorithm>
#include <vector>
#include <thread>
#include <stdio.h>
using namespace std;
constexpr int D=320, S=D*2;
using Pixels=vector<unsigned char>;
using Field=vector<float>;
float lattice[128*128*128];
float sat(float x){ return max(0.f,min(1.f,x)); }
float mixf(float x,float y,float a){ return x+(y-x)*a; }
float sm(float r){ r=sat(r);return r*r*(3-2*r); }
float randomAt(int x,int y,int z){return lattice[(x&127)+128*((y&127)+128*(z&127))];}
float noise(float x,float y,float z){
  int i=floorf(x),j=floorf(y),k=floorf(z);
  const float f=sm(x-i),g=sm(y-j),h=sm(z-k);
  return mixf(mixf(mixf(randomAt(i,j,k),randomAt(i+1,j,k),f),mixf(randomAt(i,j+1,k),randomAt(i+1,j+1,k),f),g),
              mixf(mixf(randomAt(i,j,k+1),randomAt(i+1,j,k+1),f),mixf(randomAt(i,j+1,k+1),randomAt(i+1,j+1,k+1),f),g),h);
}
float fbm(float x,float y,float z){
  float val=0,p=.53f;
  for(int i=0;i<7;i++){
    val+=p*noise(x,y,z);
    float a=x,b=y,c=z;
    x=(.82f*a+.57f*b)*2.14f+4.f;
    y=(.82f*b-.57f*a)*2.14f+7.f;
    z=c*2.14f+12.f;
    p*=.54f;
  }
  return val;
}
float den(int tile,float x,float y,float z){
  const float r=sqrtf(x*x+y*y+z*z);
  if(r>=.987f)return 0;
  const float u=2.8f*x+tile*11.24f,v=2.8f*y+tile*3.4f,w=2.8f*z+tile*7.4f;
  const float billow=noise(u*.92f,v*.92f,w*.92f);
  float f=fbm(u+.63f*noise(v,u,w),v+.68f*noise(w,u,v),w+.6f*noise(u,w,v));
  const float b=.62f-r+1.03f*(f-.533f)+.16f*(billow-.5f);
  return sm(b*(tile==3?3.8f:6.2f))*sm((.98f-r)*4.4f);
}
float sample(const Field& data,int x,int y,int z){
  return x<0||y<0||z<0||x>=D||y>=D||z>=D?1:data[(z*D+y)*D+x];
}
void bake(Pixels& buf,int t){
  const int M=D*D*D;
  Field rho(M),sun(M),sky(M);
  auto coord=[](int i){return (i+.5f)*2.f/D-1.f;};
  for(int z=D-1;z>=0;z--)for(int y=0;y<D;y++)for(int x=0;x<D;x++){
    int i=(z*D+y)*D+x;
    const float d=den(t,coord(x),coord(y),coord(z))*(t==3?14.f:36.f)/D;
    rho[i]=d;
    float l=sample(sun,x-1,y-1,z+1)*.7f+sample(sun,x-1,y-1,z)*.3f;
    sun[i]=l*expf(-d*.61f);
    sky[i]=sample(sky,x,y-1,z)*expf(-d*.35f);
  }
  for(int y=0;y<D;y++)for(int x=0;x<D;x++){
    float T=1,light=0,fill=0,depth=0;
    for(int z=0;z<D;z++){
      int i=(z*D+y)*D+x;
      if(rho[i]<=.00001f)continue;
      const float visible=T*(1-expf(-rho[i]));
      light+=visible*sun[i];fill+=visible*sky[i];depth+=visible*(1.f-float(z)/D);
      T-=visible;
    }
    int idx=4*((y+t/2*D)*S+x+t%2*D);
    const float f=255.f/max(1.f-T,.000001f);
    buf[idx]=roundf(light*f);buf[idx+1]=roundf(fill*f);buf[idx+2]=roundf(depth*f);buf[idx+3]=roundf((1.f-T)*255);
  }
}
int main(){
  unsigned int seed=72486;
  for(float &v:lattice){seed=seed*1664525+1013904223;v=(seed>>9)/8388607.f;}
  Pixels buf(S*S*4);
  thread a(bake,ref(buf),0),b(bake,ref(buf),1),c(bake,ref(buf),2);
  bake(buf,3);a.join();b.join();c.join();
  fwrite(buf.data(),1,buf.size(),stdout);
}
