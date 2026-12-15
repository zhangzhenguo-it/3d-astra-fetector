uniform vec2 sampleLimit;
varying vec4 response;
void main(){
  vec3 rel=position-eye;
  float d=length(rel);
  vec3 v=rel*sensor;
  vec4 p=frame(v);
  float m=spectrum.y,scale=clamp(resolution.y/1080.,.71,2.22);
  float ray=spectrum.z;
  float arc=scale*(1.52+2.66*m+ray*.86);
  vec3 color=spectral(spectrum.x);
  #ifdef BULGE
    float amount=(.018+.66*m*m+.032*ray)*smoothstep(5.,34.,d)*
      (1.-smoothstep(448.,1460.,d))*(.66+91./(d+80.));
    arc*=1.16;
  #else
    // Angular dilution, with a gently compressed near-field response.
    // A close pass changes both the colour balance and footprint.
    float amount=(.012+.318*m*m+.035*ray)*min(1.2,9./(d+.17));
    float local=1./(.22+d);
    amount*=(1.+1.38*local)*(1.+2.15*smoothstep(8.,23.,d));
    arc+=scale*min(7.,local*(.53+m*1.67));
    // The brightest young members have the bluest continua.
    color=mix(color,vec3(.35,.62,1.12),smoothstep(.48,1.,m)*.64);
    color*=mix(vec3(1.),vec3(1.5,.83,.57),redness);
    float t=(float(gl_VertexID)+.5)/sampleLimit.x;
    float w=1.-smoothstep(.75,1.,t);
    amount*=smoothstep(.001,.013,d)*w*sampleLimit.y;
  #endif
  // The stellar core and scattering halo are separate PSFs. Convolve
  // with a pixel before sampling, then restore the integrated flux.
  // Keep even the faintest star on a multi-pixel footprint while moving.
  vec2 raw=arc*arc/vec2(46.,14.);
  vec2 width=max(vec2(.54,.86),raw*vec2(.56,.79)+vec2(.124,.167));
  gl_PointSize=ceil(max(4.,arc));
  response=vec4((gl_PointSize*gl_PointSize)/width,raw/width*vec2(.95,.089));
  float blink=.989+.011*sin(spectrum.w*98.6+age*(.29+ray*.19));
  energy=color*(amount*blink*localLight*level*min(1.,arc*arc*.19));
  gl_Position=v.z<0.&&p.w>1.&&max(abs(p.x),abs(p.y))<p.w*1.03?p:vec4(2.,2.,2.,1.);
}
