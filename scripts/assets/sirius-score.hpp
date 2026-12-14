// Earthlight IV. One four-note call, first in open fifths over the long
// crossing, then split between a brass choir and a bowed glass harmonic.
// Near conjunction the two voices slide into unison and exchange places.
void glassPair(float at,float midi,float span,float gain,float detune){
  const float pitch=hz(midi);
  Phasor l,r,u,v;
  note(at,span,[&](int i,float t){
    float phase=t/span,edge=1-2*phase;
    float split=detune*edge;
    float env=smooth(phase*3.1f)*smooth((1-phase)*2.95f);
    float body=.473f+.063f*sincy(t*.23f);
    float a=l.next(pitch*(1+split)),b=r.next(pitch*(1-split));
    float left=a+.161f*u.next(2*pitch*(1+split*.56f));
    float right=b+.161f*v.next(2*pitch*(1-split*.56f));
    float pan=edge*.68f;
    put(i,(Voice(pan,gain)*left+Voice(-pan,gain)*right)*(env*body),.68f);
  });
}
void sirius(){
  const float a=primaryTime,b=dwarfTime,ring=alignmentTime;
  const float turn=siriusTurn,depart=giantStart;
  const Cue bars[]={
    // Let the four-note call decay as the camera drops behind Astra.
    {turn-1,D5,.34f},{turn+3,B9,.54f},{turn+8,Em,.29f},
    {turn+13,Fs,.31f},{a-8,G9,.55f},{a-4,A4,.76f},
    {a,D,.89f,1},{a+6,Df,.82f},{a+12,G9,.89f,2},{a+18,Es,.91f,2},
    {a+24,A,.98f,1},{a+30,B9,.86f},{a+36,Fs,.68f},
    {dwarfTransfer,Fm,.51f},{dwarfTransfer+7,Es,.42f},{dwarfTransfer+14,Em,.47f},{dwarfTransfer+21,B9,.56f},
    {dwarfTransfer+28,G,.53f},{dwarfTransfer+35,Es,.61f},{dwarfTransfer+42,A4,.69f},
    {b,Db,.73f},{b+7,Bm,.67f},{b+13,G9,.76f},{b+19,Em,.84f},
    {b+25,B9,.92f,1},{b+31,Fs,.72f},{b+36,Fm,.57f},
    {binaryView,Es,.43f},{binaryView+7,G,.44f},{binaryView+14,Am,.46f},{binaryView+20,C9,.56f},
    {ring-6,A4,.66f},{ring,D,.91f,1},{ring+6,Df,.79f},{ring+12,G9,.57f},
    {depart,Em,.51f},{depart+4,A4,.57f},{depart+8,Dg,.44f},{giantTurn,D5,.32f},{giantTurn+3,D,0}
  };
  for(size_t i=0;i+1<std::size(bars);++i){
    auto [t,h,g,kind,air]=bars[i];
    const float len=bars[i+1].t-t;
    bool cold=t>=b&&t<ring;
    float attack=kind==1?.91f:1.63f;
    foundation(t,h.b,len,g*(cold?.119f:.106f),attack*.64f);
    for(int j=0;j<5;++j){
      const float pan[]={-.41f,.37f,-.32f,.47f,-.12f};
      const float levels[]={.051f,.044f,.038f,.029f,.019f};
      strings(t-.29f+.057f*j,h.p[j],len+.38f,g*levels[j]*(cold?.78f:1.f),
        pan[j],attack+.06f*j,cold?.38f:.81f);
    }
    if(kind==1){
      brass(t+.07f,h.b+12,len+.34f,g*.057f,.13f);
      drum(t,g*.069f,hz(h.b),1.58f);
    }
    if(kind==2||t==a-4){
      const int walk[]={0,2,1,3,2,4,3,1,2,3,1,4};
      for(int j=0;j<(kind==2?12:8);j++)keys(t+j*.5f,h.p[walk[j]]+(j%4?0:12),
        g*(j%3?.015f:.026f),-.44f+.08f*j,1.13f,true);
    }
  }
  const int home[]={62,69,64,66};
  for(int i=0;i<4;i++){
    echoKey(turn+.28f+i*1.93f,home[i],.034f,-.48f+.27f*i,1.61f,1.93f);
    brass(a+1.52f+i*5.98f,home[i]-12,6.18f,.057f,-.12f);
    bowedGlass(a+3.25f+i*5.97f,home[i]+12,6.8f,.022f,.37f);
    echoKey(dwarfTransfer+6.65f+i*5.4f,home[3-i],.033f,.43f-.29f*i,1.8f,1.34f);
    echoKey(b+1.4f+i*6.7f,home[i]+12,.038f,.41f-.28f*i,1.66f,2.24f,true);
    glassPair(b+2.75f+i*6.7f,home[i],8.4f,.039f,.0039f);
    echoKey(depart+.61f+i*2.47f,home[i],.047f-.004f*i,.36f-.23f*i,1.42f,2.07f);
  }
  bowedGlass(turn+7,69,6.5f,.015f,-.49f);
  echoKey(turn+10.1f,62,.026f,.21f,1.86f,2.71f);
  bowedGlass(turn+12,73,5,.012f,.61f);
  for(int i=0;i<6;i++){
    keys(a-8.72f+1.21f*i,home[i%4]+12,.031f,.48f-.22f*i,1.8f);
    keys(b-14.4f+2.32f*i,home[i%4],.033f,-.34f+.14f*i,1.49f);
  }
  brass(a+24.1f,57,6.65f,.057f,-.21f);
  brass(a+25.6f,64,6.1f,.042f,.14f);
  brass(a+30.21f,54,6.88f,.041f,-.11f);
  bowedGlass(binaryView,69,9.7f,.022f,.12f);
  echoKey(binaryView+8,71,.035f,-.29f,1.56f,2.09f);
  glassPair(ring-17,64,34,.023f,.0057f);
  glassPair(ring-12,69,24,.028f,.004f);
  glassPair(ring-7,74,14,.035f,.0034f);
  brass(ring-.38f,50,7.42f,.061f,-.27f);
  echoKey(ring,78,.034f,.21f,1.29f,2.42f);
  bowedGlass(ring+4,81,9,.023f,.39f);
  bowedGlass(depart+6,69,6,.021f,-.28f);
  echoKey(giantTurn-.83f,62,.033f,.05f,1.64f,2.39f);
  wash(a-8,a-5,a-1,.023f,-.14f);
  wash(a+11,a+25,a+37,.039f,.19f,.77f);
  wash(dwarfTransfer+8,dwarfTransfer+23,dwarfTransfer+33,.024f,-.21f);
  wash(b+13,b+23,b+31,.021f,.13f,.56f);
  wash(depart-1,depart+3,depart+8,.023f,-.19f);
}
