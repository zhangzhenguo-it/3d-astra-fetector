// Model unresolved cloud filaments on the flight grid without baking in any
// viewing angle. The rotating flow used for transport in the film is separate
// from this smaller-scale, transient stirring of the condensate.
#pragma once
namespace weather {
struct Vec {
    float x,y;
    Vec operator+(Vec b)const{return{x+b.x,y+b.y};}
    Vec operator-(Vec b)const{return{x-b.x,y-b.y};}
    Vec operator*(float k)const{return{x*k,y*k};}
};
inline float randomAt(int x,int y,uint32_t key){
    uint32_t n=uint32_t(x)*0x8da6b343u^uint32_t(y)*0xd8163841u^key;
    n=(n^(n>>16))*0x7feb352du;
    n=(n^(n>>15))*0x846ca68bu;
    return (n^(n>>16))*4.656612873077392578e-10f-1.f;
}
float kernel(float t){return t*t*t*(t*(t*6-15)+10);}
float derivative(float t){return 30*t*t*(1-t)*(1-t);}
float noise(Vec p,int key,Vec *curl=nullptr){
    int x=int(floorf(p.x)),y=int(floorf(p.y));
    float dx=p.x-x,dy=p.y-y,u=kernel(dx),v=kernel(dy);
    float a=randomAt(x,y,key),b=randomAt(x+1,y,key),c=randomAt(x,y+1,key),d=randomAt(x+1,y+1,key);
    float lo=a+(b-a)*u,hi=c+(d-c)*u;
    if(curl)*curl={derivative(dy)*(hi-lo),-derivative(dx)*((b-a)*(1-v)+(d-c)*v)};
    return lo+v*(hi-lo);
}

vector<float> fibres(const Field& observed){
    vector<Vec> flow(cells);
    auto column=filtered(observed,24);
    for(auto& c:column)c=c.mean();
    auto tracer=[&](int i){return column[i].density-.17f*column[i].pigment;};
    parallelRows(height,[&](int y){
        for(int x=0;x<width;x++){
            int i=y*width+x;
            Vec p={float(x),float(y)};
            Vec v={0,0};
            // Curl of the observed, smoothed opacity: shear along boundaries
            // rather than scattering pixels across a bank of bright clouds.
            if(x>=4&&x<width-4&&y>=4&&y<height-4){
                v={tracer(i+4*width)-tracer(i-4*width),tracer(i-4)-tracer(i+4)};
                v=v*(20.f/sqrtf(.32f+210.f*(v.x*v.x+v.y*v.y)));
            }
            Vec axis={.723f,.691f};
            float size=174,amplitude=.72f;
            for(int octave=0;octave<6;octave++){
                Vec a={axis.x*p.x-axis.y*p.y,axis.y*p.x+axis.x*p.y},g;
                noise(a*(1/size),18077+441*octave,&g);
                Vec velocity={axis.x*g.x+axis.y*g.y,axis.x*g.y-axis.y*g.x};
                v=v+velocity*amplitude;
                axis={.826f*axis.x-.564f*axis.y,.564f*axis.x+.826f*axis.y};
                amplitude*=.745f;
                size*=.488f;
            }
            flow[i]=v;
        }
    });
    auto velocity=[&](Vec p){
        float u=clamp(p.x,.0f,width-1.01f),v=clamp(p.y,.0f,height-1.01f);
        int x=int(u),y=int(v);
        u-=x;v-=y;
        auto row=&flow[y*width+x];
        Vec a=row[0]*(1-u)+row[1]*u,b=row[width]*(1-u)+row[width+1]*u;
        return a*(1-v)+b*v;
    };
    vector<float> result(cells);
    parallelRows(height,[&](int y){
        for(int x=0;x<width;x++){
            Vec p={float(x),float(y)};
            float q=0;
            // Fine condensate is replenished after shorter turnover times.
            for(int i=1;i<=44;i++){
                p=p-velocity(p-velocity(p)*.66f)*1.32f;
                if(i==4)q+=noise(p*.293f,182)*.27f;
                if(i==9)q+=noise(p*.132f,1599)*.37f;
                if(i==19)q+=noise(p*.056f,338)*.50f;
                if(i==28)q+=noise(p*.029f,409)*.56f;
                if(i==44)q+=noise(p*.017f,931)*.52f;
            }
            result[y*width+x]=q;
        }
    });
    return result;
}
}
