// Earthlight X · One revolution. The two lines start a fifth apart on
// opposite sides of the hall. Their echoes intertwine at the bow shock.
void pinwheel(){
  const float t=wr104Time,w=wrSpiralTime,b=wrCompanionTime,r=wrShellsTime;
  const float p=wrPairTime,a=wrCarbonTime,o=wrOBTime,s=wrShockTime;
  const float d=wrDustTime,u=wrTurnTime,i=wrTiltTime,v=wrVistaTime,z=interstellarTime;
  const Cue bars[]={
    {toWR104Time+18,D5,.34f},{t-59,B9,.31f},{t-50,Es,.27f},{t-43,Em,.35f},
    {t-38,C9,.41f},{t-30,A4,.48f},{t-22,Bm,.53f},{t-14,Es,.59f},{t-7,G9,.61f},
    {t,Em,.69f},{t+10,G,.74f},{t+19,C9,.77f},{t+29,Dg,.83f},{t+39,A4,.91f},
    {w,D,.95f,1},{w+9,Db,.86f},{w+17,G9,.79f},{w+25,Bm,.74f},{w+33,Es,.78f},{w+42,E,.83f},
    {b,A4,.69f},{b+9,Fm,.55f},{b+18,Df,.51f},{b+27,B9,.6f},{b+36,Es,.69f},
    // Hold a quiet pedal beneath the tilted shells. Leave the return
    // to the two lights free of repeated attacks or a rising ostinato.
    {r,Em,.67f},{r+9,C9,.73f},{r+18,Gm,.78f},{r+27,Bb,.8f},
    {r+36,F,.72f},{r+45,Dm,.61f},{r+54,Gm,.52f},{r+64,Es,.45f},{r+73,A4,.52f},
    {p,Dm,.62f},{p+9,F,.68f},{p+19,C9,.74f},{p+29,G,.79f},{p+39,Gm,.77f},{p+48,A4,.82f},
    {a,Dm,.83f,1},{a+9,Bb,.79f},{a+18,Eb,.71f},{a+27,Gm,.75f},
    {a+37,F,.73f},{a+46,Df,.67f},{a+55,C9,.57f},
    {o,Em,.55f},{o+10,Bm,.59f},{o+19,G9,.66f},{o+29,Df,.75f},{o+40,A4,.71f},{o+50,E,.78f},
    {s,Am,.76f},{s+7,F,.73f},{s+14,Dm,.78f},{s+21,Gm,.86f},{s+28,Bb,.94f,1},
    {s+35,C9,.82f},{s+42,Es,.64f},{s+48,Em,.47f},
    {d,B9,.38f},{d+10,Db,.31f},{d+20,G9,.45f},{d+30,Em,.56f},{d+40,Es,.63f},{d+50,A4,.75f},
    {orbitBeats[0],D,.77f},{orbitBeats[1],Df,.81f},{orbitBeats[2],G9,.83f},{orbitBeats[3],A4,.84f},
    {orbitBeats[4],Bm,.87f},{orbitBeats[5],G,.88f},{orbitBeats[6],C9,.95f},{orbitBeats[7],A4,.99f},
    {i,D,.91f,1},{i+9,Db,.8f},{i+18,Es,.67f},{i+27,Em,.59f},{i+36,C9,.74f},
    {v,G9,.88f},{v+9,Db,.81f},{v+18,Df,.89f},{v+27,Bm,.93f},{v+36,A4,.97f},
    {v+45,D,1.f,1},{v+54,Dg,.91f},{z,G9,.82f},{z+7,Df,.59f},{z+13,D5,.45f},{z+19,D,.3f},{z+24,D,0}
  };
  const float pan[]={-.13f,.46f,-.62f,.71f,-.33f};
  for(size_t n=0;n+1<std::size(bars);n++){
    const auto [at,ch,gain,hit,air]=bars[n];
    const float span=bars[n+1].t-at;
    const bool close=at>=a&&at<d;
    foundation(at,ch.b,span,gain*(close?.119f:.104f),1.29f);
    for(int k=0;k<5;k++){
      strings(at-.31f+k*.09f,ch.p[k],span+.87f,gain*(.041f-.005f*k),pan[k],1.48f,close?.57f:.76f);
    }
    if(hit){
      brass(at+.15f,ch.b+12,span+.96f,.056f*gain,.03f);
      drum(at+.06f,.089f*gain,hz(ch.b),2.1f);
    }
    // Low horn for WC9, bowed glass for the blue star. Hand each the
    // other's motif as the view rounds the cavity between the stars.
    if(at>=p&&at<d){
      float x=at<a?.68f*sincy((at-p)/(a-p)):at<o?-.47f:at<s?.48f:.39f*sincy((at-s)/(d-s));
      if(at<o||at>=s)brass(at+.31f,ch.p[0],span+.87f,gain*.045f,x);
      if(at<a||at>=o)bowedGlass(at+1.1f,ch.p[3]+12,span+.41f,gain*.016f,-x);
      echoKey(at+span*.55f,ch.p[2]+12,gain*.022f,-x,1.18f,2.13f);
    }
    const bool spin=at>=u&&at<i;
    if((at>=t+10&&at<b)||(at>=r&&at<r+36)||(at>=p&&at<a)||(at>=s&&at<d)||spin||(at>=v&&at<z)){
      const int arpeggio[]={0,2,1,3,2,4,3,1};
      const int steps=spin?6:at>=s&&at<d?8:6;
      for(int k=0;k<steps;k++){
        float beat=at+k*span/steps;
        float az=.63f*sincy(spin?((at-u)/(i-u)+k*span/(steps*(i-u))):(beat-w)/51.f);
        int pitch=ch.p[arpeggio[k]];
        keys(beat,pitch,.020f*gain,az,1.77f);
        keys(beat+.46f*span/steps,pitch+12,.009f*gain,-az,1.21f,true);
      }
    }
  }
  const int arc[]={62,69,76,78,74,71,67,69,74};
  for(int k=0;k<9;k++){
    const float side=.76f*sincy(k*.125f);
    echoKey(t-62.4f+k*7.62f,arc[k],.018f,side,2.63f,3.f);
    glassPair(w-7.1f+k*6.27f,arc[k]+12,5.91f,.011f,.004f);
    echoKey(d+1.2f+k*6.85f,arc[8-k],.022f,-side,1.46f,2.31f);
    const float at=orbitBeats[k];
    echoKey(at,arc[k],.031f,side,2.17f,2.73f);
    bowedGlass(at+.2f,arc[k]+12,7.8f,.012f,-side);
    brass(v+1.5f+k*6.62f,arc[k]-12,5.91f,.045f,.5f*side);
    echoKey(v+1.91f+k*6.62f,arc[k],.027f,-side,2.24f,2.91f);
  }
  for(int k=0;k<4;k++){
    bowedGlass(b+2+k*8.9f,arc[k]+12,9.8f,.012f,pan[k]);
    echoKey(z+1.06f+4.36f*k,arc[3-k],.026f-k*.004f,pan[k],2.27f,3.41f);
  }
  wash(t-33,t-15,t+4,.007f,-.28f);
  wash(r-3,r+20,p-7,.006f,.27f);
  wash(a+3,a+32,a+53,.007f,-.44f);
  wash(o+4,o+30,o+53,.006f,.4f);
  wash(s-6,s+27,s+48,.009f,.41f);
  wash(s+12,s+32,d+6,.007f,-.41f);
  wash(v+32,v+45,z+12,.008f,.27f);
}
