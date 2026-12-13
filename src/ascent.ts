// Local altitude is in kilometres. These are cinematic waypoints on the
// playback clock, so distance continues to accumulate through every cut-off.
import { halfH, mix, smooth, track, V, type Track } from './math.ts'
import { orbitStart, radius, screenTime } from './voyage.ts'

export const liftoff=5.72
export const releaseTime=screenTime(37.31)
export const boosterTime=screenTime(18.63)
export const stageTime=screenTime(24.08)
export const upperTime=screenTime(26.05)
export const fairingTime=screenTime(30.11)

const height:Track=[
  [liftoff,0],[7.2,.0027],[9,.017],[10.47,.04],[12,.084],[14,.167],
  [16,.32],[19,.72],[22,1.52],[25,2.8],[28,4.68],[32,8.1],[36,13.3],
  [40,21.6],[boosterTime,40.8],[51,55.3],[stageTime,82.8],[upperTime,90],
  [fairingTime,127],[72,157],[releaseTime,183],[83,199],[orbitStart,208]
]
export const altitudeKm=(sec:number)=>track(sec,height)[0]

// The camera first looks up from the flame trench, arcs above the fairing
// to see the receding coast, then pulls back to reveal the wake over cloud.
export const ascentCamera:Track=[
  // Seconds, pivot, range, framing x/y, elevation, azimuth, bank in degrees.
  [0,35,121,.009,-.025,1,13,0],
  [2.62,32,108,-.014,-.05,1,10,0],
  [4.85,10,53,-.032,-.069,-6,-3,0],
  [5.87,7,43,-.018,-.035,-9,-6,-1],
  [7.17,9,54,.003,.03,-13,-9,-1.7],
  [10.47,33,131,-.019,.075,-21,-7,-3],
  [13.3,36,151,-.064,.096,-17,6,-3.7],
  [16.9,33,183,.014,.112,-5,24,-4.4],
  [20.35,31,137,.104,.072,6,31,-5],
  [23.9,35,105,.113,.032,15,20,-6.3],
  [27.6,39,121,.051,.063,12,1,-8],
  [31.8,30,192,-.074,.117,2,-17,-11.5],
  [35.93,30,157,-.121,.089,-9,-24,-14],
  [39.75,30,119,-.108,.054,-12,-8,-19],
  [43.12,29,103,-.052,.043,-10,11,-24],
  [46.18,28,108,-.014,.031,-9,17,-29],
  [48.97,26,119,-.022,.094,-6,6,-37],
  [51.9,30,158,-.044,.062,3,-5,-43],
  [54.34,34,109,.005,.064,6,-14,-51],
  [56.18,37.5,81,-.041,.011,-3,-11,-57],
  [58,40.5,55,-.065,-.041,-9,-7,-63],
  [59.33,42,50,.009,.026,-14,-12,-67],
  [62.71,52,72,.024,.058,-25,-17,-62],
  [64.9,53,81,.085,.095,-21,-18,-58],
  [66.69,58,48,.052,.032,-17,-10,-56],
  [68.25,59,39,.018,.002,-6,7,-54],
  [70.35,57,52,-.031,-.014,4,19,-61],
  [73.59,54,61,.046,.063,9,26,-65],
  [75.88,58.1,30,.101,.038,13,32,-69],
  [releaseTime,59.35,22,.132,.036,21,41,-71],
  [79.63,59.35,15,.126,.021,28,51,-68],
  [82.53,59.35,17,.043,-.016,25,55,-55],
  [85.69,59.35,22,-.069,.022,16,38,-43],
  [orbitStart,59.35,26,-.148,.084,7,24,-32]
]

// At first use the local tangent of a large sphere. Ease towards the wider
// orbital lens gradually, keeping the same tangent for the cloud deck, air
// and textured globe. Near the surface the globe's centre can be behind us.
const horizon:Track=[
  // Time, centre x, horizon y, optical diameter, ground spin/pole, sunlight.
  [9,0,-.66,24,-87,19,-5,-.66,.42,.29],
  [13.3,0,-.425,23,-86,19,-4,-.67,.46,.28],
  [16.9,0,-.156,22,-85,19,-4,-.68,.5,.22],
  [20.35,0,.045,21,-84.8,20,-5,-.69,.55,.27],
  [23.9,0,.212,20,-84.6,20,-6,-.69,.56,.31],
  [27.6,0,.149,18,-84.5,20,-7,-.71,.57,.32],
  [31.8,0,-.013,15,-84.2,21,-8,-.71,.57,.33],
  [35.93,0,-.206,12.5,-83.8,21,-9,-.71,.59,.34],
  [39.75,0,-.296,9.7,-83.1,22,-10,-.71,.60,.35],
  [43.12,0,-.256,7.9,-82.3,23,-11,-.71,.61,.35],
  [46.25,0,-.222,6.5,-81.3,24,-12,-.71,.61,.35],
  [49,0,-.179,5.89,-80.1,24,-13,-.76,.56,.35],
  [52,.015,-.032,5.31,-78.5,23,-14,-.79,.51,.35],
  [54.34,.024,.039,4.98,-76.5,22,-15,-.81,.47,.36],
  [56,.036,-.031,4.66,-74.3,22,-16,-.83,.43,.36],
  [58,.04,-.138,4.32,-72,22,-16,-.84,.41,.36],
  [61,-.04,-.173,3.94,-68.5,20,-15,-.85,.35,.33],
  [64.8,-.11,-.206,3.61,-62,18,-14,-.87,.28,.24],
  [67.81,-.18,-.255,3.38,-56,19,-13,-.91,.17,.019],
  [72.9,-.105,-.122,3.23,-45,20,-13,-.84,.19,-.101],
  [76.06,.065,-.19,3.12,-34,21,-14,-.76,.24,-.187],
  [82.12,.19,-.121,2.87,-19,19,-17,-.726,.43,-.32],
  [86.54,.31,.012,2.14,-4,15,-21,-.671,.4,-.396],
  [orbitStart,.308,.16,1.62,6,14,-24,-.62,.32,-.42]
]
export function horizonPose(sec:number,ar:number,km=altitudeKm(sec)){
  const [x,top,size,spin,tilt,roll,lx,ly,lz]=track(sec,horizon)
  const h=Math.max(.001,km)/radius.earth
  const d=mix(1/(halfH*Math.sqrt(h*(2+h))),size,smooth(28,51,sec))
  const beta=Math.atan(top*2*halfH)-Math.atan(halfH*d)
  const axis=V(x*2*ar*halfH*Math.cos(beta),Math.sin(beta),-Math.cos(beta)).normalize()
  return {axis,top,d,spin,tilt,roll,light:V(lx,ly,lz),tangent:1/Math.hypot(1,halfH*d)}
}
