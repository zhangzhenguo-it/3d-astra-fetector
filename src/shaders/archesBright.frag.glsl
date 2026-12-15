varying vec2 delta;
varying vec3 energy;
varying float radius,spread,strength,wind;
void main(){
  float r=length(delta),u=r/radius;
  if(u>1.)discard;
  vec2 axis=mat2(.969,.247,-.247,.969)*delta;
  float crossRay=min(abs(axis.x),abs(axis.y));
  float diagonal=.7071*min(abs(axis.x+axis.y),abs(axis.x-axis.y));
  // Aperture diffraction and an optically broader wind halo. Integrate
  // the narrow spikes over one pixel, even for subpixel movement.
  float spikes=(.105*lineLight(crossRay,1.95,1.)+.022*lineLight(diagonal,2.41,1.))*
    strength*exp(-u*(8.24-2.07*strength));
  float v=spread*spread;
  float core=exp(-r*r/(v+.167))*v/(v+.167);
  // Reserve most of the wide-angle scatter for the shared HDR lens.
  // Hundreds of overlapping local halos otherwise wash out the core.
  float air=(.092+.035*wind)*exp(-r*.83/spread)+
    strength*(.016*exp(-24.*u)+.00285*exp(-6.11*u));
  gl_FragColor=vec4(energy*(1.18*core+air+spikes)*(1.-smoothstep(.73,1.,u)),1.);
}
