import {track,type Track} from './math.ts'

// Each pair is [seconds on the player, seconds on the original camera rig].
// Keep every pose, sky bearing and depth key. Give the turns and the long
// holds more time than a uniform speed-up, and meet the flybys at unit speed.
const sirius:Track=[
  [1450,1450],[1450.5,1450.5],[1452.5,1458],[1455.5,1470],[1457,1475],
  [1458.36,1478.85],[1459.5,1481.55],[1462.35,1487],[1463.5,1490],[1466,1506],
  [1472.5,1534],[1475.61,1556.25],[1476.56,1561.55],[1477.93,1566.65],
  [1479.73,1574.73],[1479.9,1574.9],[1480,1575]
]
const arcturus:Track=[
  [1660,1755],[1661,1756],[1665,1765],[1668.5,1772],[1671,1777.5],[1671.5,1778],[1672,1778.5],
  [1674.25,1782.5],[1681.5,1792],[1683,1794],[1694,1816],
  [1697.45,1826.5],[1701.1,1836.2],[1703,1839.65],[1705.05,1843.5],[1705.95,1845.63],
  [1707.11,1849.61],[1707.35,1849.85],[1707.5,1850]
]
const crossings=[sirius,arcturus]
const rates={start:[1],end:[1]}
export function stellarKeyTime(sec:number){
  let offset=0
  for(const keys of crossings){
    if(sec<=keys[0][0])break
    const [end,last]=keys.at(-1)!
    if(sec<end)return track(sec,keys,rates)[0]
    offset=last-end
  }
  return sec+offset
}

// Invert only when preparing the schedule and the score, never per frame.
export function stellarScreenTime(cue:number){
  let offset=0
  for(const keys of crossings){
    if(cue<keys[0][1])break
    const [end,last]=keys.at(-1)!
    if(cue<=last){
      const knot=keys.find(k=>k[1]===cue)
      if(knot)return knot[0]
      let lo=keys[0][0],hi=end
      for(let i=0;i<48;i++){
        const mid=(lo+hi)/2
        if(stellarKeyTime(mid)<cue)lo=mid
        else hi=mid
      }
      return (lo+hi)/2
    }
    offset=last-end
  }
  return cue-offset
}
export function playbackStops<K extends string>(keys:Record<K,number>){
  const times={} as Record<K,number>
  for(const k in keys)times[k]=stellarScreenTime(keys[k])
  return times
}
