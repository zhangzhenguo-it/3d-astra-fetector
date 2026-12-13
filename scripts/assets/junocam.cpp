// A field of cloud properties from JunoCam PJ07, not a pre-lit colour map.
// A ray through each planetocentric grid point intersects several strips in
// each filter. Normalise the frequency bands BEFORE compositing swaths, so
// neither their edges nor the different viewing angles become cloud ridges.
#include "junocam.hpp"

constexpr int samplesPerDegree=112, width=32*samplesPerDegree, height=24*samplesPerDegree;
constexpr int cells=width*height;
struct Column {
    float pigment=0,density=0,high=0,weight=0;
    Column operator+(Column b)const{return{pigment+b.pigment,density+b.density,high+b.high,weight+b.weight};}
    Column operator-(Column b)const{return{pigment-b.pigment,density-b.density,high-b.high,weight-b.weight};}
    Column operator*(float a)const{return{pigment*a,density*a,high*a,weight*a};}
    Column mean()const{return *this*(1.f/max(1.e-7f,weight));}
};
using Field=vector<Column>;

// Transpose on each pass. Three separable box filters approximate a Gaussian.
void sweep(const Field &source,Field &dest,int radius,int w,int h){
    parallelRows(h,[&](int y){
        auto row=source.data()+w*y;
        double p=0,d=0,c=0,n=0;
        auto add=[&](const Column& v,int sign){
            p+=v.pigment*sign; d+=v.density*sign; c+=v.high*sign; n+=v.weight*sign;
        };
        add(row[0],radius+1);
        for(int x=1;x<=radius;x++)add(row[x],1);
        double scale=1./(2*radius+1);
        for(int x=0;x<w;x++){
            dest[x*h+y]={float(p*scale),float(d*scale),float(c*scale),float(n*scale)};
            add(row[min(w-1,x+radius+1)],1);
            add(row[max(0,x-radius)],-1);
        }
    });
}
Field filtered(const Field &source,int radius){
    Field temp(cells),out(cells);
    for(int i=0;i<3;i++){
        sweep(i?out:source,temp,radius,width,height);
        sweep(temp,out,radius,height,width);
    }
    return out;
}
void accumulate(int id,Field &combined){
    Scan scan(id);
    Field sample(cells);
    parallelRows(height,[&](int y){
        for(int x=0;x<width;x++){
            Surface p(-59.6+(x+.5-width*.5)/samplesPerDegree,
                      -19.8+(height*.5-y-.5)/samplesPerDegree,28);
            auto r=scan.at(p);
            if(r.factor<1.e-7)continue;
            // Approximate Minnaert photometry for the wind tracers. Work
            // in log radiance: a ratio is invariant to the gain of a strip.
            double k=pow(r.mu,.11)/pow(r.light,.89);
            auto channel=[&](int b){return float(log(max(10.,r.value[b])*k/5000.));};
            const float R=channel(2),G=channel(1),B=channel(0);
            float w=float(pow(r.factor,1.32));
            sample[y*width+x]=Column{R-B,.44f*R+.37f*G+.19f*B,.65f*R+.35f*G,1}*w;
        }
    });
    // Typical footprints vary with range, from nadir to the off-axis passes.
    auto fine=filtered(sample,id==60||id==59?1:2);
    sample.clear(); sample.shrink_to_fit();
    auto cloud=filtered(fine,7),cell=filtered(cloud,35),band=filtered(cell,142);
    parallelRows(height,[&](int y){
        for(int x=0;x<width;x++){
            int i=y*width+x;
            if(fine[i].weight<.00001f)continue;
            Column a=fine[i].mean(),b=cloud[i].mean(),c=cell[i].mean(),d=band[i].mean();
            Column shortWave=a-b,eddy=b-c,structure=c-d;
            // Blend feathered bands independently of pixel brightness.
            float pigment=.31f*a.pigment+.69f*b.pigment;
            float density=4.65f*shortWave.density+3.56f*eddy.density+1.87f*structure.density;
            float high=7.98f*shortWave.high+2.31f*eddy.high;
            float w=fine[i].weight*(id==59?.15f:1.f);
            combined[i]=combined[i]+Column{pigment,density,high,1}*w;
        }
    });
}

#include "condensation.hpp"

int main(){
    Field combined(cells);
    for(int id:{59,60,61,62})accumulate(id,combined);
    const auto cirrus=weather::fibres(combined);
    vector<unsigned char> packed(cells*3);
    for(int i=0;i<cells;i++){
        Column c=combined[i].mean();
        float valid=step(.0001,.0032,combined[i].weight);
        auto pack=[&](int channel,double v){packed[3*i+channel]=uint8_t(sat(v)*255+.5);};
        pack(0,.108+1.08*valid*c.pigment);
        pack(1,.5+.49*valid*tanh(c.density*2.5+cirrus[i]*.083));
        pack(2,.5+.49*valid*tanh(c.high*2.65+cirrus[i]*.512));
    }
    return fwrite(packed.data(),1,packed.size(),stdout)==packed.size()?0:1;
}
