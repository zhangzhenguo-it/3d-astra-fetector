// Astra • original stereo score, rendered once for the offline edition.
// Build with scripts/assets/score.sh. No soundfonts, loops or sampled recordings.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using std::array;
using std::vector;
using std::min;
using std::max;

namespace {
#include "voyage-clock.h"
constexpr int sr=44100, count=sr*duration;
constexpr float pi=3.141592653589793f;
constexpr int N=65536;
float sine[N+1];
uint32_t state=0x41535452;
inline float white(){
  state^=state<<13; state^=state>>17; state^=state<<5;
  return float(int32_t(state))*(1.f/2147483648.f);
}
inline float rand01(){ return .5f+.5f*white(); }
inline float smooth(float x){ x=std::clamp(x,0.f,1.f); return x*x*(3-2*x); }
inline float hz(float midi){return 440.f*std::exp2((midi-69)/12.f);}
inline float sincy(float p){
  float x=(p-std::floor(p))*N;
  const unsigned i=unsigned(x);
  return sine[i]+(sine[i+1]-sine[i])*(x-i);
}
struct Phasor{
  float p=rand01();
  float next(float f){p+=f/sr;p-=std::floor(p);return sincy(p);}
};
struct LR{
  float l=0,r=0;
  LR operator+(LR b)const{return {l+b.l,r+b.r};}
  LR operator*(float x)const{return {l*x,r*x};}
  void operator+=(LR b){l+=b.l;r+=b.r;}
};
struct Voice{
  float l,r;
  Voice(float pan,float gain){
    const float a=(std::clamp(pan,-1.f,1.f)+1)*pi*.25f;
    l=std::cos(a)*gain;r=std::sin(a)*gain;
  }
  LR operator*(float x)const{return {l*x,r*x};}
};
struct LP{
  float y=0;
  float next(float x,float a){return y+=(x-y)*a;}
};
vector<LR> mix(count),send(count);
inline void put(int i,LR val,float wet=.42f){
  mix[i]+=val;send[i]+=val*wet;
}
template<class F> void note(double start,double length,F fn,int limit=count){
  const int k=int(start*sr);
  const int end=min(limit,k+int(length*sr));
  for(int i=max(0,k);i<end;i++)fn(i,float(i-k)/sr);
}
// A round, breathing low stop. Slightly stronger lower-mid overtones translate
// the bass line to headphones and small speakers.
void foundation(float start,float pitch,float len,float gain,float fade=.6f){
  float f=hz(pitch),a=rand01();
  Phasor carrier,osc;
  note(start-.14,len+1.9,[&](int i,float t){
    float env=smooth(t/fade)*smooth((len+1.9f-t)/2.05f);
    float x=carrier.next(f*(1+.0004f*sincy(.24f*t+a)));
    float p=carrier.p;
    x+=.28f*sincy(2*p)+.15f*sincy(3*p)+.064f*sincy(4*p)+.13f*osc.next(2.003f*f);
    x*=gain*env*(.87f+.09f*sincy(.29f*t+a)+.04f*sincy(.117f*t));
    put(i,{x,x},.16);
  });
}
// Small ensemble. Separate intonation, bow noise, slow drift and vibrato for
// each desk. The upper partials open a little later than the fundamental.
void strings(float start,float pitch,float len,float gain,float pan,float attack,float air=1.f,int voices=4,int limit=count){
  for(int n=0;n<voices;n++){
    float offset=(2.f*n+1)/voices-1;
    float f=hz(pitch+.111f*offset+.031f*white());
    float attackSec=attack*(1+.23f*white()),l=len+.29f*white();
    float phase=rand01(),speed=4.6f+.76f*white(),swell=.14f+.056f*white();
    float spread=std::clamp(pan+.5f*offset+.09f*white(),-.97f,.97f);
    Voice v(spread,gain/std::sqrt(float(voices)));
    Phasor o;
    LP bow,body;
    note(start+.18f*white(),l+2.72f,[&](int i,float t){
      float env=smooth(t/attackSec)*smooth((l+2.72f-t)/2.9f);
      float drift=sincy(.223f*t+phase);
      float vib=sincy(speed*t+phase+.073f*drift);
      float breath=.79f+.18f*sincy(swell*t+phase)+.03f*vib;
      float base=o.next(f*(1+drift*.00092f+vib*.00181f*env));
      float p=o.p;
      float color=air*env*breath;
      float x=base+(.204f+.22f*color)*sincy(p*2+.08f*drift)
        +(.153f+.111f*color)*sincy(3*p+.31f)
        +color*(.137f*sincy(4*p+.59f)+.103f*sincy(5*p+.23f)+.059f*sincy(6*p+.43f)
          +.071f*sincy(7*p)+.036f*sincy(8*p+.21f)+.044f*sincy(9*p+.57f)
          +.028f*sincy(10*p+.62f)+.023f*sincy(13*p));
      float noise=bow.next(white(),.23f);
      x+=air*.041f*(noise-body.next(noise,.063f));
      put(i,v*(x*env*breath),.72f);
    },limit);
  }
}
// Mellower solo line shared by orbit, the giants and the closing reprise.
void brass(float start,float pitch,float len,float gain,float pan=0){
  for(int j=-1;j<=1;j++){
    Voice v(pan+j*.19f,gain*.55f);
    Phasor o;
    float base=hz(pitch+.047f*j),at=min(.59f,len*.4f);
    float off=rand01();
    note(start+j*.027f,len+.88f,[&](int i,float t){
      float env=smooth(t/at)*smooth((len+.88f-t)/1.11f);
      float bend=sincy(t*4.53f+off)*.0018f*env-.009f*(1-smooth(t/.36f));
      float x=o.next(base*(1+bend+.00081f*sincy(t*.68f+off)));
      float p=o.p;
      float q=env*(.74f+.23f*sincy(.27f*t+off));
      x+=.54f*sincy(2*p+.03f)+q*(.37f*sincy(3*p)+.23f*sincy(4*p)+.139f*sincy(5*p)+.076f*sincy(6*p)+.042f*sincy(8*p));
      put(i,v*(x*env*(.81f+.18f*sincy(.8f*t/len-.21f))),1.02f);
    });
  }
}
// The four-note Astra figure is played on a felted metal keyboard. The two
// strings of each key share a hammer, but drift slightly as they decay.
void keys(float start,float midi,float gain,float pan,float decay=1.35f,bool glass=false){
  float f=hz(midi),stiff=glass?.00067f:.00018f;
  const float ratios[8]={1,2,3,4,5,6,7,9};
  const float tones[8]={1,.362f,.175f,.134f,.068f,.051f,.027f,.019f};
  for(int j=0;j<8;j++){
    float ratio=ratios[j],d=decay/(1+j*.55f);
    float pitch=f*ratio*std::sqrt(1+stiff*ratio*ratio);
    if(glass&&j==1)pitch=f*2.756f;
    if(glass&&j==2)pitch=f*5.404f;
    if(pitch>16300)continue;
    Phasor a,b;
    b.p=a.p+.067f;
    Voice v(pan+white()*.07f,gain*tones[j]*(glass&&j==1?.55f:1));
    float mul=std::exp(-1.f/(sr*d)),env=1,beat=1+.0011f+.00051f*white();
    note(start,min(12.f,7.f*d),[&](int i,float t){
      float x=a.next(pitch)+b.next(pitch*beat)*.71f;
      env*=mul;
      put(i,v*(.59f*x*env*smooth(t/(glass?.01f:.0056f))),.93f);
    });
  }
  LP a,b;
  Voice v(pan,gain*.38f);
  note(start,.118f,[&](int i,float t){
    float n=a.next(white(),.26f);
    put(i,v*((n-b.next(n,.028f))*smooth(t/.0022f)*std::exp(-t*62.f)),.68f);
  });
}
void echoKey(float start,int key,float gain,float pan,float delay,float decay=1.1f,bool glass=true){
  for(int j=0;j<3;j++){
    keys(start+delay*j,key,gain,pan,decay,glass);
    pan=-pan; gain*=.29f;decay*=.88f;
  }
}
// Timbre of a softly struck membrane, with a decaying pitch bend.
void drum(float start,float gain,float pitch=46,float stretch=1){
  Phasor a,b,c;
  LP noise,knock;
  note(start,3.48*stretch,[&](int i,float t){
    t/=stretch;
    float f=pitch*(1+.67f*std::exp(-t*24)+.155f*std::exp(-t*4.2f));
    float env=smooth(t/.015f)*std::exp(-2.32f*t);
    float n=noise.next(white(),.31f);
    float s=a.next(f)+b.next(f*1.513f)*.42f+c.next(f*2.115f)*.22f;
    s+=knock.next(n,.046f)*2.1f+n*.29f*std::exp(-12*t);
    float x=gain*env*s;
    put(i,{x,x},.56f);
  });
}
// Air sits behind the score. Keep the low movement, soften the hiss and
// send less of it into the long hall, especially on extended coasts.
// Independent bus trims, ahead of the reverb: -5 dB for air, -4 dB for passes.
constexpr float airGain=.56234f, cruiseWashGain=.30f, passByGain=.48f*.63096f;
void wash(float start,float apex,float end,float gain,float pan=0,float color=1){
  for(int j=-1;j<=1;j+=2){
    Voice v(j*.59f+pan,gain*airGain);
    LP l,b,h,n;
    note(start,end-start,[&](int i,float t){
      float env=smooth(t/(apex-start))*smooth((end-start-t)/(end-apex));
      float q=.27f+.73f*env;
      float w=white();
      float x=l.next(w,min(.8f,color*q*.17f));
      float mid=x-b.next(x,.023f);
      float low=h.next(w,.027f);
      float y=low-n.next(low,.004f);
      float sound=y*1.94f+mid*q*.30f;
      float spread=1+j*.25f*sincy(.43f*(t+start));
      put(i,v*(sound*env*spread),.60f);
    });
  }
}
void whoosh(float t,float seconds,float pan,float strength){
  LP a,b,c;
  note(t-seconds*.5f,seconds,[&](int i,float u){
    float p=2*u/seconds-1,g=1/(1+36*p*p);
    float n=a.next(white(),.075f+.155f*g);
    float mid=b.next(n,.035f);
    Voice v(pan*p,strength*passByGain);
    put(i,v*((mid*1.95f+.18f*n-2.15f*c.next(mid,.006f))*g*smooth((1-std::abs(p))*6)),.28f);
  });
}
void knock(float start,float strength,float pan,float scale=1){
  drum(start,strength*.089f,62/scale,.42f*scale);
  LP lp,b;
  Voice v(pan,strength);
  note(start,.41f*scale,[&](int i,float t){
    float s=t/scale;
    float n=lp.next(white(),.57f);
    put(i,v*((n+b.next(n,.1f))*std::exp(-s*30)*.44f*smooth(s/.001f)),.46f);
  });
  float modes[]={141,244,463,592,851,1173,1787,3221};
  int j=0;
  for(auto m:modes){
    Phasor p;
    float g=.047f/(1+.49f*j),falloff=(4+.67f*j++)/scale;
    note(start,2.25f*scale,[&](int i,float t){
      put(i,v*(g*p.next(m/scale)*smooth(t/.003f)*std::exp(-t*falloff)),.61f);
    });
  }
}
void ascent(){
  wash(0,3.8f,9.6f,.019f,0,.84f);
  for(int j=0;j<6;j++){
    float t=.72f+j;
    Phasor a,b;
    note(t,j==5?.44f:.18f,[&](int i,float u){
      float f=j==5?1174.66f:783.99f;
      float x=(a.next(f)+.11f*b.next(f*2))*.022f*smooth(u/.012f)*smooth(((j==5?.44f:.18f)-u)/.063f);
      put(i,{x,x},.39f);
    });
  }
  // Low, correlated rumble with two independent sides and intermittent
  // crackle. As the ground disappears, the high frequencies fall away.
  LP common,dc;
  array<LP,2> sub,bass,mid,lowmid,treble,flutter,crackle;
  const float cut=timeline(23.79f),relight=timeline(26.02f),coast=timeline(35.9f);
  note(3.47f,coast-3.47f,[&](int i,float u){
    float t=u+3.47f;
    float ground=smooth((t-3.94f)/.75f)*smooth((18.7f-t)/6.13f);
    float engine=ground*(.48f+.52f*smooth((t-4.8f)/1.53f))
      +(.29f-.074f*smooth((t-21)/25))*smooth((t-11)/4.5f)*smooth((cut-t)/2.84f)
      +.197f*smooth((t-relight)/.66f)*smooth((coast-t)/3.2f);
    float s=common.next(white(),.0106f);
    float root=s-dc.next(s,.00355f);
    LR x;
    for(int j=0;j<2;j++){
      float n=white();
      float a=mid[j].next(n,.058f);
      float b=bass[j].next(n,.0121f);
      float c=sub[j].next(b,.0034f);
      float top=treble[j].next(n,.27f);
      float fm=flutter[j].next(white(),.00147f);
      float body=(b-c)*.95f+(a-b)*.185f+(top-a)*(.016f+.076f*ground);
      float cracks=smooth((std::abs(fm)-.024f)*49.f);
      body+=crackle[j].next(white(),.107f)*cracks*.33f;
      float roar=std::tanh((root*1.95f+body)*3.32f);
      float air=lowmid[j].next(roar,.087f+.245f*ground);
      float val=.54f*engine*air*(.83f+cracks*.26f);
      if(j)x.r=val;
      else x.l=val;
    }
    put(i,x,.165f);
  });
  drum(4.09f,.158f,48);drum(5.72f,.175f,36.71f,1.46f);
  wash(4,6.54f,13,.110f,0,2.8f);
  knock(5.56f,.69f,-.31f,1.33f);
  knock(timeline(18.629f),.87f,-.48f,.83f);knock(timeline(18.675f),.81f,.57f,.89f);
  whoosh(timeline(19.39f),1.83f,-.97f,.245f);whoosh(timeline(19.77f),2.25f,.94f,.26f);
  knock(timeline(24.081f),1.06f,.13f,1.35f);
  wash(timeline(23.9f),timeline(24.36f),timeline(25.8f),.046f,-.17f,1.15f);
  drum(timeline(26.08f),.109f,44.4f,1.08f);
  knock(timeline(30.11f),.678f,.38f,.61f);knock(timeline(30.164f),.747f,-.31f,.57f);
  whoosh(timeline(30.84f),1.69f,.95f,.167f);whoosh(timeline(31.11f),1.85f,-1,.12f);
  knock(timeline(37.305f),.471f,-.12f,.71f);
  knock(timeline(37.452f),.176f,.1f,.53f);
  for(int j:{-1,1}){
    Phasor servo;
    Voice v(.67f*j,.0048f);
    note(timeline(40.56f)+(j+1)*.14f,5.92f,[&](int i,float t){
      float env=smooth(t/.69f)*smooth((5.92f-t)/1.13f);
      float q=servo.next(435+232*env+6*j+3*sincy(6*t));
      put(i,v*((q+.19f*white()+.18f*sincy(servo.p*3))*env),.5f);
    });
    knock(timeline(46.39f)+j*.23f,.24f,.53f*j,.43f);
  }
}

// Each cue gives the bass, divisi chords, dynamics, and the texture for
// this stretch of the flight. D–A–E–F# is first heard over the emerging Earth.
struct Harmony{int b;array<int,5> p;};
constexpr Harmony
  D{26,{45,50,54,64,69}}, D5{26,{45,50,57,64,69}},
  Dm{26,{45,50,53,64,69}}, Df{30,{45,50,57,62,64}},
  Dg{31,{45,50,54,59,64}}, Db{35,{42,50,54,57,64}},
  Bm{35,{42,50,54,62,69}}, B9{35,{47,50,54,61,66}},
  G{31,{43,50,54,59,69}}, G9{31,{47,50,57,62,66}},
  Gm{31,{43,50,55,58,65}}, F{29,{41,48,53,57,64}},
  E{28,{47,52,56,64,71}}, Em{28,{43,50,55,59,66}},
  Es{28,{47,52,57,62,66}}, A{33,{45,52,57,61,64}},
  A4{33,{45,52,57,62,69}}, Am{33,{45,52,55,60,64}},
  Cs{25,{45,52,57,61,64}}, C{36,{43,48,52,59,62}},
  C9{36,{43,48,55,62,64}}, Bb{34,{41,46,53,57,62}},
  Fs{30,{42,49,53,58,61}}, Fm{30,{42,49,52,57,64}},
  Eb{27,{43,46,53,58,62}}, Ab{32,{39,48,55,60,63}},
  C2{24,{43,50,55,60,64}};
struct Cue{
  float t;Harmony chord;
  float gain;
  int pulse=0;
  float brilliance=.68f;
};
const Cue cues[]={
  // Additional bars for the climb, with a quieter passage through the deck.
  {0,D5,.24f},{5.72,Dm,.49f,0,.9f},{9.75,F,.49f,2},{11.8,Bb,.59f,1},
  {12.55,C,.51f,2},{13.15,Dm,.45f,3,.53f},{13.78,Df,.54f,2},
  {14.48,G,.57f,2},{15.31,Bm,.61f,1},{16.37,Bb,.62f,1},
  {18.63,Gm,.5f,1},{21.93,Eb,.54f,2},{24.08,A4,.46f},{26.05,A,.61f,1},
  {28.44,A4,.54f,2},{30.11,D5,.51f},{33.88,G9,.41f,3},{36,Db,.21f},
  {41,G9,.39f},{46,A4,.48f},
  // Orbit, Earthlight and the lunar terminator
  {49,D,.84f,2},{55.75,Df,.63f,2},{62.5,Bm,.68f,2},{67.56,G9,.85f,2,1.05f},
  {72.61,A4,.58f,3},{76,B9,.42f},{81,Em,.55f,3},{86,G9,.45f},
  {91,A4,.65f,3},{96,D5,.54f,1},{100,Gm,.73f,1},{104,Bb,.96f,4,1.32f},
  {108,C9,1.09f,4,1.31f},{112,Dm,1.12f,4,1.35f},{116,A4,.81f,2,1.07f},
  // Mercury, Venus and Mars
  {121,Fm,.43f},{125.75,Db,.57f,3},{130.5,G,.59f,3},{135.25,Em,.48f},
  {140,C,.56f,2},{146,F,.63f,2},{152,Am,.58f,2},
  {158,Dm,.74f,4},{163,Bb,.73f,4},{168,Gm,.78f,4},{173,A4,.67f,1},
  // Cross the belt. Gradually strip back the texture until Jupiter arrives.
  {178,Dm,.55f,5},{182,Bb,.55f,5},{186,Dm,.61f,5},{190,C2,.53f,5},
  {194,Gm,.49f,5},{198,Eb,.62f,5},{202,Bb,.54f,5},{206,Am,.55f,5},
  {210,C,.42f,3},{214,F,.52f,3},{218,Gm,.59f,1},{222,A,.56f,1},
  // Jovian system
  {226,D5,.81f,1},{231,G9,.96f,4,1.18f},{236,Bm,1.02f,4,1.24f},
  {241,Df,1.04f,4,1.24f},{246,Em,.86f,2},{252,Bb,.67f,5,.97f},
  {256,Dm,.74f,5},{260,Gm,.73f,5},{264,A4,.53f,1},
  {268,D5,.36f},{273,G,.41f,3,.45f},{278,Db,.46f,3},{283,A4,.66f,2},
  // Saturn • open voicings, expanding polyrhythm under the ring crossing
  {288,D,.73f,2},{293,A,.84f,2},{298,Bm,.93f,2,.98f},{303,G9,1.04f,6,1.08f},
  {308,Em,.92f,6,.91f},{313,A4,.73f,2},{318,Dm,.52f},{323,F,.6f,3},
  {329,C9,.49f,3},{335,G,.46f,3,.51f},{339.75,Df,.49f,3,.54f},
  {344.5,Em,.56f,3},{349.25,A4,.62f,2},
  // Ice giants, Triton and Pluto
  {354,B9,.78f,1,.79f},{359,G9,.75f,2},{364,Em,.91f,4,.95f},
  {369,Fm,.73f,1},{374,Dg,.49f},{379,Bm,.44f,3},{384,A4,.52f},
  {390,E,.63f,2},{395,Cs,.72f,2},{400,Fm,.69f,2},{405,D,.52f,3},
  {410,Bm,.45f},{415.5,G,.58f,3},{421,Df,.42f},{426.5,A4,.45f,3},
  // The frontier, the turn, and the departure
  {432,Em,.44f,3,.41f},{439,C9,.38f},{446,G,.39f,3},
  {453,Dm,.56f,1},{459,Bb,.68f,1},{464,C9,.86f,6,1.19f},
  {469,D5,.79f,2,1.04f},{474,Db,.27f},{477,G9,.43f},
  {482.5,D,.76f,2},{488,Bm,.61f,3},{493.5,A4,.59f},
  {499,G9,.65f,3},{502.5,A4,.56f,3},{505.5,D,0}
};
void bed(){
  float pans[]={.11f,-.29f,.37f,-.44f,.28f};
  float gains[]={.061f,.047f,.042f,.037f,.027f};
  int rise[]={0,2,1,2,0,2,3,1,2,1,0,2,4,2,1,2};
  int rubato[]={0,3,6,8,10,14};
  int ice[]={1,4,2,3,1,2};
  for(int j=0;j<int(std::size(cues))-1;j++){
    auto [t,h,g,pattern,bright]=cues[j];
    // Leave the old five-second boundary chord and the reprise intact.
    // A new, independently phrased movement occupies the minute in between.
    float start=t==474?timeline(475)-1:timeline(t);
    float length=t==469?5:timeline(cues[j+1].t)-start;
    t=start;
    float step=length/16;
    // Add a slowly ascending, spatially separated answering figure in the long coasts.
    if(length>8.f){
      const int sequence[]={0,2,1,4,3,2,4};
      for(int n=0;n<7;n++)echoKey(t+length*(.08f+.126f*n),h.p[sequence[n]]+12,.033f*g,
        -.46f+.147f*n,1.08f,1.2f,true);
      strings(t+length*.32f,h.p[2]+12,length*.67f,.021f*g,.32f,2.7f,.41f,3);
    }
    const float swell=pattern==4||pattern==6?.59f:pattern==1?.85f:1.51f;
    foundation(t,h.b,length,.104f*g,swell*.69f);
    for(int n=0;n<5;n++){
      float a=min(length*.75f,swell+.077f*n+.18f*white());
      strings(t-.57f+n*.036f,h.p[n],length+.28f,g*gains[n],pans[n],a,bright);
    }
    if(g>.78f){
      strings(t+.07f,h.p[3]+12,length-.71f,.013f*g,.41f,1.9f,.67f,3);
      brass(t,h.b+12,length*.91f,g*.067f,-.09f);
    }
    if(pattern==1||pattern==4||pattern==5||pattern==6){
      drum(t,.094f*g,hz(h.b),1.18f);
      if(pattern==4||pattern==5){
        for(int n:{6,8,12,15})
          drum(t+step*n,.052f*g*(n==8?1.2f:.75f),hz(h.b+7+(n%2)*5),.67f);
      }
      if(pattern==6)drum(t+length*.75f,.051f*g,hz(h.b+12),.95f);
      for(int n=0;n<8;n++){
        const int key=n==3||n==6?h.p[0]:h.b+(n%4==2?19:12);
        if(pattern==1&&n%2)continue;
        keys(t+step*2*n+.011f*white(),key,.058f*g*(n%2?.63f:1),.25f*white(),.68f*step);
      }
    }
    if(pattern==2||pattern==4||pattern==5||pattern==6){
      for(int n=0;n<16;n++){
        if((pattern==2&&(n==3||n==7||n==10||n==12||n==14))||(pattern==4&&n%2))continue;
        int k=rise[(n+8*(j%2))%16];
        int midi=h.p[k]+(pattern==5?0:12);
        float vol=(n%4==0?1:n%2?.45f:.76f)+.067f*white();
        float p=.41f*sincy(n*.29f+t*.11f);
        keys(t+step*n+white()*.013f,midi,g*vol*(pattern==2?.041f:.035f),p,step*(pattern==5?.89f:1.86f));
      }
      if(pattern==6){
        for(int n=0;n<12;n++){
          int key=h.p[ice[n%6]]+12;
          keys(t+n*length/12,key,.02f*g,.51f*sincy(n*.13f),.42f,true);
        }
      }
    }
    if(pattern==3){
      for(int n=0;n<6;n++){
        if((n+2*j)%5==2)continue;
        const int midi=h.p[ice[(n+j)%6]]+12;
        echoKey(t+step*rubato[n]+.02f*white(),midi,.033f*g*(n%3?.73f:1),n%2?.49f:-.41f,step*1.5f,.73f,true);
      }
    }
  }
}
struct Line {float t;int note;float length;float gain;};
void melody(){
  // Keep the phrasing natural: cue on the flight clock, sustain in seconds.
  const Line climb[]={
    {6,50,4.26f,.047f},{10.48f,57,4.9f,.049f},{11.8f,53,3.95f,.049f},
    {12.55f,55,3.66f,.039f},{13.78f,57,3.9f,.038f},{14.48f,59,3.54f,.046f},
    {15.31f,62,3.36f,.053f},{16.37f,58,2.55f,.043f},
    {19,55,3.6f,.041f},{21.93f,58,3.1f,.038f},{26.24f,52,3.13f,.041f},
    {28.44f,57,2.75f,.042f},{30.25f,50,4.45f,.041f}
  };
  for(auto [t,n,l,g]:climb) brass(timeline(t),n,l,g);
  const Line longLine[]={
    {49,62,3.14f,.066f},{52.37f,69,2.51f,.065f},{55.5f,64,3.2f,.067f},
    {58.91f,66,3.21f,.068f},{62.48f,62,3.22f,.053f},{65.73f,59,1.58f,.052f},
    {67.61f,57,3.28f,.082f},{71,62,1.48f,.054f},{72.7f,64,2.5f,.045f},
    {96,50,4,.055f},{100,53,3.81f,.061f},{104,58,3.75f,.067f},
    {108,60,3.4f,.074f},{111.99f,62,3.71f,.091f},{116,57,4.17f,.057f},
    {141.22f,52,3.15f,.041f},{144.45f,55,1.51f,.041f},{146.1f,57,4.57f,.046f},
    {151.99f,60,2.94f,.044f},{155,55,2.51f,.04f},{158,53,3.45f,.049f},
    {163,50,2.22f,.06f},{165.54f,53,2.31f,.051f},{168.1f,55,4.35f,.059f},
    {173.15f,52,3.69f,.04f},
    {226.2f,50,2.44f,.073f},{228.5f,57,2.2f,.076f},{231,59,4.34f,.081f},
    {235.97f,62,3.5f,.081f},{239.62f,61,1.2f,.071f},{240.98f,57,2.51f,.075f},
    {243.5f,54,2.3f,.073f},{246,52,4.86f,.065f},
    {288,62,3.4f,.062f},{291.7f,69,1.44f,.051f},{293.05f,64,4.4f,.066f},
    {298.08f,66,4.71f,.075f},{303.04f,62,2.5f,.072f},{305.51f,59,2.24f,.065f},
    {307.94f,55,4.41f,.068f},{313.08f,57,3.93f,.041f},
    {354,47,4.51f,.063f},{359,54,4.51f,.065f},{364,55,2.23f,.061f},
    {366.5f,59,2.16f,.062f},{369.01f,57,4.12f,.056f},
    {390.14f,59,4.36f,.043f},{395.07f,57,3.9f,.046f},{400.04f,54,3.29f,.053f},
    {405,52,4.23f,.048f},{410,50,4.06f,.034f},
    {453,50,5.66f,.053f},{459,53,4.61f,.059f},{464,55,4.57f,.079f},{469,57,4.21f,.059f},
    {482.5f,62,2.71f,.047f},{485.25f,69,2.69f,.048f},{488.1f,64,2.45f,.047f},
    {490.75f,66,2.42f,.046f},{493.51f,61,4.12f,.038f},{499.07f,59,3.66f,.05f},
    {502.61f,57,3.31f,.043f}
  };
  for(auto [t,n,l,g]:longLine) brass(timeline(t),n,t==469?l:min(l*1.8f,timeline(t+l)-timeline(t)),g);
  auto phrase=[](float t,float q,int root,float amp,bool glass=false){
    int motif[]={0,7,2,4,0,-1,2};
    float starts[]={0,1.5f,2.5f,4.f,6.f,6.75f,7.5f};
    for(int i=0;i<7;i++)
      echoKey(timeline(t+q*starts[i]),root+motif[i],amp*(i==0||i==3?1:.68f),i%2?.19f:-.22f,q*.75f,1.51f,glass);
  };
  phrase(37.43f,1.39f,62,.047f);
  phrase(49,1.68f,74,.033f,true);
  phrase(76,1.25f,62,.045f,true);
  phrase(122.11f,1.07f,69,.034f,true);
  phrase(269.12f,1.31f,74,.036f,true);
  phrase(288,1.25f,62,.048f);
  phrase(335,1.19f,62,.039f,true);
  phrase(390,1.25f,69,.033f,true);
  phrase(410,1.375f,62,.04f);
  phrase(477.1f,1.37f,62,.045f);
  phrase(499,.76f,74,.033f,true);
  echoKey(proximaTurn+.42f,62,.036f,-.21f,1.56f,1.91f,false);
  for(auto [a,b,c,d] : vector<array<float,4>>{
    {45.4f,49,53,.068f},{63,67.35f,70,.097f},{70.15f,74.3f,78.4f,.086f},
    {91,95.5f,101,.111f},{101,110.5f,120,.176f},{117,120.2f,124,.09f},
    {135,139.32f,144,.056f},{154,157.5f,161.1f,.077f},{174,178.7f,182,.105f},
    {190,193.5f,197,.056f},{205,208.78f,212,.069f},{220.9f,225.9f,232,.099f},
    {246.4f,251,255,.085f},{261,267.2f,270,.073f},{282.25f,288,293,.128f},
    {300.2f,305.8f,310.1f,.116f},{313,317.3f,321.4f,.069f},{329,334.3f,338,.066f},
    {343,347.6f,349.31f,.081f},{348,353.77f,358.16f,.076f},
    {369,373.28f,377.81f,.076f},{385.5f,389.92f,394.33f,.07f},{405,410,414,.051f},
    {427,432,437,.044f},{448,453.2f,459,.076f},{461.64f,467.75f,472.66f,.161f},
    {475,479.69f,483,.084f},{500,502.95f,506.48f,.11f}
  })wash(timeline(a),timeline(b),c>470&&c<474?timeline(470)+(c-470):timeline(c),d*cruiseWashGain);
  for(float t:{49.f,67.56f,76.f,96.f,112.f,158.f,226.f,236.f,288.f,303.f,354.f,364.f,464.f,469.f,482.5f,499.f})
    drum(timeline(t),.081f,36.71f,1.63f);
  for(float t:beltPasses)
    whoosh(t,.93f+.53f*white(),white()>0?1.f:-1.f,.069f+.031f*rand01());
  for(float t:{303.6f,305.15f,305.63f,306.7f,307.29f,309.4f,435.81f,438.57f,445.4f,448.1f})
    whoosh(timeline(t),.93f+.53f*white(),white()>0?1.f:-1.f,.069f+.031f*rand01());
}
// The returning four-note theme passes between two instruments. The quiet
// pulse under the record follows the 3.6 s playback period engraved on its lid.
// Add after melody() to preserve all earlier seeded performances.
void voyager(){
  constexpr Cue chords[]={
    {-16,Em,.45f},{-9,G9,.43f},{-3,A4,.46f},{3,D,.57f},
    {9.6f,Df,.49f},{16.2f,G9,.42f},{23.4f,D5,.32f},
    {30.6f,Bm,.37f},{37.8f,A4,.47f},{44,Db,0}
  };
  for(int i=0;i<int(std::size(chords))-1;i++){
    const auto [t,h,g,beat,bright]=chords[i];
    const float at=voyagerStart+t,len=chords[i+1].t-t;
    foundation(at,h.b,len,.091f*g,1.2f);
    for(int j=0;j<5;j++)
      strings(at-.39f+.07f*j,h.p[j],len+.14f,g*(.052f-.0068f*j),.23f*(j-2),1.7f,.43f);
    if(i<6||i==8){
      echoKey(at+.18f,h.p[1],.057f*g,-.36f,.93f,1.84f,false);
      echoKey(at+len*.58f,h.p[4]+12,.034f*g,.34f,1.32f,1.49f,true);
    }
  }
  const Line theme[]={
    {2.8f,62,2.78f,.039f},{6.1f,69,2.57f,.036f},{9.3f,64,2.78f,.043f},
    {12.6f,66,3.61f,.037f},{36.7f,62,3.6f,.034f},{40.7f,57,3.6f,.037f}
  };
  for(auto [t,n,l,g]:theme)brass(voyagerStart+t,n,l,g,-.12f);
  const int phrase[]={74,81,76,78,74,71,69};
  for(int i=0;i<7;i++){
    float t=voyagerStart+16.2f+3.6f*i;
    echoKey(t,phrase[i],i==2?.041f:.032f,-.21f,.91f,1.86f,false);
    echoKey(t+1.8f,phrase[i]+12,.012f,.34f,.9f,1.52f,true);
  }
}
#include "centauri-score.hpp"
#include "barnard-score.hpp"
#include "sirius-score.hpp"
#include "arcturus-score.hpp"
#include "betelgeuse-score.hpp"
#include "cygnus-score.hpp"
#include "cassiopeia-score.hpp"
#include "crab-score.hpp"
#include "eagle-score.hpp"
#include "wr104-score.hpp"
#include "arches-score.hpp"
#include "galactic-score.hpp"
#include "outbound-score.hpp"

// Eight delay lines coupled by a Householder reflection. Damping, slight
// modulation and different prime-length paths give the score a long tail.
void hall(){
  constexpr int lines=8;
  int lengths[]={1789,1907,2269,2609,2731,3137,3547,4091};
  array<vector<float>,lines> delay;
  array<int,lines> ptr{};
  array<float,lines> feedback,tail{},mod;
  array<LP,lines> loss,rumble;
  for(int j=0;j<lines;j++){
    delay[j].resize(lengths[j]+32);
    feedback[j]=std::pow(10.f,-3.f*lengths[j]/(4.91f*sr));
    mod[j]=.137f+.018f*j;
  }
  for(int i=0;i<count;i++){
    float s=0;
    int pre=i-1831;
    LR v=pre<0?LR{}:send[pre];
    for(int j=0;j<lines;j++){
      auto& d=delay[j];
      int n=ptr[j];
      float off=10.64f+8.27f*sincy(mod[j]*float(i)/sr+j*.131f);
      int p=(n+int(off))%d.size();
      float a=off-int(off);
      float x=d[p]*(1-a)+a*d[(p+1)%d.size()];
      float q=loss[j].next(x,.58f);
      q-=.11f*rumble[j].next(q,.0037f);
      s+=(tail[j]=q);
    }
    LR ret;
    for(int j=0;j<lines;j++){
      float inject=(j&1?v.l:v.r)*((j&2)?-.37f:.37f);
      if(j==3||j==6)inject*=.77f;
      delay[j][ptr[j]]=inject+(tail[j]-.25f*s)*feedback[j];
      if(++ptr[j]==int(delay[j].size()))ptr[j]=0;
    }
    ret.l=tail[0]+tail[3]+tail[5]-tail[6];
    ret.r=tail[1]+tail[2]-tail[4]+tail[7];
    mix[i]+=ret*.38f;
    if(i>1057)mix[i].r+=send[i-1057].l*.163f;
    if(i>1543)mix[i].l+=send[i-1543].r*.15f;
  }
}
void master(){
  LP dc[2],buzz[2],compress;
  double power=0,peak=0;
  for(int i=0;i<count;i++){
    LR x=mix[i];
    x.l-=dc[0].next(x.l,.0027f);x.r-=dc[1].next(x.r,.0027f);
    x.l+=.187f*(x.l-buzz[0].next(x.l,.109f));
    x.r+=.187f*(x.r-buzz[1].next(x.r,.109f));
    float q=.5f*(x.l*x.l+x.r*x.r);
    float rms=std::sqrt(compress.next(q,q>compress.y?.00072f:.000071f));
    float f=smooth(i/(sr*.56f))*smooth((count-i)/(sr*5.21f));
    float gain=2.16f*f*std::pow(max(1.f,rms/.090f),-.61f);
    float a=.925f*std::tanh(x.l*gain),b=.925f*std::tanh(x.r*gain);
    mix[i]={a,b};
    peak=max(peak,double(max(std::abs(a),std::abs(b))));
    power+=.5*(a*a+b*b);
    if((i+1)%(8*sr)==0||i==count-1){
      fprintf(stderr,"%3d s   rms %5.1f   peak %5.1f dB\n",(i+1)/sr,10*std::log10(power/(8*sr)),20*std::log10(peak));
      peak=power=0;
    }
  }
  std::fwrite(mix.data(),sizeof(LR),count,stdout);
}
}
int main(){
  for(int i=0;i<=N;i++)sine[i]=std::sin(i*2.*pi/N);
  fprintf(stderr,"Rendering launch...\n");ascent();
  fprintf(stderr,"Rendering Earthlight...\n");bed();
  // Preserve the solo and Voyager noise streams when the solar coda changes.
  state=0x72687665;melody();
  state=0xcb9c56ec;voyager();centauri();
  barnard();sirius();arcturus();betelgeuse();cygnus();cassiopeia();crab();eagle();pinwheel();arches();galactic();outbound();
  fprintf(stderr,"Rendering hall...\n");hall();
  fprintf(stderr,"Mastering...\n");master();
}
