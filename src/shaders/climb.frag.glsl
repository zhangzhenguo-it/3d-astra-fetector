// Local air and weather in kilometres, on the same line of sight as Earth.
uniform highp sampler3D weather;
uniform sampler2D detail;
uniform vec3 axis;
uniform vec2 offset;
uniform float tangent;
uniform float air;
uniform float altitude;
uniform float heading;
uniform float opacity;
varying vec3 viewRay;

float noise(vec2 v){return textureLod(detail,v/256.,0.).r;}
float rough(vec2 v){
  mat2 spin=mat2(1.65,1.34,-1.34,1.65);
  float a=noise(v)*.52;
  v=spin*v;a+=noise(v)*.27;
  v=spin*v;a+=noise(v)*.139;
  return a+noise(spin*v)*.071;
}

vec3 coast(vec2 p,vec3 v){
  // Headlands, off-shore shallows, and a broken line of sun on the water.
  vec2 x=p+vec2(16.8,2.);
  float hills=rough(x*.37);
  float shore=x.x-17.6+1.65*sin(.46*x.y)+3.08*(hills-.5)+.216*(rough(4.*x)-.5);
  float land=smoothstep(-.04,.061,shore);
  float tint=noise(x*3.6)*.45+noise(x*11.3)*.17;
  vec3 ground=mix(vec3(.011,.022,.026),vec3(.078,.096,.081),hills+tint*.39);
  float glint=exp(-32.*pow(abs(v.x+.48),2.))*exp(-4.8*abs(v.y));
  float ripple=rough(x*vec2(3.8,23.));
  vec3 water=mix(vec3(.018,.067,.128),vec3(.04,.179,.226),exp(-abs(shore)*2.1));
  water+=vec3(1.,.61,.299)*glint*(.32+.95*pow(ripple,2.8));
  water+=vec3(.36,.4,.42)*exp(-abs(shore)*16.)*(.35+.65*ripple);
  return mix(water,ground,land);
}

void main(){
  vec3 ray=normalize(viewRay);
  float down=dot(axis,ray);
  float elevation=tangent-down;
  vec3 right=normalize(cross(vec3(0.,0.,-1.),axis));
  vec3 forward=cross(axis,right);
  vec2 course=vec2(-dot(ray,right),dot(ray,forward));
  course=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*course;
  float warmth=exp(-3.8*abs(ray.x+.53))*(1.-.65*smoothstep(.2,15.,altitude));
  vec3 mist=mix(vec3(.47,.644,.81),vec3(1.15,.626,.299),.35*warmth+.32*exp(-altitude*.18));
  vec3 blue=mix(vec3(.059,.208,.461),vec3(.006,.039,.139),smoothstep(0.,23.,altitude));
  float horizon=exp(-abs(elevation)*mix(5.9,15.7,1.-air));
  vec3 col=mix(blue*air*air,mist*(.43+.53*air),horizon);
  col+=vec3(.674,.292,.115)*warmth*pow(horizon,3.);
  if(elevation<0.){
    float distanceKm=altitude/max(.0001,down-.5*tangent);
    vec2 landPoint=offset+course*distanceKm;
    vec3 sea=coast(landPoint,ray);
    float fog=1.-exp(-.052*distanceKm-1.8*horizon*horizon);
    col=mix(sea,mist*(.65+.3*air),fog);
  }
  // A high, wind-sheared sheet, well separated from the lower cumulus.
  float cirrus=(altitude-9.3)/(abs(down)<.001?.001:down);
  if(cirrus>.04&&cirrus<81.){
    vec2 q=(offset+cirrus*course)*vec2(.48,1.87);
    float f=rough(q+1.72*rough(q*.57));
    float veil=smoothstep(.54,.85,f)*.265*(1.-smoothstep(22.,81.,cirrus))*smoothstep(.04,1.5,cirrus);
    col=mix(col,vec3(.826,.849,.916),veil);
  }
  // Integrate extinction front-to-back along the actual ray, both from
  // below the deck and looking down after the camera has broken through.
  float rate=(down<0.?-1.:1.)*max(.0002,abs(down));
  vec2 span=(altitude-vec2(.93,3.06))/rate;
  float first=max(.09,min(span.x,span.y)),last=min(62.,max(span.x,span.y));
  if(last>first){
    float stepKm=(last-first)/float(STEPS);
    float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float dist=first+stepKm*(.29+.42*grain);
    float transmission=1.;
    vec3 light=vec3(0.);
    float lod=clamp(log2(max(1.,first*.052)),0.,2.);
    for(int j=0;j<STEPS;j++){
      vec2 ground=offset+course*dist;
      float height=(altitude-rate*dist-.93)/2.13;
      vec3 pos=vec3(ground.x/11.,height,ground.y/11.);
      vec2 cell=textureLod(weather,pos,lod).rg;
      if(cell.x>.005){
        float detailDensity=textureLod(weather,pos*vec3(4.27,1.,4.27)+vec3(.3,0.,.6),lod).r;
        float density=cell.x*(.71+.49*detailDensity);
        float alpha=1.-exp(-3.45*density*stepKm);
        float shade=.108+.227*height+.126*detailDensity;
        vec3 cloud=vec3(.64,.752,1.)*shade+vec3(1.28,1.02,.77)*cell.y*(.59+.29*height+.18*warmth);
        cloud=mix(cloud,mist*(.65+.3*air),1.-exp(-dist*.037));
        light+=cloud*alpha*transmission;
        transmission*=1.-alpha;
        if(transmission<.012)break;
      }
      dist+=stepKm;
    }
    float fade=(1.-smoothstep(24.,62.,first))*smoothstep(.0,.018,abs(elevation));
    col=mix(col,light+transmission*col,fade);
  }
  gl_FragColor=vec4(col,opacity);
}
