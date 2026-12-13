// Four original conjectural landscapes. R = elevation, G = geological
// province, B = ejecta / vents / beds / surface fractures respectively.
// The maps are scalar inputs to lighting, not photographs or baked shadows.
#include "rocky.hpp"
namespace {
using namespace std;
struct Deposit{double region,feature;};
vector<Deposit> layers(W*H);
double ridge(double a){return 1.-min(1.,abs(a));}
double oval(double d,double r,double w){return exp(-sq((d-r)/w));}
double radial(V p,V center){
  return sqrt(max(0.,2.*(1.-p.dot(center)*(1./sqrt(center.dot(center))))));
}
void surface(int idx,char id){
  // Three's spherical UVs run from -X through +Z. Keep the largest
  // structure on the prime hemisphere toured by the close camera.
  V p=sphere[idx];p.x=-p.x;
  V warp={terrain(p*4.9,5),terrain(p*5.73,6),terrain(p*5.19,5)};
  V map=p+warp*.116;
  double plate=terrain(map*3.15,8,.57);
  double mass=terrain(map*7.8,7,.59);
  double cut=terrain(p*17.7+warp*1.8,7,.57);
  double grit=terrain(p*112.,6,.626);
  double fault=terrain(map*5.71+warp*.29,7,.59);
  double peak=pow(ridge(fault),5.)*(.634+.56*cut+.33*grit);
  double h=.44,g=0,b=0;
  if(id=='d'){
    // A multi-ring basin, slumped terraces and broken rays of ejecta.
    double angle=atan2(p.y,p.x);
    double r=radial(p,{-.055,.067,1.})/.367;
    double z=r*(1.+.026*sin(angle*6.3+mass)+.063*cut+.022*grit);
    double ramp=edge((z-.62)*2.62);
    double ring=.18*oval(z,1.,.068)+.095*oval(z,1.27,.057)+.044*oval(z,.76,.046);
    double terraces=.016*sin(z*87.+mass*3.)*oval(z,.884,.159);
    double central=.195*oval(z,.17,.059)+.114*oval(z,.02,.086);
    double rays=pow(abs(sin(34.*angle+cut*1.6+r*.51)),10.);
    rays*=.6+.39*sin(angle*9.+grit)+.16*cut;
    b=clamp((.22+rays*1.57)*exp(-max(0.,z-1.)*1.9)*edge((z-.909)*6.)+ring*2.4,0.,1.);
    double lowland=edge((plate+.1)*3.04);
    g=clamp(.687*lowland+.158*mass+.22*b+.23*edge((z-.72)*3.),0.,1.);
    h=.442+(.19*plate+.09*mass+.055*cut+.132*peak)*(.28+.72*ramp)
      -.171*(1.-ramp)+ring+central+terraces+.031*grit;
  }else if(id=='b'){
    // Nested calderas cut into overlapping shield volcanoes. Only a
    // handful of narrow vents and the floor of the large pit emit light.
    double z=radial(p,{.082,-.023,1.})*(1.+.11*cut+.061*mass);
    double companion=radial(p,{-.32,.19,1.})*(1.+.12*cut);
    double shield=.348*exp(-z*3.2)+.22*exp(-companion*7.);
    double ledges=oval(z,.164,.013)+.61*oval(z,.124,.008)+.49*oval(companion,.067,.01);
    double bowl=1.-edge((z-.10)*16.);
    double flow=terrain(p*8.4+warp*.56+V{z*.62,-z,0},6,.537);
    double channel=abs(flow+.10*mass);
    double basalt=edge((.09-channel)*10.)*edge((.35-plate)*3.);
    double vents=exp(-channel*157.)*edge((.31-z)*5.)*(.73+.52*grit);
    double pools=oval(z,.095+.007*mass,.005)*.735+oval(z,.045,.076)*edge((grit+.061)*3.);
    b=clamp(.94*vents+pools+.42*oval(companion,.046,.008),0.,1.);
    g=clamp(.33+.57*plate+.38*peak+.235*mass+.165*cut-.376*basalt+.171*ledges,0.,1.);
    h=.384+.174*plate+.069*mass+.045*cut+.18*peak+.022*grit+shield+
      .078*ledges-.19*bowl-.115*(1.-edge((companion-.043)*40.))-.038*basalt;
  }else if(id=='c'){
    // Wind-cut mesas, receding layers of sediment and tributary canyons.
    double valley=p.y+.089*sin(p.x*6.5+mass*.51)+.168*p.x+.105*mass+.046*cut;
    double wall=abs(valley);
    double canyon=edge((wall-.022)*27.);
    double plateau=edge((plate+.146)*3.3);
    double stripes=sin((valley+.32*plate+.28*cut)*46.);
    double yardang=pow(ridge(terrain({p.x*17.+warp.x*2.,p.y*62.+mass*3.,p.z*37.},5)),4.);
    double tributary=exp(-abs(fault)*29.)*edge((.48-wall)*2.9);
    h=.236+.212*plateau+.127*mass+.106*canyon+.083*peak+.06*cut+.025*grit+
      .026*yardang+.009*stripes-.071*tributary-.095*oval(wall,.014,.026);
    double beds=sin(h*116.+2.*mass+grit);
    b=clamp(.44+.17*beds+.32*yardang+.129*stripes+.229*tributary,0.,1.);
    g=clamp(.166+.59*plateau+.278*peak+.238*mass+.17*cut+.29*(1.-canyon),0.,1.);
  }else{
    // Bright mineral flats and a branching network of dark fractures.
    double basin=radial(p,{-.122,.019,1.})+.105*mass+.052*cut;
    double flats=edge((.57-basin)*5.36)+.83*edge((-.017-plate)*5.8);
    double salt=min(1.,flats);
    double cracks=abs(terrain(p*6.75+warp*.27,7,.478));
    double fine=abs(terrain(p*25.2+warp*.67,5,.54));
    b=clamp(.91*exp(-cracks*102.)+.41*exp(-cracks*32.)+.39*exp(-fine*105.),0.,1.);
    h=.38+(.19*plate+.094*mass+.081*cut+.24*peak)*(.99-.806*salt)
      +.127*oval(basin,.552,.063)+.021*grit-.077*salt-.063*b;
    g=clamp(.083+.71*salt+.173*mass+.156*cut+.156*peak+.144*abs(p.y),0.,1.);
  }
  relief[idx]=h;
  layers[idx]={g,b};
}
void thumbnail(char id,FILE* out){
  constexpr int side=160;
  const V key={-.609,.431,.665};
  for(int y=0;y<side;y++)for(int x=0;x<side;x++){
    double u=(x+.5)*2./side-1,v=1.-(y+.5)*2./side;
    double a=u*u+v*v;
    if(a>=1.){fwrite("\0\0\0\0",1,4,out);continue;}
    double z=sqrt(1.-a);
    int i=int(atan2(z,-u)*W/(2*pi)),j=int((.5-asin(v)/pi)*H),k=j*W+i;
    double slope=2.81*(relief[k+3]-relief[k-3])+1.84*(relief[k+W*3]-relief[k-W*3]);
    double day=V{u,v,z}.dot(key),n=clamp(day+slope,-1.,1.);
    auto [g,b]=layers[k];
    double h=relief[k];
    V rock=id=='d'?V{.32,.249,.222}+V{.65,.585,.494}*(g+b):
           id=='b'?V{.214,.152,.141}+V{1.482,.602,.293}*g:
           id=='c'?V{.36,.176,.082}+V{.86,.68,.488}*(.4*g+.63*b):
                   (V{.103,.185,.277}+V{.65,.724,.811}*g)*(1.-.65*b);
    V color=rock*((.046+edge((day+.06)*12.)*max(.0,n))*(.51+h));
    if(id=='b')color=color+V{1.44,.318,.019}*b;
    if(id=='c')color=color+V{1.,.536,.213}*(.22*pow(1.-z,3.)+.13*edge(terrain({u*9,v*9,z*9},5)*3.));
    if(id=='e')color=color+V{.121,.44,.716}*(.51*pow(1.-z,3.));
    for(double q:{color.x,color.y,color.z})putc(int(255.*sqrt(clamp(q,.0,1.))+.5),out);
    putc(255,out);
  }
}
}
int main(int argc,char**argv){
  if(argc!=3)return 1;
  char id=argv[1][0];
  mt19937 engine(29013+id*257);
  for(double &v:lattice)v=engine()/2147483648.-1.;
  vector<thread> pool;
  for(int k=0;k<8;k++)pool.emplace_back([=]{
    for(int y=k;y<H;y+=8){
      double lat=pi*(.5-(y+.5)/H);
      for(int x=0;x<W;x++){
        double lon=(x+.5)*2*pi/W;
        sphere[y*W+x]={cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon)};
        surface(y*W+x,id);
      }
    }
  });
  for(auto &t:pool)t.join();
  const int count=id=='d'?137000:id=='b'?37900:id=='c'?14400:76800;
  for(int i=0;i<count;i++){
    double radius=(id=='d'?.136:id=='e'?.105:.068)*pow(1.+i*.231,-.475);
    impact(engine,radius);
  }
  FILE* out=fopen(argv[2],"wb");
  if(!out)return 1;
  thumbnail(id,out);fclose(out);
  for(size_t k=0;k<relief.size();k++){
    for(double q:{relief[k],layers[k].region,layers[k].feature})putchar(int(.5+255.*clamp(q,.0,1.)));
  }
}
