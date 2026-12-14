// Earthlight III. The fifth heard at the end of the Centauri movement
// gradually comes into focus. Four short figures, one for each planet,
// return together with their relative periods in the orbital pullback.
void bowedGlass(float at,float midi,float length,float gain,float pan){
  const float f=hz(midi),phase=rand01();
  Phasor a,b,edge;
  const Voice left(pan-.13f,gain),right(pan+.13f,gain);
  note(at,length,[&](int i,float t){
    float wind=sincy(.14f*t+phase),rise=smooth(t/(.28f*length));
    float envelope=rise*smooth((length-t)/(.48f*length));
    float bend=.0018f*sincy(.19f*t+phase)+.0008f*sincy(4.11f*t)*rise;
    float u=a.next(f*(1+bend))+.21f*sincy(a.p*2.f);
    float v=b.next(f*(1.0026f+bend*.89f))+.16f*sincy(b.p*3.f);
    float w=edge.next(f*(2.756f+.0013f*wind))*.091f*rise;
    put(i,(left*(u+w)+right*(v+w))*(.52f*envelope*(.92f+.08f*wind)),.79f);
  });
}
void barnard(){
  const float turn=barnardTurn,b=barnardTime;
  const Cue bars[]={
    {turn-.5f,D5,.28f},{turn+2.7f,Db,.51f,1},{turn+6,Em,.32f},
    {turn+9.2f,B9,.29f},{b-5.5f,G9,.54f},{b-3,A4,.71f,2},
    // Long, slow swell across the red photosphere. No repeated flare.
    {b,Dm,.85f,1},{b+6,Bb,.79f},{b+12,Gm,.84f,1},{b+19,C9,.88f,1},
    {b+25,F,.66f},{b+31,Am,.47f},{b+38,Es,.55f},{b+44,Dm,.68f,2},
    // d, a rapidly circling inner world
    {planetArrivals[0],Dg,.78f,2},{planetArrivals[0]+6,Em,.7f,2},{planetArrivals[0]+12,Db,.84f,2},{planetArrivals[0]+19,A4,.67f},
    {planetArrivals[0]+27,Es,.43f},{planetArrivals[0]+34,A4,.51f},{planetArrivals[0]+40,A,.65f,2},
    // b, the rim of the caldera
    {planetArrivals[1],F,.76f,1},{planetArrivals[1]+6,C,.81f},{planetArrivals[1]+12,Gm,.89f,1},{planetArrivals[1]+20,Bb,.74f},
    {planetArrivals[1]+27,C9,.53f},{planetArrivals[1]+35,Am,.5f},{planetArrivals[1]+41,A4,.65f},
    // c, light through layers of dust
    {planetArrivals[2],D,.77f,2},{planetArrivals[2]+7,Df,.79f},{planetArrivals[2]+14,G9,.83f,1},{planetArrivals[2]+21,B9,.71f},
    {planetArrivals[2]+28,Em,.51f},{planetArrivals[2]+35,G,.55f},{planetArrivals[2]+42,A4,.64f},
    // e, frost in the long shadows
    {planetArrivals[3],Db,.74f},{planetArrivals[3]+7,Bm,.73f},{planetArrivals[3]+14,G9,.84f,2},{planetArrivals[3]+21,Es,.71f},
    // The four orbits share a pedal point.
    {quartetTime,D5,.74f},{quartetTime+7,Dg,.83f},{quartetTime+13,Db,.89f,1},{quartetTime+19,D,.97f,1},
    {quartetTime+25,A4,.78f},{siriusStart,G9,.58f},{siriusStart+3.5f,A4,.41f},{siriusTurn,D,0}
  };
  const int fingers[]={0,2,3,1,2,4,3,2};
  const float levels[]={.056f,.045f,.039f,.03f,.018f};
  const float seat[]={-.31f,.28f,-.37f,.45f,.08f};
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [t,h,g,kind,brightness]=bars[i];
    const float span=bars[i+1].t-t,attack=kind?.87f:1.48f;
    foundation(t,h.b,span,g*.108f,attack*.68f);
    for(int j=0;j<5;j++){
      strings(t-.37f+j*.062f,h.p[j],span+.36f,g*levels[j],seat[j],attack+.05f*j,brightness);
    }
    if(kind==1){
      brass(t+.14f,h.b+12,span*.93f,g*.054f,.06f);
      drum(t,g*.071f,hz(h.b),1.31f);
    }else if(kind==2){
      for(int j=0;j<8;j++)keys(t+j*span/8,h.p[fingers[j]]+(j%3?0:12),
        (j%2?.019f:.036f)*g,-.51f+j*.14f,span*.18f);
    }else if(t<quartetTime){
      bowedGlass(t+.22f,h.p[3]+12,span+.26f,g*.03f,.49f*sincy(t*.05f));
    }
  }
  // Seed the earlier solo voices at their original position in the noise
  // stream so edits to the departure bars cannot change the planet flybys.
  state=0x420a12c1;
  // An isolated exchange in the deep field, then the low register of the star.
  echoKey(turn+2.11f,69,.039f,-.48f,1.34f,1.72f);
  echoKey(turn+3.76f,76,.038f,.32f,1.67f,1.82f);
  bowedGlass(turn+5.4f,62,5.9f,.019f,-.51f);
  bowedGlass(turn+7.9f,69,5.4f,.015f,.49f);
  for(int j=0;j<4;j++)echoKey(b-6.15f+j*1.15f,D.p[j+1]+12,.037f,-.54f+.31f*j,1.27f,1.42f);
  brass(b+0.41f,50,6.54f,.063f,-.19f);
  brass(b+6.1f,53,6.82f,.051f,.15f);
  brass(b+12.41f,55,6.84f,.065f,.03f);
  wash(b-3.5f,b+3,b+17,.034f,-.13f);
  wash(b+16,b+20,b+28,.036f,.31f);
  const auto figure=[](int n,float at,float gain){
    const int key[]={62,57,64,69};
    const float pos[]={-.57f,.22f,.49f,-.19f};
    const int m=key[n];
    if(n==0){
      keys(at,m+12,.045f*gain,pos[n],1.18f,true);
      keys(at+.49f,m+19,.026f*gain,pos[n]+.19f,.72f);
    }else if(n==1){
      brass(at,m,2.35f,.045f*gain,pos[n]);
      keys(at+.63f,m+12,.033f*gain,pos[n]-.2f,1.15f);
    }else if(n==2){
      bowedGlass(at,m+12,3.77f,.036f*gain,pos[n]);
      keys(at+1.22f,m,.032f*gain,pos[n],1.74f);
    }else{
      echoKey(at,m,.055f*gain,pos[n],1.15f,1.97f);
      bowedGlass(at+.91f,m+12,4.77f,.022f*gain,.5f);
    }
  };
  for(int n=0;n<4;n++){
    const float period=planetDays[n];
    for(int j=0;j<4;++j)figure(n,planetArrivals[n]+1.16f+j*period,.98f-.093f*j);
    for(float t=quartetTime+3+n*.75f;t<quartetTime+28;t+=period)figure(n,t,n?.78f:.57f);
  }
  wash(quartetTime+5,quartetTime+18,quartetTime+30,.046f,.18f);
  const int home[]={62,69,76,78};
  for(int j=0;j<4;j++)echoKey(siriusStart+.65f+j*1.45f,home[j],.042f-.004f*j,-.3f+j*.2f,1.49f,1.82f);
  bowedGlass(siriusStart+3,69,5,.019f,-.14f);
  echoKey(siriusTurn-.4f,62,.027f,.13f,1.17f,2.23f);
}
