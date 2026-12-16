// Earthlight VI • The Red Shoulder. A distant fourth grows into two
// concentric lines of horns. At minimum light only the first two notes
// of the call remain. All event times come from the stellar clock.
void betelgeuse(){
  const auto oldState=state;
  state=0x0a10f194;
  const float a=redTime,c=cellTime,b=burstTime,p=burstPeakTime,
    d=dustTime,m=dimTime,v=dimMinimum,r=recoverTime,e=redDeparture;
  const Cue bars[]={
    {giantDeparture+22,D5,.34f},{a-44,Bm,.26f},{a-36,Es,.24f},
    {a-27,Em,.31f},{a-20,C9,.42f},{a-14,Gm,.58f},{a-8,A4,.75f},
    {a,Dm,.89f,1},{a+7,Bb,.79f},{a+14,C2,.84f},{a+21,Gm,.72f},
    {a+28,Am,.63f},{c,Dm,.66f},{c+8,F,.71f},{c+16,C2,.72f},
    {c+23,Gm,.8f},{c+30,Eb,.81f},{c+37,Bb,.74f},
    {b,Dm,.73f,1},{b+6,C2,.77f},{b+12,Gm,.84f},{b+17,Bb,.91f},
    {p-3,A4,.95f},{p,Dm,1.f,2},{p+6,F,.96f},{p+11,Bb,.94f,1},
    {p+16,C2,.85f},{d,Gm,.77f},{d+7,Eb,.69f},{d+14,Bb,.65f},
    {d+22,Am,.58f},{d+30,Dm,.49f},{m,C2,.42f},{m+8,Gm,.37f},
    {m+16,Dm,.28f},{v,D5,.16f},{v+8,Es,.23f},{r,A4,.4f},
    {r+6,Dg,.57f},{r+12,Bm,.68f},{r+18,G9,.74f},{r+24,A4,.81f},
    {r+30,D,.86f,1},{e,Df,.75f},{e+6,G9,.61f},{e+12,Es,.49f},
    {e+18,A4,.39f},{e+24,D5,0}
  };
  for(size_t i=0;i+1<std::size(bars);i++){
    const auto [t,h,g,accent,air]=bars[i];
    const float span=bars[i+1].t-t;
    float heat=smooth((t-c)/55)*smooth((d+21-t)/35);
    foundation(t,h.b,span,g*(.106f+.024f*heat),1.31f-heat*.66f);
    for(int k=0;k<(t>=m&&t<r?3:5);k++){
      const float pan[]={-.21f,.4f,-.56f,.66f,.17f};
      strings(t-.29f+.07f*k,h.p[k],span+.46f,g*(.05f-.0069f*k),pan[k],
        1.62f-heat*.88f,air+.43f*heat);
    }
    if(accent){
      drum(t,g*.079f,hz(h.b),2.24f);
      brass(t-.17f,h.b+12,span+.3f,g*.055f,-.08f);
    }
    // The two sides of the convection field lift at different rates.
    if(t>=c&&t<d){
      const int up[]={0,1,3,2,4,3,2,1},down[]={4,3,2,3,1,0};
      for(int k=0;k<8;k++)
        keys(t+k*span/8,h.p[up[k]],g*(k%4?.018f:.031f),-.58f+.06f*k,1.14f);
      for(int k=0;k<6;k++)
        keys(t+(k+.5f)*span/6,h.p[down[k]]+12,g*.013f,.63f-.055f*k,1.42f,true);
    }
    if(t>=d&&t<m){
      for(int k=0;k<5;k++)
        echoKey(t+.61f*k,h.p[4-k]+12,g*.017f,.52f-.23f*k,1.25f,1.84f);
    }
    if(t>=r&&t<e+6){
      for(int k=0;k<5;k++)keys(t+.69f*k,h.p[k],.026f*g,-.45f+.2f*k,2.34f);
    }
  }
  const int call[]={57,62,69,65};
  for(int k=0;k<4;k++){
    echoKey(a-46.8f+k*4.91f,call[k],.028f,.55f-.33f*k,2.63f,2.75f);
    echoKey(a-20.f+k*3.13f,call[3-k]+12,.023f,-.41f+.22f*k,2.24f,1.74f);
    echoKey(e+2.4f+4.83f*k,call[k]+(k==3?1:0),.037f-.003f*k,-.35f+.22f*k,1.85f,2.24f);
  }
  const int rise[]={57,62,69,65,64,62,67,62,60,57};
  for(int k=0;k<10;k++)
    brass(a+.54f+k*3.48f,rise[k],3.91f,.049f,k%2?.32f:-.22f);
  bowedGlass(a+14,74,12,.017f,.4f);
  bowedGlass(c+4,69,14,.016f,-.38f);
  const int crest[]={50,57,55,60,62,67,65,69,69,74,72,69,65,70,67};
  for(int k=0;k<15;k++){
    const float t=p+3*(k-8);
    brass(t-.32f,crest[k],3.46f,.045f+.011f*smooth(k*.14f),.28f);
    if(k>=4)brass(t-.03f,crest[k]-12,3.2f,.047f,-.39f);
  }
  // A single rolling swell reaches the point at which the sheet of
  // plasma opens. Let the upper harmonics die before the dust forms.
  for(int k=0;k<8;k++){
    drum(p-.24f*k*k,k?.048f-.003f*k:.097f,k%2?55.f:73.416f,1.43f);
    strings(p-.67f+.16f*k,Dm.p[k%5]+12,6.8f-k*.35f,.019f,-.71f+.2f*k,.59f,1.1f);
  }
  glassPair(d+6,74,15,.021f,.0033f);
  bowedGlass(m+2,69,15,.013f,-.42f);
  echoKey(v-6,57,.019f,.33f,3.03f,2.75f);
  echoKey(v,62,.021f,-.25f,3.12f,3.61f);
  bowedGlass(v+4,69,14,.01f,.3f);
  const int returnLine[]={57,62,66,69,71,69,67,62,64,69,66,62};
  for(int k=0;k<12;k++)
    brass(r+.29f+3.01f*k,returnLine[k],3.45f,.026f+.023f*smooth(k/6.f),-.19f);
  wash(a-17,a-5,a+8,.017f,-.28f);
  wash(c+3,c+18,c+32,.016f,.24f);
  wash(b+5,p,p+21,.024f,-.15f);
  wash(r+17,r+30,e+11,.018f,.28f);
  state=oldState;
}
