import { smooth } from './math.ts'
import { beltTime } from './voyage.ts'

// Seconds from the outward crossing, lateral offsets, and radius. The
// foreground passes share their closest visible approach with the score.
export const passes=[
  [.89,-39,14,5.3],[2.83,35,-9,4.38],[4.38,-31,-15,3.9],
  [6.29,33,17,5.71],[7.94,-35,12,4.84],[10.83,40,11,3.73],
  [13.2,-39,-3,3.31],[18.05,38,15,3.64],[23.46,-41,11,2.86]
]
export const passTimes=passes.map(([at])=>beltTime+at)
export const beltSpeed=84
export const farRange=2200
export const beltApproach=beltTime-24

// Fixed-size rocks in one finite corridor. Each rock has its own depth and
// never wraps back through the far plane. The leading edge is deliberately
// sparse. The denser group gives way to smaller objects on the way to Ceres.
export function placement(group:number,i:number,x:number,y:number,depth:number,size:number){
  const hero=i*5+group
  if(group<5&&hero<passes.length){
    const [time,x,y,r]=passes[hero]
    return [x,y,time+.92,r]
  }
  const u=depth/1360
  const time=u<.68?2.3+19.2*(u/.68)**.74:21.5+43.3*(u-.68)/.32
  const scale=(.44+.49*smooth(2.3,11,time))*(1-.75*smooth(10,26,time))
  return [x,y*.93,time,size*scale]
}
