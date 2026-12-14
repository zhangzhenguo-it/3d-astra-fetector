// Earthlight IX • First Light. Four voices gather from opposite sides
// of the hall, pass a rising fourth between them and separate again.
void eagle(){
  const float t=eagleTime,k=eagleClusterTime,p=eaglePillarsTime,d=eagleDepthTime;
  const float r=eagleEdgeTime,g=eagleEggsTime,c=eagleCoreTime,a=eagleDiskTime;
  const float h=eagleIgnitionTime,f=eagleFactoryTime,y=eagleYoungTime,j=eagleJetsTime;
  const float s=eagleShockTime,v=eagleVistaTime,z=interstellarTime;
  const Cue bars[]={
    {toEagleTime+18,Bm,.45f},{t-117,G9,.41f},{t-108,Es,.38f},{t-100,Em,.29f},
    {t-91,D5,.26f},{t-81,C9,.33f},{t-71,G,.38f},{t-62,Bm,.42f},{t-53,Es,.53f},
    {t-45,E,.59f},{t-37,C9,.62f},{t-30,G9,.69f},{t-23,A4,.74f},{t-16,D5,.84f,1},
    {t-10,Dg,.47f},{t-4,Df,.55f},{t,G,.85f,1},{t+8,Bm,.78f},{t+16,C9,.81f},{t+24,G9,.75f},
    {k,Em,.72f},{k+7,B9,.66f},{k+13,G,.77f},{k+20,Df,.72f},{k+27,A4,.81f},
    {p,D,1.f,1},{p+8,Db,.87f},{p+16,G9,.78f},{p+23,Es,.63f},{p+30,Em,.76f},
    {d,Bm,.74f},{d+7,G9,.68f},{d+14,C9,.84f},{d+21,Dg,.94f,1},{d+28,G,.83f},{d+34,Df,.68f},
    {r,Em,.59f},{r+6,Gm,.56f},{r+12,Bb,.77f},{r+18,F,.8f},{r+24,A4,.64f},{r+31,Am,.57f},
    {g,Dm,.54f},{g+8,C9,.48f},{g+16,G9,.46f},{g+24,Es,.39f},
    {c,Em,.29f},{c+8,Bm,.33f},{c+15,D5,.43f},{c+21,Df,.53f},{c+28,G,.67f},
    {a,C9,.71f},{a+7,Em,.67f},{a+14,Am,.66f},{a+21,F,.72f},{a+28,G,.82f},{a+35,A4,.89f},
    {h,D5,.87f,1},{h+6,B9,.76f},{h+12,G9,.91f},{h+18,D,1.f,1},{h+24,Db,.93f},{h+30,Dg,.74f},
    {f,G,.65f},{f+7,Gm,.55f},{f+12,Bb,.69f},{f+17,F,.79f},
    {f+23,C9,.91f,1},{f+28,G9,.79f},
    {y,Gm,.55f},{y+6,Bb,.72f},{y+13,F,.71f},{y+20,C9,.8f},{y+26,G,.93f,1},{y+32,Em,.72f},
    {j,Bm,.68f},{j+6,Fs,.64f},{j+12,G9,.71f},{j+18,Df,.76f},{j+24,Es,.86f},{j+30,E,.88f},
    {s,Am,.7f},{s+5,F,.77f},{s+10,Gm,.84f},{s+15,A4,.94f},{s+20,Dm,.99f,1},
    {s+26,Bb,.85f},{s+32,C9,.78f},{v,G,.82f},{v+8,Em,.78f},{v+16,Bm,.86f},
    {v+23,G9,.89f},{v+30,D,1.f,1},{v+38,Dg,.96f},{z,Db,.83f},
    {z+6,Es,.67f},{z+12,Dg,.48f},{z+18,D5,.29f},{z+23,D,0}
  };
  const float pan[]={.11f,-.56f,.64f,-.77f,.38f};
  for(size_t i=0;i+1<std::size(bars);i++){
    const auto [at,ch,gain,hit,air]=bars[i];
    const float span=bars[i+1].t-at;
    const bool interior=at>=g&&at<h+18;
    foundation(at,ch.b,span,gain*(interior?.094f:.111f),1.58f);
    for(int m=0;m<5;m++){
      const float delay=m*.113f;
      strings(at-.33f+delay,ch.p[m],span+.79f,gain*(.041f-.0053f*m),pan[m],interior?1.18f:1.86f,interior?.61f:.78f);
    }
    if(hit){
      brass(at+.13f,ch.b+12,span+1.23f,.054f*gain,.14f);
      drum(at+.084f,.089f*gain,hz(ch.b),1.86f);
    }
    if(at>=p&&at<g){
      const int m=(i+1)%4;
      bowedGlass(at+.73f,ch.p[m]+12,span+.84f,gain*.012f,pan[m]);
      echoKey(at+2.11f,ch.p[(m+1)%4],gain*.021f,pan[(m+1)%4],1.74f,1.82f);
    }
    const bool flow=at>=j&&at<s+20;
    if((at>=c+21&&at<f)||flow){
      const int order[]={0,1,3,2,4,3,2,1};
      const int steps=flow?8:at<a+14?4:at<a+35?6:8;
      for(int m=0;m<steps;m++){
        float beat=at+m*span/steps;
        float az=flow?(m%2?.71f:-.71f):.67f*sincy(.051f*(beat-a));
        const int pitch=ch.p[order[m]];
        keys(beat,pitch,.021f*gain,az,1.57f);
        keys(beat+span*.375f/steps,pitch+12,.009f*gain,-az,1.09f,true);
      }
    }
  }
  // One close voice opens into a wide chord as the neighbouring disks
  // appear. Stagger the entrances, then leave the last turn to the strings.
  const int births[]={62,67,70,74,69,72,76,79};
  for(int i=0;i<8;i++){
    const float beat=f+8.2f+2.09f*i;
    const float side=(i%2?1.f:-1.f)*(.12f+.091f*i);
    bowedGlass(beat,births[i]+12,4.6f,.0105f,side);
    echoKey(beat+.34f,births[i],.019f,side,1.67f,2.27f);
    if(i>1)echoKey(beat+1.16f,births[i]-12,.014f,-side,1.61f,2.62f);
  }
  wash(f+11,f+23,f+31,.006f,-.12f);
  // These parts begin back at the approach to M16. Restore their
  // original noise sequence after arranging the new, later voices.
  state=0xf1905b52;
  const int germ[]={62,67,69,71,74,71,69,66,64,69,67,62};
  for(int i=0;i<12;i++){
    float side=pan[i%4];
    int n=germ[i];
    echoKey(t-119+i*7.44f,n,.021f,side,2.38f,3.1f);
    bowedGlass(t-9.45f+i*3.39f,n+12,6.11f,.012f,side);
    brass(p+.61f+i*3.86f,n-12,5.42f,.051f,side*.57f);
    echoKey(c+1.2f+i*3.56f,n,.024f,-side,1.68f,2.85f);
    glassPair(h+1.9f+i*2.95f,n+12,5.1f,.012f,.0049f);
    brass(v+1.14f+i*3.76f,n-12,5.46f,.047f,side*.53f);
    echoKey(v+1.51f+i*3.76f,n,.032f,-side,2.18f,2.61f);
  }
  for(int i=0;i<4;i++){
    bowedGlass(k+2+i*4.8f,germ[i]+12,10.f,.012f,pan[i]);
    strings(d+3+i*3.54f,germ[i],21.f-i*2.f,.018f,pan[i],3.28f);
    echoKey(z+.17f+3.79f*i,germ[3-i],.034f-.004f*i,-pan[i],1.83f,2.6f);
  }
  wash(t-34,t-22,t-9,.009f,-.14f);
  wash(r+10,r+25,g+6,.012f,.39f);
  wash(a+17,a+28,h+4,.011f,-.37f);
  wash(s-7,s+11,s+23,.009f,.54f);
  wash(s+8,s+20,s+33,.012f,-.53f);
  wash(v+29,z+2,z+14,.01f,.21f);
}
