// Earthlight XIII • The heart of the Milky Way.
// A low pedal inside the clouds. The same four notes that accompanied
// Earth come back in the last orbit, after the flare has subsided.
void galactic(){
  const float c=galacticTime,r=cloudRidgeTime,n=cloudNurseryTime,g=nuclearTime,
    o=redGiantTime,b=youngStarsTime,m=minispiralTime,w=westernArcTime,
    a=northernArmTime,e=easternArmTime,h=ionBarTime,s=sStarsTime,
    p=s2OrbitTime,q=s29PassTime,x=sagittariusTime,u=shadowTime,
    v=plasmaTime,f=flarePeakTime,l=lightRingTime,z=periapsisTime-1;
  const Cue bars[]={
    {toGalacticTime+20,D5,.31f},{c-27,B9,.36f},{c-16,Es,.49f},{c-10,Em,.58f},
    {c,C2,.59f},{c+13,Am,.63f},{c+25,Em,.52f},{c+39,Es,.61f},
    {r,Fs,.67f},{r+10,Fm,.55f},{r+19,B9,.43f},{r+29,Bm,.35f},
    {r+38,Em,.43f},{r+49,G9,.61f},{n,Dg,.82f,1},{n+10,Df,.74f},{n+20,Em,.63f},
    {n+31,C9,.54f},{n+40,G9,.63f},{n+50,Db,.67f},{n+60,Es,.69f},{n+70,A4,.81f},
    {g,D,.96f,1},{g+8,Df,.84f},{g+16,G9,.91f},{g+24,E,.93f},
    {g+32,A,.8f},{g+40,Db,.64f},{g+48,Bm,.53f},
    {o,Gm,.6f},{o+10,Dm,.61f},{o+20,Bb,.79f},{o+30,F,.89f,1},
    {o+41,C9,.81f},{o+51,G,.54f},{o+63,Em,.57f},{o+74,B9,.61f},
    {b,E,.78f},{b+9,A,.83f},{b+17,Fm,.86f},{b+24,Es,.93f},
    {b+31,Bm,1.f,1},{b+39,G9,.79f},{b+48,Dg,.64f},
    {m,D5,.71f},{m+12,Es,.81f},{m+22,G9,.93f},{m+30,A4,.88f},
    {m+39,D,.95f,1},{m+48,Df,.81f},{w,B9,.79f},{w+9,Bm,.77f},
    {w+18,Fm,.71f},{w+27,Dg,.73f},{w+36,Em,.76f},{w+47,C9,.81f},
    {a,G9,.87f},{a+8,Dg,.83f},{a+16,Db,.72f},{a+25,A4,.67f},
    {a+35,Es,.75f},{a+44,E,.78f},{e,Fm,.81f},{e+8,B9,.91f},
    {e+16,G9,.84f},{e+24,D,.96f},{e+32,C9,.88f},{e+41,A4,1.f},
    {h,Dm,1.02f,1},{h+9,Bb,.81f},{h+18,Gm,.73f},{h+27,C2,.57f},{h+36,Em,.42f},
    {s,Es,.39f},{s+12,Bm,.42f},{s+24,B9,.54f},{s+36,Fm,.59f},{s+47,Es,.56f},
    {p,Em,.63f},{p+9,C9,.72f},{p+17,Am,.8f},{p+24,Fs,.91f},
    {p+32,Bm,1.06f,1},{p+40,G9,.82f},{p+48,Es,.71f},{p+55,Fm,.8f},
    {q,Db,.72f},{q+10,Dg,.53f},{q+20,Em,.47f},{q+32,Bm,.42f},
    {q+44,B9,.34f},{q+55,Fs,.29f},{x-13,Es,.31f},{x-6,D5,.19f},
    {x,Dm,.98f,1},{x+12,Bb,.86f},{x+24,F,.82f},{x+35,C2,.72f},{x+46,Am,.67f},
    {u,Gm,.74f},{u+10,Eb,.84f},{u+20,Bb,.95f},{u+31,C9,.88f},{u+42,Dm,.77f},
    {v,Am,.78f},{v+10,Em,.71f},{v+19,C9,.76f},{v+29,B9,.87f},
    {v+37,Bm,.88f},{v+46,Gm,.67f},{f-12,Es,.56f},{f-5,A4,.86f},
    {f,D,1.11f,1},{f+9,Df,.96f},{f+17,G9,.88f},{f+26,Db,.82f},{f+36,A4,.91f},
    {l,D,1.01f,1},{l+10,G9,.89f},{l+20,Df,.77f},{l+30,Es,.66f},
    {l+40,A4,.55f},{z-20,D,.51f},{z-9,D5,.31f},{z,D,0}
  };
  const float pan[]={-.09f,-.52f,.37f,.65f,-.7f};
  for(size_t j=0;j+1<std::size(bars);j++){
    const auto [at,ch,gain,hit,air]=bars[j];
    const float span=bars[j+1].t-at;
    const bool spiral=at>=m&&at<s,orbit=at>=s&&at<x;
    const bool heights=(at>=g&&at<o)||(at>=b&&at<m)||(at>=x&&at<l+31);
    foundation(at,ch.b,span,gain*(at>=x?.141f:.11f),1.28f);
    for(int i=0;i<5;i++){
      const float side=spiral?.75f*sincy((at-m)/75.f+.17f*i):pan[i];
      strings(at-.58f+i*.17f,ch.p[i],span+1.75f,gain*(.041f-i*.0044f),side,
        hit?.74f:1.76f,heights?.83f:.58f);
    }
    if(hit||heights){
      brass(at+.18f,ch.b+12,span+.72f,gain*(hit?.057f:.041f),.09f);
      if(hit)drum(at+.039f,gain*(at==x?.137f:.094f),hz(ch.b),2.31f);
    }
    if(heights&&at>=x){
      // A slowly changing open fifth in the lower horns.
      brass(at+.43f,ch.p[0],span+.54f,gain*.024f,-.39f);
      bowedGlass(at+.16f,ch.p[3],span+1.61f,gain*.019f,.48f);
    }
    if(spiral){
      // Three lines with different subdivisions move across the field.
      for(int i=0;i<3;i++){
        int parts=3+i;
        for(int k=0;k<parts;k++){
          float onset=at+span*(k+.17f*i)/parts;
          float side=.79f*sincy((onset-m)/43.f+i/3.f);
          int pitch=ch.p[(k*2+i)%5]+(i==2?12:0);
          if(i==0)echoKey(onset,pitch,.018f*gain,side,1.62f,2.61f);
          else keys(onset,pitch,.013f*gain,side,1.76f,i==2);
        }
      }
    }else if(!orbit&&at<l+32){
      const int count=heights?6:at>=n?3:1;
      for(int i=0;i<count;i++){
        float onset=at+span*(i+.26f)/count;
        echoKey(onset,ch.p[(i*3+2)%5]+(i%3==1?0:12),.017f*gain,.7f*sincy(onset*.042f),2.12f,2.57f);
      }
    }
  }
  const int sunrise[]={62,69,76,78,81,78,76,71,74,69,66,64};
  for(int i=0;i<12;i++){
    float side=.69f*sincy(.21f*i);
    glassPair(n-13+i*5.74f,sunrise[i]+12,7.52f,.0086f,.0031f);
    brass(g-5.f+i*4.97f,sunrise[i]-12,6.14f,.047f,side);
    echoKey(g-4.37f+i*4.97f,sunrise[i],.022f,-side,1.58f,2.32f);
    bowedGlass(o+i*5.26f,sunrise[11-i]-12,7.1f,.025f,side);
    glassPair(b-6+i*4.17f,sunrise[i]+12,6.04f,.012f,.0028f);
    brass(m+2.f+i*4.64f,sunrise[i]-12,6.5f,.038f,side);
    echoKey(h-33+i*4.6f,sunrise[11-i],.024f,side,1.97f,2.17f);
  }
  // Equal changes of true anomaly, timed by the S2 model. The intervals
  // contract on the inbound arc and relax on the far side of pericentre.
  for(size_t i=0;i<std::size(s2Beats);i++){
    float at=s2Beats[i],phase=float(i)/(std::size(s2Beats)-1);
    float strength=.58f+.42f*sincy(phase*.5f);
    float side=-.77f*sincy(phase);
    keys(at,sunrise[(3*i+i/5)%12],strength*.027f,side,1.84f,true);
    if(i%4==0)echoKey(at+.13f,sunrise[(i/4)%12]-12,.018f,side,1.4f,1.81f);
  }
  // A smaller, faster turn. The high notes catch up with each other
  // just as S301 swings in front of the focus and leaves the field.
  const int stream[]={62,64,67,69,71,74,78,81,79,76,71,69,67,64,59};
  for(size_t j=0;j<std::size(s301Beats);j++){
    const float stamp=s301Beats[j],pan=.56f-.069f*j;
    keys(stamp,stream[j],.026f,pan,1.31f,true);
    if(j%3==1)echoKey(stamp,stream[j]-12,.018f,-pan,1.54f,2.4f);
  }
  drum(s301Beats[7],.058f,hz(28),1.43f);
  wash(s301Beats[0],s301Beats[7],s301Beats[14]+2,.0038f,-.27f);
  for(int i=0;i<11;i++){
    echoKey(s+4.69f*i,sunrise[(2*i+5)%12],.014f+.001f*i,.66f*sincy(i*.31f),1.71f,2.61f);
    bowedGlass(q-3.2f+5.81f*i,sunrise[11-i],7.6f,.017f,-.42f);
  }
  // Leave space before the first low D. The closing statement has the
  // same contour as the ascent. Each answer is an octave farther away.
  const int shadow[]={50,57,64,65,69,65,64,60,62,57,53,52};
  for(int i=0;i<12;i++){
    float side=.62f*sincy(i*.16f);
    brass(x+.21f+4.47f*i,shadow[i],7.16f,.052f,side);
    echoKey(u+4.63f*i,shadow[11-i]+12,.021f,side,2.13f,4.1f);
    glassPair(v-.79f+4.69f*i,shadow[i]+12,7.16f,.009f,.0028f);
    brass(f+i*3.75f,sunrise[i]-12,6.2f,.056f,-side);
    echoKey(f+.22f+i*3.75f,sunrise[i],.026f,side,1.81f,3.7f);
    echoKey(l+4.81f*i,sunrise[i],.026f-i*.00082f,-side,2.43f,3.96f);
  }
  for(int i=0;i<4;i++)echoKey(z-21.f+i*3.92f,sunrise[i],.023f-i*.0031f,pan[i],2.65f,4.61f);
  wash(c+17,r+12,r+34,.005f,-.42f);
  wash(r+46,n+8,n+27,.005f,.36f);
  wash(o+3,o+32,o+51,.006f,.33f);
  wash(b+12,b+31,b+42,.006f,-.33f);
  wash(w+8,w+34,a+9,.004f,.56f);
  wash(a+16,e+5,e+34,.004f,-.51f);
  wash(p+17,p+32,p+43,.005f,.26f);
  wash(x-27,x-13,x-5,.003f,-.27f);
  wash(f-7,f,f+12,.006f,.3f);
}
