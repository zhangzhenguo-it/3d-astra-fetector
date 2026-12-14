// Earthlight V. At the turn, widen the intervals in the last phrase of
// Sirius. A slow swell under the cell field follows the photometric mode
// on the accelerated stellar clock. Leave the last cadence open.
void arcturus(){
  const float turn=giantTurn,a=giantTime,leave=giantDeparture;
  const Cue bars[]={
    {turn+2,Dg,.36f},{turn+7,G9,.46f},{turn+12,Es,.29f},
    {turn+18,Bm,.25f},{a-13,Em,.47f},{a-9,C9,.59f},{a-5,A4,.73f},
    {a,D,.82f,1},{a+7,Df,.75f},{a+13,G9,.83f},{a+20,B9,.87f},
    {a+26,C9,.89f},{a+32,Em,.92f},{a+38,A4,.96f,1},
    {a+44,Am,.79f},{a+50,Es,.67f},{a+56,Fs,.58f},
    {a+62,B9,.76f},{a+69,G9,.64f},{leave,Dg,.56f},
    {leave+6,Em,.48f},{leave+12,A4,.42f},{leave+17,D5,.32f},{leave+22,D,0}
  };
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [t,h,g,accent,air]=bars[i];
    const float span=bars[i+1].t-t;
    foundation(t,h.b,span,.114f*g,1.36f);
    for(int j=0;j<5;j++){
      const float pan[]={.16f,-.53f,.46f,-.23f,.6f};
      strings(t-.38f+.07f*j,h.p[j],span+.47f,g*(.052f-.0071f*j),pan[j],1.53f,.84f);
    }
    if(accent){
      drum(t+.09f,g*.069f,hz(h.b),1.93f);
      brass(t+.19f,h.b+12,span+.51f,g*.048f,-.16f);
    }
    if(t>=a-13&&t<a+32){
      const int rise[]={0,2,1,3,2,4,1,3};
      for(int k=0;k<8;k++)keys(t+k*span/8,h.p[rise[k]],g*(k%4?.014f:.024f),-.46f+.13f*k,1.28f,true);
    }
  }
  const int call[]={62,69,76,71};
  for(int i=0;i<4;i++){
    echoKey(turn+2.6f+2.73f*i,call[i],.031f,-.39f+.27f*i,1.81f,2.28f);
    echoKey(turn+16.2f+2.35f*i,call[3-i],.027f,.42f-.22f*i,1.73f,2.17f,true);
    echoKey(leave+1.3f+5.27f*i,call[i],.039f-.004f*i,.4f-.21f*i,1.57f,2.14f);
  }
  bowedGlass(turn+11.7f,71,9,.018f,-.51f);
  bowedGlass(turn+16,66,9,.014f,.46f);
  const int hymn[]={57,62,66,64,59,55,60,64,69,67,62,59};
  for(int i=0;i<12;i++)
    brass(a+1.72f+4.36f*i,hymn[i],4.86f,.047f+.009f*sincy(.084f*i),i%2?.27f:-.18f);
  Phasor low,high,fifth;
  note(a,75,[&](int i,float t){
    float swell=.5f+.5f*sincy(t/giantBeat);
    float env=smooth(t*.13f)*smooth((75-t)*.1f);
    float root=hz(38)*(1+.0023f*sincy(t/giantBeat-.25f));
    float tone=.72f*low.next(root)+.27f*high.next(2*root)+.14f*fifth.next(3*root);
    put(i,Voice(.24f*sincy(t/giantBeat),(.009f+.028f*swell)*env)*tone,.64f);
  });
  bowedGlass(a+54,69,11,.019f,.36f);
  brass(a+62,62,6.7f,.052f,-.21f);
  brass(a+69,57,7.85f,.043f,.14f);
  wash(turn+.5f,turn+4,turn+10,.016f,.27f);
  wash(a-14,a-9,a-3,.018f,-.26f);
  wash(a+29,a+38,a+55,.023f,.24f);
  wash(leave,leave+6,leave+16,.017f,-.19f);
}
