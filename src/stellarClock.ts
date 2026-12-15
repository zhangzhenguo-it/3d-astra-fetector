import {track,type Track} from './math.ts'

// [Seconds since departure, original camera cue]. Keep the full motion
// of each shot, easing the camera into the turn, wide hold and final
// approach. The neighbouring surveys play at their original speed.
const centauri:Track=[
  [0,785],[.5,785.5],[1.4,787.6],[3.42,791.8],[4.3,794.5],[5,798],[5.75,800],
  [6.85,806],[8.2,813],[9.5,818],[10.25,821],[14.25,830],
  [15.9,839],[16.55,842.6],[17.45,845.4],[18.6,847.8],
  [19.45,849.35],[19.85,849.85],[20,850]
]
const barnard:Track=[
  [0,1105],[.6,1105.6],[1.5,1107.6],[3.65,1111.8],[4.7,1115],[6.5,1125],
  [7.45,1130],[8.53,1134.5],[9.56,1139],[11.45,1147],[12.5,1153],[17.5,1169],
  [18.17,1173.5],[18.95,1177.9],[19.73,1183.5],[20.4,1187],
  [21,1190.5],[22.6,1196.5],[23.6,1199.6],[23.85,1199.85],[24,1200]
]
const sirius:Track=[
  [0,1450],[0.5,1450.5],[2.5,1458],[5.5,1470],[7,1475],
  [8.36,1478.85],[9.5,1481.55],[12.35,1487],[13.5,1490],[16,1506],
  [22.5,1534],[25.61,1556.25],[26.56,1561.55],[27.93,1566.65],
  [29.73,1574.73],[29.9,1574.9],[30,1575]
]
const arcturus:Track=[
  [0,1755],[1,1756],[5,1765],[8.5,1772],[11,1777.5],[11.5,1778],[12,1778.5],
  [14.25,1782.5],[21.5,1792],[23,1794],[34,1816],
  [37.45,1826.5],[41.1,1836.2],[43,1839.65],[45.05,1843.5],[45.95,1845.63],
  [47.11,1849.61],[47.35,1849.85],[47.5,1850]
]
const cygnus:Track=[
  [0,1926],[.9,1926.9],[4,1931.5],[9.5,1939],[12,1943],[13,1944],[14,1945],
  [18,1951],[22,1960],[26,1971],[30,1983],[34,1994],[58,2054],
  [62,2063],[68,2077],[74,2090],[78,2098],[82,2106],[85.5,2111],[87.5,2113]
]
const cassiopeia:Track=[
  [0,2413],[15,2428],[16,2429],[20,2435],[26,2447],[30,2459],
  [35,2475],[61,2541],[65,2552],[72,2571],[78,2584],[84,2596],[89,2604],[92,2607]
]
// Keep the wide shot for 32 s. Slow again for the last few thousand
// kilometres so the beam gradually resolves around the star.
const crab:Track=[
  [0,3027],[16,3043],[18,3045],[24,3058],[30,3076],[36,3092],[68,3180],
  [74,3196],[80,3213],[87,3230],[93,3246],[98,3257],[102,3265],
  [106,3272],[111,3279],[117,3288],[122,3299],[126,3305],[128,3307]
]
// The Eagle crossing has a 37 s distant hold. Release the throttle
// before the 50 AU survey marker so its last approach plays in full.
const eagle:Track=[
  [0,3769],[16,3785],[18,3787],[24,3798],[31,3817],[39,3840],
  [76,3943],[82,3960],[91,3984],[100,4007],[107,4025],[115,4043],
  [122,4056],[128,4064],[134,4071],[140,4077],[144,4081]
]
// M16 to WR 104. Compress open space, hold the distant chase for 20 s,
// then return to 1:1 before reaching the dust. The last 38 s are the
// same uninterrupted approach on a direct entry and a full crossing.
const pinwheel:Track=[
  [0,4591],[14,4605],[15,4606],[18,4614],[22,4630],[42,4691],
  [45,4703],[46,4707],[47,4711],[48,4712],[86,4750]
]
// WR 104 to the Arches. 18 s to turn, 43 s in the distant chase.
// Ease out of the cruise before the near-side survey marker.
const arches:Track=[
  [0,5450],[18,5468],[19,5469],[25,5479],[33,5501],[41,5528],
  [84,5651],[93,5675],[105,5709],[117,5741],[129,5762],
  [137,5778],[144,5788],[145,5789],[162,5806]
]
// From the Arches lookout to the first cloud gap. Keep the 16 s turn,
// a 14 s distant hold and the final ten seconds at the native clock.
const galactic:Track=[
  [0,6512],[16,6528],[17,6529],[20,6535],[24,6547],[38,6599],
  [42,6611],[46,6617],[49,6621],[50,6622],[60,6632]
]
// Resolve absolute player times once. Shortening an earlier crossing
// shifts later chapters without editing their curves or their durations.
const crossings:Track[]=[]
let saved=0
for(const leg of [centauri,barnard,sirius,arcturus,cygnus,cassiopeia,crab,eagle,pinwheel,arches,galactic]){
  const start=leg[0][1]-saved
  const [duration,last]=leg.at(-1)!
  crossings.push(leg.map(([elapsed,cue])=>[start+elapsed,cue]))
  saved=last-(start+duration)
}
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
