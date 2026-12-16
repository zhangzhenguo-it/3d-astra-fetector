// Earthlight XIV • Beyond the Milky Way
// Bring the last orbit's four notes into the powered turn. Give the
// upper strings more space with every octave of the receding disk.
void outbound(){
  const float p=periapsisTime,c=escapeTime,b=bulgeTime,m=milkyWayTime,
    a=spiralArmsTime,t=onwardTime,e=leaveTime,z=lostTime;
  const Cue sky[]={
    {p-1,Dm,.92f},{p+4,F,.83f},{p+9,Gm,.87f},{p+14,Bb,.91f},
    {p+20,C9,.94f},{p+26,A4,.75f},{p+30,A,.61f},
    {c,D,.92f,1},{c+8,Db,.74f},{c+15,Bm,.76f},{c+23,G9,.81f},{c+30,Em,.68f},
    {b,Es,.59f},{b+8,B9,.52f},{b+15,Fm,.57f},{b+21,Dg,.72f},{b+27,A4,.91f},
    {m,D,1.02f,1},{m+9,Df,.98f},{m+18,G9,.93f},{m+27,Em,.82f},
    {a,Bm,.92f},{a+6,G,.98f},{a+12,A4,1.01f},{a+16,A,.72f},
    {a+19,D,1.09f,1},{a+28,Dg,1.01f},{a+37,B9,.81f},{a+45,Es,.54f},
    {t,A4,.47f},{t+6,A,.59f},{e,D5,.75f,1},{e+5,Es,.45f},{z-3,D5,.28f},
    {finaleTime,D5,0}
  };
  const float pan[]={.07f,-.54f,.45f,-.76f,.71f};
  const int motif[]={62,69,76,78,81,78,76,71,74,69,66,64};
  const int turns[]={45,50,57,62,64,69,64,62};
  for(int i=0;i<26;i++){
    float f=i/26.f;
    float at=p-1-27.f*(1-f)*(1-.56f*f);
    keys(at,turns[i%8],.009f+.024f*f,.61f*sincy(f*2),1.23f,false);
    if(i%3==1)keys(at+.14f,turns[i%8]+12,.012f,.39f*sincy(f),1.37f,true);
  }
  strings(p-14,45,13.8f,.028f,-.42f,4.2f);
  strings(p-11,52,10.6f,.027f,.47f,3.8f);
  brass(p-7,38,7.4f,.045f,.09f);
  drum(p-1.38f,.125f,hz(26),2.37f);
  drum(p,.064f,hz(38),1.31f);
  wash(p-6,p-1,p+10,.009f,-.23f,.83f);
  whoosh(p+1.4f,5.8f,.73f,.037f);
  for(size_t j=0;j+1<std::size(sky);j++){
    const auto [at,ch,gain,hit,air]=sky[j];
    const float span=sky[j+1].t-at;
    const bool climbing=at<c,wide=at>=m&&at<t-8;
    foundation(at,ch.b,span,gain*(at<t?.127f:.087f),hit?.64f:1.31f);
    for(int i=0;i<5;i++){
      strings(at-.6f+.156f*i,ch.p[i],span+1.69f,gain*(.039f-.0037f*i),
        pan[i],hit?.81f:1.78f,wide?.93f:.65f);
    }
    if(wide||climbing||hit){
      brass(at+.19f,ch.b+12,span+.85f,.049f*gain,-.12f);
      if(wide)brass(at+.41f,ch.p[0],span+.73f,.034f*gain,.47f);
      if(hit)drum(at+.03f,.097f*gain,hz(ch.b),2.19f);
    }
    if(at<t){
      const int count=climbing?8:wide?5:3;
      for(int i=0;i<count;i++){
        float start=at+span*(i+.12f)/count;
        int key=ch.p[(i*3+1)%5]+(climbing?0:12);
        keys(start,key,.021f*gain,.69f*sincy((start-c)/21.f),wide?2.4f:1.61f,!climbing);
      }
      bowedGlass(at+.4f,ch.p[3],span+1.21f,.013f*gain,.34f);
    }
  }
  // Two voices separate across the stereo field as the arms open.
  for(int j=0;j<12;j++){
    float side=.59f*sincy(j*.19f);
    glassPair(c+1.04f+j*3.28f,motif[11-j]+12,5.21f,.011f,.0021f);
    echoKey(b+2.42f*j,motif[j],.014f,-side,1.42f,2.08f);
    brass(m+.25f+4.49f*j,motif[j]-12,7.5f,.048f,side);
    echoKey(m+1.16f+4.49f*j,motif[j],.026f,-side,1.84f,3.1f);
    if(j<8){
      strings(a+18.62f+3.98f*j,motif[j],6.4f,.022f,side,1.82f,.76f);
      echoKey(a+19.21f+3.98f*j,motif[11-j],.018f,-side,1.79f,3.34f);
    }
  }
  wash(c+13,c+29,c+46,.005f,.24f);
  wash(m-12,m,m+18,.006f,-.36f);
  wash(a+9,a+19,a+32,.005f,.27f);
  wash(t,t+6,e,.005f,-.31f);
  wash(e-1.35f,e+.42f,e+5,.008f,.32f);
  whoosh(e+.65f,3.4f,.59f,.029f);
  // An open ninth is allowed to decay after the last glint goes out.
  const int last[]={57,62,69,76,81};
  for(int j=0;j<5;j++)echoKey(e+2.49f*j,last[j],.027f-j*.003f,
    -.38f+j*.18f,2.47f,3.26f);
}
