// Project an IAU_JUPITER location through the scan geometry in junocam.py
// into each 128-line filter strip. See JUNO_JUNOCAM_V03 for the optical model.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <string>
#include <thread>
#include <vector>
using namespace std;

constexpr double rad=M_PI/180., equator=71492., polar=66854.;
template<typename Fn>void parallelRows(int n,Fn fn){
    vector<thread> workers;
    unsigned m=min(12u,max(1u,thread::hardware_concurrency()));
    for(unsigned k=0;k<m;k++)workers.emplace_back([&,k]{for(int y=k;y<n;y+=m)fn(y);});
    for(auto &t:workers)t.join();
}
struct XYZ {
    double x,y,z;
    XYZ operator-(XYZ o)const{return{x-o.x,y-o.y,z-o.z};}
    XYZ operator*(double k)const{return{x*k,y*k,z*k};}
    double dot(XYZ o)const{return x*o.x+y*o.y+z*o.z;}
    double length()const{return sqrt(dot(*this));}
    XYZ unit()const{return *this*(1/length());}
};
istream& operator>>(istream& f,XYZ& v){return f>>v.x>>v.y>>v.z;}
struct Surface{
    XYZ p,n;
    Surface(double lon, double lat, double height=0){
        XYZ ray{cos(lon*rad)*cos(lat*rad),sin(lon*rad)*cos(lat*rad),sin(lat*rad)};
        double rho=1/sqrt((ray.x*ray.x+ray.y*ray.y)/(equator*equator)+(ray.z*ray.z)/(polar*polar));
        p=ray*(rho+height);
        n=XYZ{ray.x,ray.y,ray.z*(equator*equator/(polar*polar))}.unit();
    }
};
struct Frame{XYZ eye,sun,X,Y,Z;};
inline double sat(double x){return min(1.,max(0.,x));}
inline double step(double lo,double hi,double x){double u=sat((x-lo)/(hi-lo));return u*u*(3-2*u);}
inline double lerp2(double a,double b,double t){return a+(b-a)*t;}
struct Measure{
    double value[3]={},weight[3]={};
    double mu=0.,light=0.,factor=0.,edge=1.;
    bool valid()const{return min({weight[0],weight[1],weight[2]})>0;}
};
struct Scan{
    double f,k1,k2,cx,cy[3];
    vector<Frame> frames;
    vector<uint16_t> samples;
    string name;
    int id;
    static constexpr int W=1648,H=128;
    Scan(int index):id(index){
        ifstream in(".work/pj"+to_string(index)+".txt");
        int count=0;
        in>>name>>count>>f>>k1>>k2>>cx>>cy[0]>>cy[1]>>cy[2];
        frames.resize(count);
        for(auto &frame:frames)in>>frame.eye>>frame.sun>>frame.X>>frame.Y>>frame.Z;
        if(!in||!count)throw runtime_error("Missing SPICE geometry");
        samples.resize(size_t(count)*W*H*3);
        ifstream file(".work/raw/"+name+".IMG",ios::binary);
        if(!file.read((char*)samples.data(),samples.size()*2))throw runtime_error("Missing RDR");
        const uint16_t check=1;
        if(*(const unsigned char*)&check)for(auto& v:samples)v=uint16_t((v>>8)|(v<<8));
        // Pixels insensitive on almost every passage across bright clouds
        // are detector defects. Interpolate before they repeat every frame.
        const int stride=W*H*3;
        parallelRows(H*3,[&](int y){
            for(int x=16;x<W-16;x++){
                int low=0,bright=0;
                for(int k=0;k<count;k++){
                    auto p=&samples[stride*k+y*W+x];
                    int ref=int(p[-6])+p[6];
                    if(ref<1400)continue;
                    ++bright;
                    if(2*p[0]<.913*ref)++low;
                }
                if(bright>6&&low>bright*.72)
                    for(int k=0;k<count;k++){
                        auto p=&samples[stride*k+y*W+x];
                        p[0]=uint16_t((int(p[-6])+p[6])/2);
                    }
            }
        });
    }
    double read(int i,int b,double u,double v) const{
        int x=int(u),y=int(v);
        auto s=samples.data()+((3*i+b)*H+y)*W+x;
        return lerp2(lerp2(s[0],s[1],u-x),lerp2(s[W],s[W+1],u-x),v-y);
    }
    Measure at(const Surface& s)const{
        Measure m;
        auto &mid=frames[frames.size()/2];
        XYZ central=mid.eye-s.p;
        double range=central.length();
        m.light=mid.sun.dot(s.n);
        m.mu=central.dot(s.n)/range;
        if(m.light<.015||m.mu<.025)return m;
        for(int i=0;i<int(frames.size());i++){
            auto &frame=frames[i];
            XYZ ray=s.p-frame.eye;
            double z=frame.Z.dot(ray);
            if(z<1)continue;
            double y=frame.Y.dot(ray)*f/z;
            if(abs(y-64)>245)continue;
            double x=frame.X.dot(ray)*f/z;
            double r2=x*x+y*y;
            double distortion=1+r2*(k1+k2*r2);
            double u=x*distortion+cx;
            if(u<28||u>1630)continue;
            double edge=step(28,363,u)*step(1630,1290,u);
            for(int b=0;b<3;b++){
                double v=y*distortion+cy[b];
                if(v<1||v>=126)continue;
                double w=step(1,11,v)*step(126,115,v);
                if(w<=0)continue;
                m.edge=min(m.edge,edge);
                double raw=read(i,b,u,v);
                m.value[b]+=raw*w;m.weight[b]+=w;
            }
        }
        if(m.valid()){
            for(int b=0;b<3;b++)m.value[b]/=m.weight[b];
            m.factor=m.edge*m.mu/(range*range)*1e8;
        }
        return m;
    }
};
