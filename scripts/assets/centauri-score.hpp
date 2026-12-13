// Second movement of Earthlight. Rests in each voice allow the three
// independent calls to be heard together in the final system shot.
void centauri(){
  const Cue bars[]={
    // A very long coast. Let the tail of the home chord continue.
    {806,Db,.34f},{815,B9,.41f},{823,G9,.48f},{831,Em,.46f},
    {838,Dg,.56f,1},{844,A4,.68f,1},
    // The red star and a single short flare
    {850,Dm,.82f,2},{855.5f,Bb,.9f,1},{861.25f,C9,1.02f,6},{866.75f,Dm,.78f,2},
    {872,Gm,.63f},{879,A4,.46f},{887,F,.39f},
    // Dark rock, then an icy limb
    {895,Am,.58f,5},{900.5f,F,.54f,5},{906,Em,.63f,5},
    {911.5f,Dm,.57f,5},{917,C2,.45f},{925,G,.36f},
    {933,Em,.43f},{939,Df,.59f,2},{945,G9,.74f,2},{951,B9,.61f},
    // Twelve thousand AU out to the binary
    {959,Es,.4f},{967,Db,.36f},{975,G9,.48f},{983,Em,.57f,2},{991,A4,.67f,2},
    // Two timbres for the two components
    {999,D,.97f,1},{1005,Df,.79f},{1011,Bm,.86f,1},{1017,G9,.71f},
    {1023,A4,.57f,2},{1030,B9,.53f},{1036,Em,.62f,2},
    {1043,G9,.77f,2},{1049,Df,.86f,6},{1055,Em,.88f,6},{1061,A4,.75f,2},
    // The primary, the companion and the distant third light
    {1067,Bm,.63f},{1073,G9,.84f,1},{1079,D,.91f,1},{1085,Em,.98f,6},
    {1091,Bm,1.01f,6},{1097,A4,.82f,2},{1101,G9,.68f},
    {1105,G,.52f},{1110.5f,Em,.49f},{1116,A4,.41f},{1120,D,.42f},{1126,D,0}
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
        int key=h.p[order[(i+j)%12]]+(k==5?0:12);
        keys(t+len*j/n,key,g*(j%3?.019f:.031f),.41f*sincy(t+j*.209f),len/n*1.6f,k!=5);
      }
    }else if(k==0&&t<1000){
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
  red(819,71,.032f);red(850.13f,74,.055f);red(866.97f,74,.05f);
  red(896,69,.042f);red(934,76,.034f);red(946,71,.034f);red(975,71,.026f);
  gold(999,62,.061f);gold(1011,59,.053f);amber(1043,67,.047f);amber(1050,62,.041f);
  gold(1073,55,.052f);amber(1079,62,.043f);red(1085,76,.041f);
  // A sustained B-minor triad, passing from one side of the field to the other.
  gold(1091,59,.056f);amber(1091.5f,62,.043f);red(1092.25f,71,.043f);
  red(1111.12f,64,.024f);
  echoKey(1116.52f,69,.031f,-.2f,1.375f,2.1f,true);
  echoKey(1120.34f,62,.039f,.19f,1.375f,2.74f,false);
  wash(857.46f,861.34f,865.4f,.078f,-.19f);
  wash(1073.1f,1086.f,1099.f,.066f,.09f);
}
