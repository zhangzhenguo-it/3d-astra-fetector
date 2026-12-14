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
  const Cue bars[]={
    {1124,D5,.26f},{1132,Dg,.43f},{1139,Db,.58f,1},{1145,G9,.48f},
    {1153,Em,.35f},{1162,B9,.28f},{1171,Fs,.4f},{1178,Es,.53f},
    {1185,G9,.68f,1},{1193,A4,.77f,2},
    // Long, slow swell across the red photosphere. No repeated flare.
    {1200,Dm,.85f,1},{1206,Bb,.79f},{1212,Gm,.84f,1},{1219,C9,.88f,1},
    {1225,F,.66f},{1231,Am,.47f},{1238,Es,.55f},{1244,Dm,.68f,2},
    // d, a rapidly circling inner world
    {1250,Dg,.78f,2},{1256,Em,.7f,2},{1262,Db,.84f,2},{1269,A4,.67f},
    {1277,Es,.43f},{1284,A4,.51f},{1290,A,.65f,2},
    // b, the rim of the caldera
    {1295,F,.76f,1},{1301,C,.81f},{1307,Gm,.89f,1},{1315,Bb,.74f},
    {1322,C9,.53f},{1330,Am,.5f},{1336,A4,.65f},
    // c, light through layers of dust
    {1342,D,.77f,2},{1349,Df,.79f},{1356,G9,.83f,1},{1363,B9,.71f},
    {1370,Em,.51f},{1377,G,.55f},{1384,A4,.64f},
    // e, frost in the long shadows
    {1390,Db,.74f},{1397,Bm,.73f},{1404,G9,.84f,2},{1411,Es,.71f},
    // The four orbits share a pedal point.
    {1419,D5,.74f},{1426,Dg,.83f},{1432,Db,.89f,1},{1438,D,.97f,1},
    {1444,A4,.78f},{siriusStart,G9,.58f},{siriusStart+3.5f,A4,.41f},{siriusTurn,D,0}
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
    }else if(t<1419){
      bowedGlass(t+.22f,h.p[3]+12,span+.26f,g*.03f,.49f*sincy(t*.05f));
    }
  }
  // Seed the earlier solo voices at their original position in the noise
  // stream so edits to the departure bars cannot change the planet flybys.
  state=0x420a12c1;
  // An isolated exchange in the deep field, then the low register of the star.
  echoKey(1137,69,.039f,-.48f,1.34f,1.72f);
  echoKey(1142,76,.038f,.32f,1.67f,1.82f);
  bowedGlass(1155,62,10,.019f,-.51f);
  bowedGlass(1163,69,9,.015f,.49f);
  for(int j=0;j<4;j++)echoKey(1184+j*2.43f,D.p[j+1]+12,.037f,-.54f+.31f*j,1.27f,1.42f);
  brass(1200.41f,50,6.54f,.063f,-.19f);
  brass(1206.1f,53,6.82f,.051f,.15f);
  brass(1212.41f,55,6.84f,.065f,.03f);
  wash(1193,1203,1217,.034f,-.13f);
  wash(1216,1220,1228,.036f,.31f);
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
    for(float t=1422+n*.75f;t<1447;t+=period)figure(n,t,n?.78f:.57f);
  }
  wash(1424,1437,1449,.046f,.18f);
  const int home[]={62,69,76,78};
  for(int j=0;j<4;j++)echoKey(siriusStart+.65f+j*1.45f,home[j],.042f-.004f*j,-.3f+j*.2f,1.49f,1.82f);
  bowedGlass(siriusStart+3,69,5,.019f,-.14f);
  echoKey(siriusTurn-.4f,62,.027f,.13f,1.17f,2.23f);
}
