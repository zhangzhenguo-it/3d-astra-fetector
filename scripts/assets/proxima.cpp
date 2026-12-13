// Original speculative *height* fields. No observational surface maps exist
// for either planet. The renderer supplies colour, light, ice, cloud and relief.
// Output is one equirectangular unsigned 8-bit scalar per grid point.
#include "rocky.hpp"
namespace {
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
