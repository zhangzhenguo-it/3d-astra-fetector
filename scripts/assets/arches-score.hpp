// Earthlight XI • A sky full of suns. The far crossing is one voice
// over a pedal. Each new register answers it from a different bearing.
void arches(){
  const float t=archesTime,r=archesRimTime,c=archesCoreTime,b=archesF2Time,
    o=archesBlueTime,w=archesWolfTime,e=archesOrbitTime,f=archesFrontTime,
    h=archesHotTime,g=archesChorusTime,m=archesArcsTime,v=archesVistaTime,z=interstellarTime;
  const Cue bars[]={
    {toArchesTime+19,D5,.32f},{t-131,B9,.28f},{t-118,Bm,.29f},{t-104,Es,.26f},
    {t-91,Em,.32f},{t-78,C9,.34f},{t-66,G9,.4f},{t-55,Dg,.47f},
    {t-45,Db,.44f},{t-35,Bm,.52f},{t-25,A4,.62f},{t-17,Es,.55f},{t-10,D5,.4f},
    {t,D,.58f},{t+10,Df,.59f},{t+19,G9,.62f},{t+28,B9,.71f},{t+37,Es,.82f},
    {r,Em,.82f},{r+9,C9,.81f},{r+18,G,.76f},{r+27,Dg,.78f},{r+36,Bm,.81f},{r+45,A4,.91f},
    {c,D,.98f,1},{c+8,Db,.91f},{c+16,G9,.96f},{c+24,E,.94f},{c+32,Fm,.89f},
    {c+39,A4,.93f},{c+46,Es,.81f},{c+54,Em,.67f},
    {b,C9,.61f},{b+10,G,.54f},{b+20,Dg,.44f},{b+31,Bm,.41f},
    {b+41,Fs,.43f},{b+51,Db,.49f},{b+57,Es,.57f},
    {o,E,.63f},{o+9,Fm,.74f},{o+18,Df,.81f},{o+27,A,.87f},{o+36,Db,.77f},{o+46,G9,.61f},
    {w,Em,.58f},{w+9,Am,.63f},{w+18,F,.78f},{w+27,Dm,.87f},{w+36,Bb,.85f},
    {w+44,Gm,.77f},{w+54,Es,.59f},
    {e,D5,.62f},{conjunctions[0],Bm,.44f},{e+16,Df,.65f},{e+26,G9,.72f},
    {e+36,Es,.7f},{conjunctions[1],Em,.49f},{e+54,C9,.65f},{e+63,A4,.83f},
    {f,Dm,.86f},{f+8,F,.91f},{f+16,Gm,.88f},{f+24,Eb,.93f,1},{f+31,Bb,.85f},
    {f+38,Am,.73f},{f+46,Es,.52f},{h,Em,.47f},{h+11,C9,.43f},{h+22,Dg,.51f},
    {h+32,Bm,.55f},{h+42,A4,.63f},{h+52,Es,.67f},
    {g,E,.77f},{g+9,A,.85f},{g+18,Fm,.81f},{g+28,Df,.84f},{g+38,D,.92f,1},{g+48,G9,.83f},
    {m,C9,.65f},{m+10,G,.61f},{m+20,Em,.58f},{m+29,Db,.67f},{m+37,Bm,.71f},{m+45,A4,.88f},
    {v,D,.97f,1},{v+9,Df,.93f},{v+18,G9,1.f},{v+27,E,.97f},{v+36,A4,1.f},
    {v+45,D,1.f,1},{v+54,Dg,.86f},{z,Db,.71f},{z+7,G9,.54f},{z+13,D5,.44f},
    {z+19,D,.28f},{z+24,D,0}
  };
  const float pans[]={.02f,-.42f,.51f,-.74f,.78f};
  for(size_t j=0;j+1<std::size(bars);j++){
    const auto [at,ch,gain,hit,air]=bars[j];
    const float span=bars[j+1].t-at;
    const bool mass=(at>=r&&at<b)||(at>=g&&at<z);
    foundation(at,ch.b,span,gain*.106f,1.45f);
    for(int k=0;k<5;k++){
      strings(at-.36f+.136f*k,ch.p[k],span+1.04f,gain*(.039f-.004f*k),pans[k],1.61f,mass?.84f:.57f);
    }
    if(hit){
      drum(at+.06f,gain*.086f,hz(ch.b),2.14f);
      brass(at+.22f,ch.b+12,span+.61f,gain*.049f,-.06f);
    }
    if(at<o||at>=h){
      const int steps=at<t?1:mass?9:at<b?5:3;
      const int walk[]={2,0,3,1,4,2,1,3,4};
      for(int k=0;k<steps;k++){
        float age=at+span*k/steps,side=.74f*sincy(age/39.f+.19f*k);
        int pitch=ch.p[walk[k]];
        echoKey(age+.24f,pitch+12,.014f*gain,side,1.32f,1.95f);
        if(mass)keys(age+.47f*span/steps,pitch,.015f*gain,-side,1.24f);
      }
    }else{
      // Two timbres in counterpoint. Let the brass take over from the
      // high strings during the pass over the primary's thick wind.
      float side=at<e?.51f:.68f*sincy((at-e)/72.f+.25f);
      if(at<w||at>=e)bowedGlass(at+.2f,ch.p[3]+12,span+.34f,.016f*gain,side);
      if(at>=w)brass(at+.13f,ch.p[0],span+.62f,.047f*gain,-side);
      if(at>=f){
        for(int k=0;k<6;k++)keys(at+k*span/6,ch.p[(k*2)%5],.023f*gain,sincy(k/6.f)*.71f,1.9f);
      }
    }
  }
  const int lights[]={62,69,76,78,81,78,76,71,74,69,66,64};
  for(int j=0;j<12;j++){
    float side=.79f*sincy(j*.21f);
    echoKey(t-126+9.88f*j,lights[j],.015f,side,3.3f,3.78f);
    glassPair(t+.7f+4.68f*j,lights[j]+12,7.6f,.008f,.0036f);
    brass(c-11+5.71f*j,lights[j]-12,6.3f,.042f,side*.64f);
    echoKey(g-8+4.77f*j,lights[11-j],.028f,-side,2.5f,3.7f);
    brass(v-8+5.38f*j,lights[j]-12,6.44f,.047f,side*.53f);
    echoKey(v-7.67f+5.38f*j,lights[j],.022f,-side,1.8f,2.8f);
  }
  for(float eclipse:conjunctions){
    bowedGlass(eclipse-1.9f,69,6.f,.017f,.2f);
    echoKey(eclipse+2.4f,81,.022f,-.2f,2.17f,3.1f);
  }
  for(int j=0;j<4;j++)echoKey(z+1+4.24f*j,lights[3-j],.028f-.004f*j,pans[j],2.35f,3.47f);
  wash(r+4,r+28,c+5,.005f,.33f);
  wash(o+3,o+27,o+50,.006f,-.45f);
  wash(w+2,w+29,w+55,.007f,.4f);
  wash(f+1,f+23,f+42,.008f,-.48f);
  wash(f+8,f+28,h+3,.007f,.48f);
  wash(g+31,m+7,m+45,.004f,.19f);
}
