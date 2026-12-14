varying vec3 energy,world,fluid;
varying vec4 thread;
uniform vec2 resolution;
uniform sampler2D clouds,skin;
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float distanceToSurface=depthOf(texture2D(skin,uv).rg);
  float depth=max(0.,length(world-eye)-distanceToSurface);
  float opacity=texture2D(clouds,uv).a;
  float visibility=mix(1.,exp(-mix(.63,.321,infrared)*depth),opacity);
  vec3 glow;
  #ifdef SHOCK
    // Grazing paths brighten the compressed edge; cooler knots trail
    // behind a fine, irregular blue-white shock. Both vary in depth.
    vec4 a=texture(stir,fluid*1.36);
    vec4 b=texture(stir,tumble*(fluid*5.49+.57*a.rbg));
    vec3 warp=fluid*16.4+.53*b.gbr;
    vec4 c=texture(stir,warp);
    vec4 d=texture(stir,tumble*(warp*3.93+.38*c.rgb));
    vec3 view=normalize(eye-world);
    vec3 normal=normalize(cross(dFdx(world),dFdy(world))+vec3(1.e-15));
    float facing=abs(dot(normal,view));
    float limb=.096+.42*gauss(facing*2.24)+1.26*gauss(facing*7.8);
    float ridge=.46*a.r+.31*b.g+.16*c.w+.07*d.y;
    float filament=gauss((ridge-.53)*30.);
    float web=gauss((.54*b.r+.28*c.b+.18*d.w-.482)*18.);
    float density=smoothstep(.18,.81,.56*a.b+.27*b.w+.17*c.y);
    float gas=(.09+.86*density)*(.48+.97*d.w)*(.37+.94*c.a);
    float compression=.47+.91*filament+.54*web;
    float pulse=thread.w;
    glow=energy*gas*compression*(limb+.19+.91*pulse);
    glow+=energy*vec3(.246,.69,1.62)*filament*(.72*pulse+.26*limb);
    glow+=energy*vec3(.58,.091,.038)*web*density*(.29+.16*pulse);
  #else
    vec3 at=fluid+vec3(.132*thread.x,0.,.019*thread.y);
    vec4 a=texture(stir,at);
    vec4 b=texture(stir,tumble*(at*3.2+.34*a.gbr));
    float x=thread.x+.33*(a.x-.5)+.15*(b.z-.5);
    float band=(.18+1.26*a.r)*(.32+.91*b.w);
    float striation=.65*gauss(x*2.62)+.76*gauss(x*7.39);
    #ifdef WAKE
      band*=.83+1.38*gauss((a.z+.42*b.r-.76)*6.);
    #else
      band*=.93+.69*thread.w;
    #endif
    glow=energy*band*striation*(1.-smoothstep(.72,1.,abs(thread.x)));
  #endif
  gl_FragColor=vec4(glow*visibility,1.);
}
