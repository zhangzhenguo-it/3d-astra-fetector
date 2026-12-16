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
// The discovery of the red supergiant gets an 18.5 s wide hold. The
// lens returns to normal speed before the last 50 AU. Cygnus lies
// farther from Orion than from Boötes, with a 25 s wide hold of its own.
const betelgeuse:Track=[
  [0,1926],[.9,1926.9],[4,1931.5],[9.5,1939],[12,1943],[13,1944],[14,1945],
  [19,1956],[24,1974],[28,1987],[46.5,2034],[51,2047],[55,2058],
  [59,2068],[62,2074],[64,2077],[67,2080],[70,2083],[73,2086]
]
const cygnus:Track=[
  [0,2326],[.9,2326.9],[4,2331.5],[9.5,2339],[12,2343],[13,2344],[14,2345],
  [18,2351],[22,2360],[26,2371],[31,2383],[35,2394],[60,2454],
  [64,2463],[70,2477],[76,2490],[80,2498],[84,2506],[87.5,2511],[89.5,2513]
]
const cassiopeia:Track=[
  [0,2813],[15,2828],[16,2829],[20,2835],[26,2847],[30,2859],
  [35,2875],[61,2941],[65,2952],[72,2971],[78,2984],[84,2996],[89,3004],[92,3007]
]
// Keep the wide shot for 32 s. Slow again for the last few thousand
// kilometres so the beam gradually resolves around the star.
const crab:Track=[
  [0,3427],[16,3443],[18,3445],[24,3458],[30,3476],[36,3492],[68,3580],
  [74,3596],[80,3613],[87,3630],[93,3646],[98,3657],[102,3665],
  [106,3672],[111,3679],[117,3688],[122,3699],[126,3705],[128,3707]
]
// The Eagle crossing has a 37 s distant hold. Release the throttle
// before the 50 AU survey marker so its last approach plays in full.
const eagle:Track=[
  [0,4169],[16,4185],[18,4187],[24,4198],[31,4217],[39,4240],
  [76,4343],[82,4360],[91,4384],[100,4407],[107,4425],[115,4443],
  [122,4456],[128,4464],[134,4471],[140,4477],[144,4481]
]
// M16 to WR 104. Compress open space, hold the distant chase for 20 s,
// then return to 1:1 before reaching the dust. The last 38 s are the
// same uninterrupted approach on a direct entry and a full crossing.
const pinwheel:Track=[
  [0,4991],[14,5005],[15,5006],[18,5014],[22,5030],[42,5091],
  [45,5103],[46,5107],[47,5111],[48,5112],[86,5150]
]
// WR 104 to the Arches. 18 s to turn, 43 s in the distant chase.
// Ease out of the cruise before the near-side survey marker.
const arches:Track=[
  [0,5850],[18,5868],[19,5869],[25,5879],[33,5901],[41,5928],
  [84,6051],[93,6075],[105,6109],[117,6141],[129,6162],
  [137,6178],[144,6188],[145,6189],[162,6206]
]
// From the Arches lookout to the first cloud gap. Keep the 16 s turn,
// a 14 s distant hold and the final ten seconds at the native clock.
const galactic:Track=[
  [0,6912],[16,6928],[17,6929],[20,6935],[24,6947],[38,6999],
  [42,7011],[46,7017],[49,7021],[50,7022],[60,7032]
]
// Resolve absolute player times once. Shortening an earlier crossing
// shifts later chapters without editing their curves or their durations.
const crossings:Track[]=[]
let saved=0
for(const leg of [centauri,barnard,sirius,arcturus,betelgeuse,cygnus,cassiopeia,crab,eagle,pinwheel,arches,galactic]){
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
