// Second movement of Earthlight. Rests in each voice allow the three
// independent calls to be heard together in the final system shot.
void centauri(){
  const float p=proximaTime,turn=proximaTurn,out=barnardStart;
  const Cue bars[]={
    // Draw back into a quiet open fifth, then resolve at the first red limb.
    {turn,D5,.37f},{turn+4,B9,.34f},{p-6,Em,.47f},{p-3,A4,.66f,1},
    // The red star and a single short flare
    {p,Dm,.82f,2},{p+5.5f,Bb,.9f,1},{p+11.25f,C9,1.02f,6},{p+16.75f,Dm,.78f,2},
    {p+22,Gm,.63f},{p+29,A4,.46f},{p+37,F,.39f},
    // Dark rock, then an icy limb
    {p+45,Am,.58f,5},{p+50.5f,F,.54f,5},{p+56,Em,.63f,5},
    {p+61.5f,Dm,.57f,5},{p+67,C2,.45f},{p+75,G,.36f},
    {p+83,Em,.43f},{p+89,Df,.59f,2},{p+95,G9,.74f,2},{p+101,B9,.61f},
    // Twelve thousand AU out to the binary
    {p+109,Es,.4f},{p+117,Db,.36f},{p+125,G9,.48f},{p+133,Em,.57f,2},{p+141,A4,.67f,2},
    // Two timbres for the two components
    {p+149,D,.97f,1},{p+155,Df,.79f},{p+161,Bm,.86f,1},{p+167,G9,.71f},
    {p+173,A4,.57f,2},{p+180,B9,.53f},{p+186,Em,.62f,2},
    {p+193,G9,.77f,2},{p+199,Df,.86f,6},{p+205,Em,.88f,6},{p+211,A4,.75f,2},
    // The primary, the companion and the distant third light
    {tripleTime,Bm,.63f},{tripleTime+6,G9,.84f,1},{tripleTime+12,D,.91f,1},{tripleTime+18,Em,.98f,6},
    {tripleTime+24,Bm,1.01f,6},{tripleTime+30,A4,.82f,2},{tripleTime+34,G9,.68f},
    {out,G,.52f},{out+3.5f,A4,.41f},{barnardTurn+.5f,D,0}
  };
  const float pan[]={-.23f,.26f,-.41f,.44f,.04f};
  const float gain[]={.054f,.043f,.037f,.031f,.019f};
  const int order[]={0,3,1,4,2,3,0,2,4,1,3,2};
  for(size_t i=0;i+1<std::size(bars);i++){
    auto [t,h,g,k,brightness]=bars[i];
    float len=bars[i+1].t-t,attack=k==1?.77f:k==6?.63f:1.57f;
    foundation(t,h.b,len,.109f*g,attack*.71f);
    for(int j=0;j<5;j++)
      strings(t-.54f+j*.069f,h.p[j],len+.38f,g*gain[j],pan[j],attack+.037f*j,brightness);
    if(k==1||k==6){
      brass(t,h.b+12,len*.92f,.056f*g,-.1f);
      drum(t,.084f*g,hz(h.b),1.19f);
    }
    if(k==6||k==2||k==5){
      const int n=k==5?7:12;
      for(int j=0;j<n;j++){
        int key=h.p[order[(i+j+2)%12]]+(k==5?0:12);
        keys(t+len*j/n,key,g*(j%3?.019f:.031f),.41f*sincy(t+j*.209f),len/n*1.6f,k!=5);
      }
    }else if(k==0&&t<p+150){
      echoKey(t+len*.31f,h.p[3]+12,g*.041f,-.32f,.87f,1.48f,true);
      echoKey(t+len*.58f,h.p[2]+12,g*.039f,.29f,1.07f,1.83f,true);
    }
  }
  auto red=[](float t,int first,float g){
    for(int n=0;n<3;n++)echoKey(t+n*.75f,first+(n==1?7:n==2?3:0),g*(1-.14f*n),-.52f,1.19f,1.29f,true);
  };
  auto gold=[](float t,int first,float g){
    brass(t,first,3.72f,g,.057f);brass(t+3.57f,first+7,2.85f,g*.79f,.09f);
  };
  auto amber=[](float t,int first,float g){
    for(int n=0;n<4;n++)echoKey(t+1.41f*n,first+(n==2?9:n==0?7:n==1?4:2),g,.48f,1.14f,1.23f,false);
  };
  red(turn+3.48f,71,.032f);red(p+0.13f,74,.055f);red(p+16.97f,74,.05f);
  red(p+46,69,.042f);red(p+84,76,.034f);red(p+96,71,.034f);red(p+125,71,.026f);
  gold(p+149,62,.061f);gold(p+161,59,.053f);amber(p+193,67,.047f);amber(p+200,62,.041f);
  gold(tripleTime+6,55,.052f);amber(tripleTime+12,62,.043f);red(tripleTime+18,76,.041f);
  // A sustained B-minor triad, passing from one side of the field to the other.
  gold(tripleTime+24,59,.056f);amber(tripleTime+24.5f,62,.043f);red(tripleTime+25.25f,71,.043f);
  red(out+.58f,64,.024f);
  echoKey(out+3.26f,69,.031f,-.2f,1.375f,2.1f,true);
  echoKey(barnardTurn-.6f,62,.039f,.19f,1.375f,2.74f,false);
  wash(p+7.46f,p+11.34f,p+15.4f,.078f,-.19f);
  wash(tripleTime+6.1f,tripleTime+19,tripleTime+32,.066f,.09f);
}
