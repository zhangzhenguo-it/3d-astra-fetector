// Earthlight VIII • Tianguan. A paired accent, separated by the measured
// interval between the main radio peak and the interpulse. The first phrase
// is almost inaudible under the receiver. It returns in the outer nebula.
void receiver(double start,double end,double phase,float volume){
  // JBO 1400 MHz, as published with the Fermi LAT 3PC. A complete folded
  // phase-averaged profile, not a sequence of individual giant pulses.
  LP low,high;
  note(start,end-start,[&](int i,float dt){
    double p=(double(i)/sr-start)/crabPeriod+phase+double(radioPeak)/radioBins;
    p=(p-std::floor(p))*radioBins;
    const int j=int(p);
    const float f=float(p-j);
    const float x=foldedPulse[j]*(1-f)+foldedPulse[(j+1)%radioBins]*f;
    const float signal=low.next(x,.39f);
    const float ac=signal-high.next(signal,.0031f);
    const float gate=smooth(dt/3.1f)*smooth((end-start-dt)/2.86f);
    put(i,LR{ac,ac}*(volume*gate),.016f);
  });
}
void crab(){
  const float t=crabTime,b=crabBeamTime,s=crabSignalTime,w=crabWindTime;
  const float e=crabRingTime,u=crabWispsTime,j=crabJetsTime,h=crabSynchrotronTime;
  const float f=crabFilamentsTime,g=crabGuestTime,z=toEagleTime;
  const Cue bars[]={
    {starTime+19,D5,.33f},{t-100,Bm,.43f},{t-92,G9,.32f},{t-84,Em,.28f},
    {t-76,C9,.36f},{t-68,Es,.47f},{t-60,B9,.54f},{t-53,Gm,.44f},
    {t-45,Eb,.57f},{t-38,Bb,.73f,1},{t-31,Dm,.81f},{t-25,Am,.62f},{t-19,A4,.4f},
    {t-13,D5,.29f},{t-6,Db,.21f},{t,D,.36f},{t+6,Es,.73f,1},{t+13,E,.22f},
    {t+20,Cs,.41f},{t+27,Fs,.68f},{t+34,G9,.53f},{t+40,B9,.49f},
    {t+47,Gm,.62f},{t+55,Ab,.71f},{t+61,Eb,.82f,1},{t+67,Bb,.9f},{t+73,A4,.63f},
    {b,Dm,.91f,1},{b+6,F,.77f},{b+12,G9,.63f},{b+18,Em,.48f},{b+25,C9,.42f},
    {b+32,A4,.56f},{b+39,B9,.63f},{b+45,Es,.41f},
    {s,Em,.32f},{s+6,C9,.22f},{s+12,D5,.16f},{s+17,D5,.042f},{s+24,Es,.054f},
    {s+29,Gm,.29f},{s+34,A4,.53f},{w,Dm,.9f,1},{w+6,C9,.83f},
    {w+12,Bb,.76f},{w+17,F,.84f},{w+23,Gm,.93f,1},{w+29,A4,.84f},
    {e,D5,1.f,1},{e+6,Db,.78f},{e+12,B9,.83f},{e+18,G9,.76f},
    {e+24,E,.94f,1},{e+30,Es,.72f},{e+36,C9,.65f},{e+41,A4,.68f},
    {u,Dm,.79f,1},{u+6,F,.74f},{u+12,Em,.81f},{u+18,Am,.65f},{u+24,Gm,.59f},
    {u+30,Bb,.68f},{u+35,Es,.76f},{j,Em,.9f,1},{j+6,Bm,.81f},{j+12,Fs,.78f},
    {j+18,B9,.86f},{j+24,G,.95f,1},{j+30,Df,.84f},{j+36,Es,.71f},{j+42,A4,.87f},
    {h,D,1.f,1},{h+7,Db,.91f},{h+14,Bm,.78f},{h+20,G9,.64f},
    {h+27,C9,.52f},{h+33,A4,.57f},{f,D5,.71f},{f+6,Em,.76f},{f+12,Gm,.68f},
    {f+18,Bb,.74f},{f+24,Eb,.69f},{f+30,Ab,.82f,1},{f+36,A4,.66f},
    {g,D5,.39f},{g+7,G9,.46f},{g+14,Em,.58f},{g+21,Bm,.68f},
    {g+27,Df,.87f,1},{g+33,G,.97f},{g+39,Es,.88f},{g+44,A4,.81f},
    {z,D,1.f,1},{z+6,Db,.81f},{z+12,Dg,.59f},{z+18,D5,.33f},{z+23,D,0}
  };
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [a,ch,gain,accent,air]=bars[i];
    const float span=bars[i+1].t-a;
    const bool wide=a<t-27||a>=h,flow=a>=w&&a<h;
    foundation(a,ch.b,span,gain*(flow?.131f:.102f),wide?1.51f:1.13f);
    for(int k=0;k<5;k++){
      const float pan[]={.09f,-.41f,.56f,-.71f,.39f};
      strings(a-.25f+.073f*k,ch.p[k],span+.45f,gain*(.046f-.0059f*k),pan[k],wide?1.91f:1.17f,flow?.91f:.667f);
    }
    if(accent){
      drum(a+.09f,.087f*gain,hz(ch.b),1.85f);
      brass(a+.13f,ch.b+12,span+.28f,.058f*gain,-.16f);
    }
    if(flow){
      const int arp[]={0,2,3,1,2,4,3,1};
      const int n=a<e?4:a<u?6:8;
      for(int k=0;k<n;k++){
        const float beat=a+span*k/n;
        const float pan=.65f*sincy(.032f*(beat-t));
        keys(beat,ch.p[arp[k]],gain*(k%2?.015f:.024f),pan,1.36f);
        keys(beat+.40625f*span/n,ch.p[arp[k]]+12,.0093f*gain,-pan,1.3f,true);
      }
    }
  }
  const int theme[]={62,69,71,74,76,71,69,66,62,64,69,71};
  for(int i=0;i<12;i++){
    const int key=theme[i];
    echoKey(t-103+i*4.39f,key,.021f,.27f,1.74f,2.5f);
    brass(t+7+i*2.47f,key-12,3.28f,.044f,-.21f);
    glassPair(b+.27f+3.39f*i,key+12,4.54f,.011f,.0053f);
    brass(h-15.f+4.12f*i,key-12,5.19f,.049f,.27f);
    echoKey(g+.41f+3.68f*i,key,.045f,-.15f,1.95f,2.57f);
    bowedGlass(g+.47f+3.68f*i,key+12,6.32f,.011f,.39f);
    if(i>5)brass(g+.16f+3.68f*i,key-12,4.29f,.042f,-.27f);
  }
  for(int i=0;i<5;i++)echoKey(z+.47f+3.36f*i,theme[i+2],.04f-.0041f*i,.29f-.12f*i,1.73f,2.27f);
  // Direct, unpitched rendering of the measured intensity at its native
  // period. For slow-motion beam passages use the same curve as a gain
  // envelope on a short resonant return locked to the passage time.
  for(const auto &[a,b,phase]:radioWindows)
    receiver(t+a,t+b,phase,a<0?.265f:.318f);
  for(const auto &hit:beamPasses){
    const double centre=t+double(hit[0]);
    const float level=smooth((hit[1]-.94f)/.06f);
    note(centre-.32,.72,[&](int i,float age){
      const float dt=float(double(i)/sr-centre),q=radioPeak+dt*68.f;
      const int k=std::clamp(int(q),0,49);
      const float phase=std::clamp(q-k,0.f,1.f);
      const float env=foldedPulse[k]*(1-phase)+foldedPulse[k+1]*phase;
      const float body=sincy(dt*118.8676f)+.31f*sincy(dt*237.7352f)+.15f*sincy(dt*594.338f);
      const float a=.068f*level*env*smooth(age/.061f)*smooth((.72f-age)/.094f);
      put(i,LR{body,body}*a,.17f);
    });
  }
  wash(t-44,t-36,t-26,.012f,.27f);
  wash(t+47,t+57,t+71,.013f,-.2f);
  wash(w+7,w+19,w+31,.012f,-.26f);
  wash(e+17,e+26,e+36,.011f,.34f);
  wash(j+11,j+24,j+34,.014f,-.32f);
  wash(f+18,f+28,f+38,.009f,.2f);
  wash(z+2,z+9,z+19,.011f,-.21f);
}
