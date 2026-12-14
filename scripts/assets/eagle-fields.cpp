// Recover separate optical coefficients from the ESO and Hubble fields.
// Input is an 8-bit RGB raster on stdin. Output is RGBA data, with +Y up.
// These are relative transfer functions, not calibrated line fluxes.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <stdexcept>
#include <vector>
using namespace std;

namespace {
constexpr int sizeXY=2048,area=sizeXY*sizeXY;
float sat(float f){return clamp(f,0.f,1.f);}
float ramp(float a,float b,float v){
  float t=sat((v-a)/(b-a));
  return t*t*(3-2*t);
}
int at(int x,int y){
  return clamp(x,0,sizeXY-1)+sizeXY*clamp(y,0,sizeXY-1);
}
struct Flux{
  float r,g,b;
  Flux operator+(Flux p) const {return {r+p.r,g+p.g,b+p.b};}
  Flux operator-(Flux p) const {return {r-p.r,g-p.g,b-p.b};}
  Flux operator*(float k) const {return {r*k,g*k,b*k};}
  float level() const {return .3f*r+.53f*g+.17f*b;}
};
using Field=vector<Flux>;

// A point source exceeds its background on *both* sides in every
// direction. Preserve bright narrow fronts by testing along the ridge.
Field diffuse(Field a,bool wide){
  Field b(area);
  for(int r:{1,2,4,8,15}){
    const int d=max(1,int(roundf(r*.7071f)));
    const int dirs[]={r,r*sizeXY,d*(sizeXY+1),d*(sizeXY-1)};
    const int reach=r+1;
    b=a;
    for(int y=reach;y<sizeXY-reach;y++)for(int x=reach;x<sizeXY-reach;x++){
      int i=x+sizeXY*y;
      auto p=a[i];
      float signal=p.level();
      if(signal<.09f)continue;
      float strongest=0;
      Flux sky{};
      for(int j:dirs){
        auto left=a[i-j],right=a[i+j];
        float l=left.level(),h=right.level();
        strongest=max(strongest,min(l,h)+.32f*abs(l-h));
        sky=sky+(left+right);
      }
      float cut=(.009f+.0024f*r)*(wide?1.f:2.f);
      float mask=ramp(cut,cut*3.4f,signal-strongest);
      b[i]=p+(sky*(1.f/8)-p)*mask;
    }
    a.swap(b);
  }
  return a;
}
// Two separable running boxes give a tent kernel. Filter only the
// slowly varying component; subtract it to recover absorbing veins.
Field veil(const Field &in,int r){
  Field a=in,b(area);
  for(int pass=0;pass<4;pass++){
    for(int y=0;y<sizeXY;y++){
      auto idx=[&](int x){return (pass&1)?at(y,x):at(x,y);};
      Flux total{};
      for(int x=-r;x<=r;x++)total=total+a[idx(x)];
      for(int x=0;x<sizeXY;x++){
        b[idx(x)]=total*(1.f/(2*r+1));
        total=total+(a[idx(x+r+1)]-a[idx(x-r)]);
      }
    }
    a.swap(b);
  }
  return a;
}
}

int main(int argc,char **argv){
  if(argc!=2)throw runtime_error("Expected wfi or hst");
  bool wide=argv[1][0]=='w';
  int width=wide?4000:3835,height=4000;
  vector<uint8_t> raw(3*width*height);
  if(fread(raw.data(),1,raw.size(),stdin)!=raw.size())throw runtime_error("Source raster incomplete");
  auto source=[&](float x,float y){
    int i=3*(clamp(int(x),0,width-1)+width*clamp(int(y),0,height-1));
    return Flux{float(raw[i]),float(raw[i+1]),float(raw[i+2])};
  };
  Field a(area);
  for(int y=0;y<sizeXY;y++)for(int x=0;x<sizeXY;x++){
    float i=(x+.5f)*width/sizeXY,j=height-(y+.5f)*height/sizeXY;
    Flux sum=source(i-.48f,j-.48f)+source(i+.48f,j-.48f)+source(i-.48f,j+.48f)+source(i+.48f,j+.48f);
    a[at(x,y)]=sum*(1.f/1020);
  }
  a=diffuse(std::move(a),wide);
  auto small=veil(a,4),mid=veil(a,19),large=veil(a,82);
  vector<uint8_t> data(4*area);
  for(int y=0;y<sizeXY;y++)for(int x=0;x<sizeXY;x++){
    int i=at(x,y);
    Flux p=a[i];
    float u=(x+.5f)/sizeXY,v=(y+.5f)/sizeXY;
    float L=p.level(),f=L-small[i].level(),m=L-mid[i].level(),b=L-large[i].level();
    auto store=[&](int c,float value){data[i*4+c]=lroundf(255*sat(value));};
    if(wide){
      float dx=u*1280-606,dy=v*1280-456;
      // Reconstruct the unocculted gas behind the four independent clouds.
      float r=1.32f*(dx*.819152f-dy*.573576f);
      float h=.86f*(dx*.573576f+dy*.819152f);
      float cavity=1-ramp(38,96,sqrtf(r*r+h*h));
      p=p+(large[i]-p)*cavity;
      // Disentangle the darker lanes from the light produced behind them.
      float loss=sat((-.49f*m-.95f*b-.31f*f)/(.16f+large[i].level()))*(1-cavity);
      float mask=ramp(0,.083f,min({u,v,1-u,1-v}));
      store(0,mask*max(0.f,p.r-.04f)*(1+.56f*loss));
      store(1,mask*max(0.f,p.b*.38f+p.g*.62f-.042f)*(1+.75f*loss));
      store(2,mask*loss);
      store(3,.5f+mask*(1-cavity)*(f*2.4f+m*1.17f+.49f*b));
    }else{
      // Column brightness, warm/cool balance, exposed front, fine folds.
      float chroma=p.r-p.b;
      float edge=ramp(.32f,.94f,L+.48f*chroma)*ramp(-.12f,.11f,chroma+.4f*f);
      store(0,L);
      store(1,.5f+chroma*1.08f);
      store(2,edge);
      store(3,.5f+f*2.5f+.85f*m+.31f*b);
    }
  }
  if(fwrite(data.data(),1,data.size(),stdout)!=data.size())throw runtime_error("Output incomplete");
}
