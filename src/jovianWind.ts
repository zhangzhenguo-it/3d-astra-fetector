// Tangent coordinates increase towards the east and north. Lengths are in
// semi-axes of the Great Red Spot, velocities in those units per film second.
// The profile is idealised, not a claimed set of observed wind speeds.
import { smooth, track, type Track, mix } from './math.ts'

export const redSpot={lon:130.8,lat:-20.1,a:7.8,b:4.6}
export const domain=[5.4,3.6] as const
export const windRange=.34
const winds:Track=[
  [-90,0],[-66,.011],[-59,-.018],[-54,.018],[-50,-.023],[-46,.019],[-41,-.022],
  [-37.4,.035],[-33.8,-.023],[-30,.041],[-27.6,-.026],[-24.2,.072],
  [-21.4,.033],[-19.8,.008],[-17.7,-.021],[-15.5,-.068],[-12.7,-.012],
  [-9.5,.091],[-6.8,.121],[-2.9,.054],[.8,.071],[4.2,.058],[7,.111],
  [9.4,.067],[12,-.018],[15.6,-.061],[18,.006],[21.2,.139],[23.1,.063],
  [26,-.029],[29.8,.057],[33,-.017],[36.7,.049],[40,-.044],[45,.021],
  [49,-.028],[53,.025],[57,-.021],[62,.012],[69,-.006],[90,0]
]
export const jet=(latitude:number)=>track(latitude,winds)[0]

// Use a stream function so the incoming jets part around the storm and
// reconnect in its wake, with no gap or material sink at the perimeter.
// The central region is quiet. The fast collar runs counterclockwise.
const dr=1/1024
const radial=new Float64Array(2049)
for(let i=1;i<radial.length;i++){
  const r=(i-.5)*dr
  const omega=(.067+.156*smooth(.19,.91,r))*(1-smooth(.89,1.52,r))
  radial[i]=radial[i-1]-r*omega*dr
}
function cyclone(r:number){
  const h=Math.min(2047,r/dr),i=Math.floor(h)
  return mix(radial[i],radial[i+1],h-i)-radial[2048]
}
// Centre, two e-folding radii and signed angular velocity. The large
// counter-rotating pairs lie in the disturbed southern equatorial belt.
const vortices=[
  [-.225,.034,.18,.196,.095],[.362,.236,.126,.108,-.083],
  [-.72,-.31,.092,.073,.127],[.698,-.51,.10,.112,-.104],
  [-1.14,.52,.13,.128,-.30],[-1.51,.78,.185,.26,.28],[-1.87,.82,.21,.24,-.34],
  [-2.34,.43,.16,.135,.19],[-2.77,.89,.305,.294,-.223],[-3.41,.655,.166,.191,.218],
  [-4.1,.553,.24,.241,-.235],[.605,1.53,.35,.33,-.194],[1.35,.43,.12,.142,.19],
  [1.73,.2,.29,.165,-.18],[-.39,-1.49,.2,.137,-.286],[-1.61,-1.76,.35,.254,.26],
  [.697,-1.561,.135,.162,.184],[2.87,-.11,.208,.26,.19],[-.64,2.44,.178,.193,-.21]
]
function psi(x:number,y:number,band:number){
  const u=x+.027*Math.sin(3.6*y+.97*x)+.009*Math.cos(7.4*y-1.38*x)
  const v=y+.028*Math.sin(4.43*x-2.11*y)-.018*Math.cos(3.82*y+1.9*x)+.01
  const r=Math.sqrt(u*u+v*v)
  let h=cyclone(r)+band*smooth(1.025,1.97,r)
  // Smaller corrugations seed filaments without a discontinuous spray
  // of random noise. Fade them out where the regional and global jets join.
  const ripple=.00071*Math.sin(x*10.7+y*6.1)*Math.cos(y*9.1-x*3.06)
    +.00029*Math.sin(x*23.2-y*10.2)*Math.sin(y*18.4+3.4*x)
  return h+ripple*smooth(.23,.81,r)*smooth(4.72,3.6,Math.abs(x))*smooth(3,2.06,Math.abs(y))
}

export const windWidth=432,windHeight=288
export function windField(){
  const W=windWidth,H=windHeight
  const dx=domain[0]*2/W,dy=domain[1]*2/H
  const stream=new Float64Array((W+2)*(H+2))
  const origin=H/2,profile=new Float64Array(H+2)
  const speed=(j:number)=>jet(redSpot.lat+redSpot.b*(j-origin)*dy)
  for(let j=origin+1;j<H+2;j++)profile[j]=profile[j-1]+dy*speed(j-1)
  for(let j=origin-1;j>=0;j--)profile[j]=profile[j+1]-dy*speed(j)
  for(let j=0;j<H+2;j++)for(let i=0;i<W+2;i++)
    stream[j*(W+2)+i]=psi((i-W/2-.5)*dx,(j-origin-.5)*dy,profile[j])
  for(const [xc,yc,w,b,spin] of vortices){
    for(let j=0;j<H+2;j++){
      const y=((j-origin-.5)*dy-yc)/b
      if(Math.abs(y)>5)continue
      const row=spin*w*b*Math.exp(-.5*y*y)
      for(let i=0;i<W+2;i++){
        const x=((i-W/2-.5)*dx-xc)/w
        if(Math.abs(x)<5)stream[j*(W+2)+i]+=row*Math.exp(-.5*x*x)
      }
    }
  }
  const field=new Float32Array(W*H*2)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=(j+1)*(W+2)+i+1,idx=2*(j*W+i)
    field[idx]=(stream[k+W+2]-stream[k-W-2])/(2*dy)
    field[idx+1]=(stream[k-1]-stream[k+1])/(2*dx)
  }
  return field
}
// A bounded interval of material transport prevents the orbital wide
// shots from stretching individual filaments indefinitely.
export function weatherTime(cue:number){
  const dt=cue-239.8
  return dt/Math.sqrt(1+dt*dt*.0069)
}
