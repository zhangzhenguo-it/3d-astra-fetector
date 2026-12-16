// Earthlight VIII • Echoes. The same five notes reach us at different
// intervals in the dust, the inner web and the gravitational redshift.
// This is a score. No pulse frequency has been assigned to the CCO.
void cassiopeia(){
  const float a=shellTime,e=echoTime,h=shockTime,x=ejectaTime,w=webTime;
  const float f=coreFlight,c=coreTime,b=carbonTime,l=bendingTime,r=returnTime,z=starTime;
  const Cue bars[]={
    {outwardTime+17,Dg,.37f},{a-67,B9,.41f},{a-59,Es,.33f},{a-51,Em,.26f},
    {a-42,C9,.31f},{a-34,G9,.39f},{a-26,Df,.52f},{a-18,Gm,.59f},{a-11,Bb,.62f},{a-5,A4,.71f},
    {a,Dm,.85f,1},{a+7,F,.83f},{a+13,C9,.78f},{a+20,Gm,.89f},
    {a+27,Bb,.97f,1},{a+34,A4,.66f},
    {e,Es,.46f},{e+7,Em,.39f},{e+14,G9,.49f},{e+20,B9,.44f},{e+25,Es,.62f},
    {h,D5,.72f},{h+6,F,.78f},{h+12,C2,.83f},{h+18,Eb,.88f,1},
    {h+23,Ab,.92f},{h+28,Gm,.97f,1},{h+34,A4,.71f},
    {x,Dm,.79f},{x+6,C9,.72f},{x+11,Bb,.78f},{x+16,F,.69f},
    {x+22,Ab,.71f},{x+28,Eb,.67f},{x+34,Gm,.77f,1},{x+39,A4,.49f},
    {w,D5,.43f},{w+7,C9,.55f},{w+14,Em,.61f},{w+21,Es,.57f},{w+29,Bm,.51f},
    {f,G9,.42f},{f+7,Em,.38f},{f+14,B9,.41f},{f+20,A4,.47f},
    {f+26,Gm,.59f},{f+32,Bb,.64f},{f+37,Am,.61f},{f+42,A4,.26f},
    {c,D5,.98f,1},{c+6,B9,.85f},{c+12,G9,.9f},{c+18,C9,.87f},
    {c+24,Em,.94f,1},{c+29,Gm,.76f},{c+34,A4,.67f},
    {b,D,.62f},{b+7,Db,.57f},{b+14,Dg,.65f},{b+21,C9,.72f},{b+28,B9,.6f},{b+35,Es,.48f},
    {l,Em,.51f},{l+7,Fm,.61f},{l+14,G9,.69f},{l+19,A4,.86f,1},
    {l+25,B9,.77f},{l+31,Gm,.66f},{l+37,Bb,.92f,1},{l+42,A4,.79f},
    {r,D5,.94f,1},{r+6,G9,.87f},{r+13,C9,.74f},{r+20,F,.77f},
    {r+27,Bb,.87f},{r+33,Gm,.96f,1},{r+39,Dm,.81f},{r+45,G9,.84f},{r+50,A4,.98f},
    {z,D,.95f,1},{z+6,Dg,.76f},{z+12,Df,.56f},{z+17,D5,.37f},{z+22,D,0}
  };
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [t,ch,g,accent,air]=bars[i];
    float span=bars[i+1].t-t;
    const bool fibres=t>=h&&t<w;
    const bool slow=t>=e&&t<h;
    foundation(t,ch.b,span,g*(fibres?.124f:.107f),1.34f);
    for(int k=0;k<5;k++){
      float pan[]={.13f,-.36f,.59f,-.61f,.32f};
      strings(t-.28f+.081f*k,ch.p[k],span+.43f,g*(.047f-.0063f*k),
        pan[k],slow?2.14f:1.41f,slow?.52f:.77f);
    }
    if(accent){
      drum(t+.08f,g*.089f,hz(ch.b),1.91f);
      brass(t+.23f,ch.b+12,span+.53f,g*.063f,-.21f);
    }
    if(fibres||(t>=f+7&&t<f+41)||(t>=r+13&&t<z)){
      // Three lines interlock while the craft threads the shell.
      const int index[]={0,2,1,3,2,4,1,3,0};
      int n=fibres?9:t<r?5:7;
      for(int j=0;j<n;j++){
        const float pan=.56f*sincy(.084f*(t-a)+float(j)/n);
        keys(t+j*span/n,ch.p[index[j]],g*(j%3?.017f:.027f),pan,1.56f);
        if(j%3==1)keys(t+(j+.37f)*span/n,ch.p[index[j]]+12,.013f*g,-pan,1.82f,true);
      }
    }
    if((t>=c&&t<b)||(t>=r&&t<=z)){
      for(int j=0;j<4;j++)
        keys(t+.15f+j*.44f,ch.p[j]+12,.022f*g,.61f-.34f*j,2.04f,true);
    }
  }
  const int arc[]={62,69,76,74,71};
  const float redshift=12*std::log2(frequencyRatio);
  for(int i=0;i<5;i++){
    const auto k=arc[i];
    echoKey(a-68+i*4.13f,k,.023f,-.51f+.22f*i,3.6f,2.8f);
    echoKey(a-42+i*3.75f,arc[4-i]-12,.026f,.48f-.23f*i,2.77f,2.37f);
    keys(e+4.1f+i*1.84f,k+12,.029f,-.52f,2.77f,true);
    echoKey(e+8.4f+i*1.84f,k,.032f,.52f,2.91f,2.5f);
    echoKey(w+3.82f*i,k,.032f,.49f-.19f*i,2.1f,2.34f);
    keys(l+26.3f+i*2.41f,k+12,.039f,-.43f,2.31f,true);
    // The second phrase arrives with the frequency ratio of a photon
    // emitted at the chosen radius and received far from the star.
    keys(l+34.7f+i*2.41f,k+12+redshift,.034f,.48f,2.31f,true);
    echoKey(z+.39f+i*3.41f,k,.039f-.003f*i,.24f-.1f*i,1.64f,2.48f);
  }
  const int melody[]={57,62,65,67,64,60,62,57,58,65,69,65};
  for(int i=0;i<12;i++){
    brass(a-3+i*3.49f,melody[i],4.04f,.043f,-.19f);
    brass(c+.62f+i*3.13f,melody[i]+(i==2||i==9||i==11?1:0),3.73f,.053f,.17f);
    bowedGlass(c+.66f+i*3.13f,melody[i]+12,4.85f,.013f,-.31f);
  }
  for(int j=0;j<3;j++){
    glassPair(b+1+10.42f*j,arc[j],17.f,.031f,.004f+.0011f*j);
    bowedGlass(l+4.4f+8.5f*j,arc[j+1],15.f,.023f,.22f-.22f*j);
  }
  const int last[]={50,57,62,64,67,65,60,62,58,62,65,67,69,74};
  for(int i=0;i<14;i++)brass(r+.24f+i*3.87f,last[i],4.48f,.049f,i%2?.28f:-.19f);
  wash(a-15,a-5,a+3,.012f,.32f);
  wash(e+2,e+13,e+26,.009f,-.23f);
  wash(h+10,h+26,h+39,.017f,.18f);
  wash(x+22,x+35,w+5,.016f,-.14f);
  wash(f+28,c-4,c+2,.01f,.21f);
  wash(b+5,b+21,b+36,.014f,-.18f);
  wash(r+25,r+34,r+46,.015f,.14f);
  wash(z+1,z+8,z+18,.01f,-.21f);
}
