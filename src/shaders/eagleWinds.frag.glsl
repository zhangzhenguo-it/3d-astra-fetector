varying vec4 sphere,source;
uniform sampler2D skin,clouds;
uniform vec2 resolution;
uniform float fade;
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec3 ray=toRay(uv),ro=(eye-sphere.xyz)/sphere.w;
  float t=-dot(ro,ray);
  vec3 impact=ro+ray*t;
  float r2=dot(impact,impact);
  if(t<0.||r2>=1.)discard;
  float depth=depthOf(texture2D(skin,uv).rg);
  float mask=texture2D(clouds,uv).a*fade;
  float young=source.z;
  vec3 hot=mix(vec3(.19,.54,1.),vec3(1.,.48,.167),young);
  vec3 shell=mix(vec3(.943,.125,.051),vec3(.224,.447,1.),young);
  vec3 wind=normalize(vec3(cos(source.y),.61,sin(source.y)));
  float r=sqrt(r2);
  float glass=1.-mask*smoothstep(-.03,.38,t*sphere.w-depth);
  vec3 color=hot*glass*(.087*gauss(4.8*r)+.318*exp(-r*19.));
  for(int i=0;i<2;i++){
    float dt=(2.*float(i)-1.)*.79*sqrt(1.-r2);
    vec3 v=impact+ray*dt;
    vec3 p=v*(.49+.22*source.w)+source.y;
    vec4 a=texture(stir,tumble*p+vec3(.0,.002*age,.47));
    vec4 b=texture(stir,p*3.23+.46*(a.yzx-.5)-wind*(.017*age));
    vec3 m=p*12.3+.48*b.bgr;
    vec4 c=texture(stir,tumble*m);
    vec4 f=texture(stir,m*3.3+.37*c.xyz);
    float face=dot(v,wind);
    float torn=.57*a.z+.31*b.x+.12*c.r;
    float d=r-(.52+.19*face)-.45*(a.g-.5)-.16*(b.r-.5)-.07*(c.b-.5);
    float knots=gauss(d*36.)+.49*gauss(12.*d);
    float trail=gauss((d+.044)*6.);
    float bright=smoothstep(.38,.79,torn+.16*face)*(.31+1.42*c.w)*(.44+1.19*f.a);
    float visibility=1.-mask*smoothstep(-.06,.43,(t+dt)*sphere.w-depth);
    color+=visibility*bright*(shell*knots*.143+hot*(.064*trail+.016)*(1.+face));
  }
  gl_FragColor=vec4(color*source.x*(1.-smoothstep(.69,1.,r)),1.);
}
