// Earthlight VI. Slow canon on the long coast. Two voices cross the
// stereo field once in the binary panorama. In the inner flow a quicker
// answer slips ahead of the bass. Leave one last open fifth for Astra.
void cygnus(){
  const float a=binaryTime,b=blueTime,w=windTime,f=diskTurn;
  const float d=diskTime,l=lensTime,j=jetTime,e=outwardTime;
  const Cue bars[]={
    {giantDeparture+22,D5,.36f},{a-59,B9,.44f},{a-53,G9,.30f},
    {a-45,Es,.26f},{a-37,Em,.29f},{a-30,Fm,.347f},{a-23,Bm,.46f},
    {a-17,G9,.54f},{a-11,Es,.67f},{a-5,A4,.8f},
    {a,D,.87f,1},{a+6,Df,.76f},{a+12,G,.81f},{a+18,Em,.66f},
    {a+24,C9,.74f},{a+30,A4,.85f},
    {b,D5,.93f,1},{b+7,B9,.83f},{b+13,G9,.84f},{b+19,Es,.97f,1},
    {b+25,E,.94f},{b+31,Db,.75f},{b+38,Fm,.65f},{b+44,Em,.54f},
    {w,C9,.53f},{w+7,Gm,.64f},{w+13,Bb,.72f},{w+20,A4,.58f},
    {f,Dm,.54f,1},{f+6,C2,.49f},{f+12,Bb,.56f},{f+18,Gm,.64f},
    {f+24,Eb,.69f},{f+29,Ab,.76f},{f+34,Am,.83f},
    {d,Dm,.96f,1},{d+6,F,.79f},{d+12,Bb,.83f},{d+18,Gm,.93f,1},
    {d+24,C2,.82f},{d+30,Am,.81f},{d+37,A4,.62f},
    {l,D5,.48f},{l+7,B9,.39f},{l+14,G9,.48f},{l+21,Em,.57f},
    {l+27,C9,.71f,1},{l+33,Dg,.55f},{l+39,Gm,.56f},{l+45,A4,.63f},
    {j,D5,.75f},{j+7,G9,.73f},{j+14,Df,.77f},{j+21,Em,.83f},
    {j+28,C9,.93f,1},{j+35,G9,.84f},{j+41,B9,.9f},{j+46,Es,1.f,1},
    {j+51,A4,.94f},{e,D,.87f,1},{e+6,Dg,.67f},{e+12,D5,.48f},
    {e+18,D5,.25f},{e+22,D,0}
  };
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [t,h,g,accent,air]=bars[i];
    const float span=bars[i+1].t-t;
    const bool inflow=t>=w&&t<l;
    foundation(t,h.b,span,g*(inflow?.128f:.104f),1.37f);
    for(int k=0;k<5;k++){
      const float pan[]={-.29f,.39f,-.61f,.58f,.12f};
      float weight=.049f-.0067f*k;
      if(inflow&&k>=3)weight*=.72f;
      strings(t-.31f+.089f*k,h.p[k],span+.44f,g*weight,pan[k],1.38f,.79f);
    }
    if(accent){
      drum(t+.09f,g*.078f,hz(h.b),1.87f);
      brass(t+.18f,h.b+12,span+.47f,g*.055f,-.13f);
    }
    if(t>=a-23&&t<w){
      const int left[]={0,2,3,1,2,4};
      for(int k=0;k<6;k++){
        float p=.46f*sincy((t-a+span*k/6)/36.f);
        keys(t+k*span/6,h.p[left[k]],g*(k%3?.018f:.026f),p,1.86f,true);
        if(k%2==0)keys(t+(k+.52f)*span/6,h.p[left[5-k]]+12,g*.013f,-p,1.51f);
      }
    }
    if(inflow){
      // A 5:3 cross-rhythm tightens into 7:3 at the bright inner edge.
      int n=t<d-10?5:7;
      const int pattern[]={0,2,1,3,2,4,3};
      for(int k=0;k<n;k++){
        float age=span*k/n;
        float pan=.59f*sincy((t+age-d)*.157f);
        keys(t+age,h.p[pattern[k]],g*(k?.017f:.029f),pan,1.13f,false);
      }
      for(int k=0;k<3;k++)keys(t+(k+.33f)*span/3,h.p[1]+12,g*.014f,-.33f,.95f,true);
    }
    if(t>=j+14&&t<e+6){
      brass(t+.23f,h.p[2],span+.27f,.042f*g,.29f);
      for(int k=0;k<5;k++)keys(t+k*.32f,h.p[k]+12,.021f*g,-.57f+.28f*k,2.f,true);
    }
  }
  const int call[]={62,69,76,78};
  for(int k=0;k<4;k++){
    echoKey(a-63.2f+4.7f*k,call[k],.028f,-.58f+.27f*k,2.87f,2.45f);
    echoKey(a-43.6f+4.7f*k,call[3-k]-12,.024f,.53f-.27f*k,2.45f,2.63f);
    echoKey(l+1.21f+k*3.8f,call[k]+12,.028f,.57f-.36f*k,2.08f,1.96f);
    echoKey(l+21.32f+k*3.8f,call[3-k],.029f,-.57f+.36f*k,2.08f,1.96f);
    echoKey(e+.72f+k*4.66f,call[k],.039f-.004f*k,.39f-.27f*k,1.86f,2.31f);
  }
  // Two slowly beating resonators complete opposite arcs about the centre.
  Phasor thin,round,bright,fifth;
  note(a,36,[&](int i,float t){
    float p=sincy(t/36),v=sincy(t/36+.25f),rise=smooth(t*.24f)*smooth((36-t)*.22f);
    float high=thin.next(hz(81)*(1+.0047f*v))+.17f*bright.next(hz(93)*(1+.0047f*v));
    float low=round.next(hz(50)*(1-.0027f*v))+.32f*fifth.next(hz(57)*(1-.0027f*v));
    put(i,(Voice(p*.62f,.014f)*high+Voice(-p*.56f,.034f)*low)*rise,.64f);
  });
  const int arch[]={57,62,64,69,67,66,64,62,59,57,54,52};
  for(int i=0;i<12;i++)brass(a+1.2f+5.89f*i,arch[i],6.1f,.044f,i%2?.28f:-.14f);
  const int walk[]={50,53,57,55,48,52,57};
  for(int i=0;i<7;i++)brass(d+.6f+6.f*i,walk[i],6.54f,.049f,i%2?.31f:-.21f);
  glassPair(l+1,69,16,.033f,.0071f);
  glassPair(l+13,76,13,.026f,.0067f);
  glassPair(l+23,62,18,.042f,.0062f);
  bowedGlass(a-49,69,18,.009f,.47f);
  bowedGlass(a-40,62,16,.012f,-.39f);
  bowedGlass(b+12,76,14,.021f,.24f);
  bowedGlass(l+41,69,12,.013f,-.24f);
  const int climb[]={57,59,62,64,67,66,69,71,69,66,64,62};
  for(int k=0;k<12;k++){
    brass(j+1.1f+4.98f*k,climb[k],5.42f,.052f,.18f);
    if(k>3)bowedGlass(j+1.4f+4.98f*k,climb[k]+12,5.94f,.018f,-.22f);
  }
  wash(a-19,a-11,a-4,.013f,-.32f);
  wash(b+9,b+25,b+43,.021f,.21f);
  wash(w+3,w+14,w+25,.017f,-.26f);
  wash(d-9,d+2,d+9,.014f,.21f);
  wash(j+17,j+28,j+43,.015f,-.19f);
  wash(e,e+8,e+17,.012f,.21f);
}
