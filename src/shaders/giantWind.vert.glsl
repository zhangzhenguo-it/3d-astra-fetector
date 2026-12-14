attribute vec3 origin;
attribute vec4 bearing;
attribute vec4 parcel;
varying vec3 ribbon;
varying float intensity;
void main(){
  float phase=parcel.z;
  float reach=parcel.x;
  float gust=smoothstep(.2,.39,reach);
  float time=days*mix(.84,.317,gust);
  float s=position.y+.5;
  float breath=.79+.16*sin(time+phase)+.05*mode;
  // The flow fans out and accelerates. Streaks are rooted in the same
  // rotating frame as the cells and spread radially, never on the lens.
  float h=reach*s*(.36+.64*s)*breath;
  vec3 axis=bearing.xyz;
  vec3 crosswind=cross(origin,axis);
  float billow=sin(phase+s*6.3-time*.76);
  vec3 lift=origin+axis*(h*(bearing.w+.049*billow))+
    crosswind*(h*(.092*sin(phase*1.7-s*3.6+time*.55)+.028*billow));
  vec3 normal=normalize(lift);
  vec3 point=normal*(.989+h);
  vec3 sight=toStar*(-centre/radius)-point;
  vec3 side=normalize(cross(normal,normalize(sight))+.026*axis);
  point+=position.x*parcel.y*(.5+s*1.42)*side;
  vec4 view=modelViewMatrix*vec4(point,1.);
  gl_Position=projectionMatrix*view;
  // A parcel passing the observer dissolves before its angular width
  // can cover the frame. Faint emission survives over the bright limb.
  float depth=length(sight);
  float limb=1.-smoothstep(.14,.89,abs(dot(normal,normalize(sight))));
  float heat=cell(gas(transport(origin)).rg);
  ribbon=vec3(position.x,s,phase+parcel.w*.261);
  intensity=power*detail*smoothstep(.065,.52,depth)*(.037+.963*limb)*
    (.37+heat)*(.19+.81*parcel.w)*mix(.75,.094,gust)*exp(-h*1.77);
}
