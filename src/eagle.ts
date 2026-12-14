import {AU,eagleLegLY,lightYear} from './astrometry.ts'
import {V} from './math.ts'
import {playbackStops} from './stellarClock.ts'

export const eagleKeys={
  eagleFlight:3785,eagle:4081,eagleCluster:4112,eaglePillars:4146,eagleDepth:4183,
  eagleEdge:4221,eagleEggs:4258,eagleCore:4290,eagleDisk:4324,eagleIgnition:4365,
  eagleFactory:4401,eagleYoung:4433,eagleJets:4471,eagleShock:4507,eagleVista:4545,interstellar:4591
}
export const eagleStops=playbackStops(eagleKeys)
// Independent of the angular magnification. The flight ends at a survey
// marker on the near side of M16. The rest of the flight is local.
export const eagleDeparture={advance:365.9572788822,speed:76.46188}
const span=eagleKeys.eagle-eagleKeys.eagleFlight,au=AU/lightYear
const ranges=[
  [-span,eagleLegLY-eagleDeparture.advance],[-284,11642],[-264,10560],[-241,9270],
  [-209,8230],[-190,7395],[-160,5660],[-138,4060],[-119,2600],[-97,1540],
  [-82,940],[-69,530],[-56,263],[-45,135],[-38,74],[-30,33],[-24,11],[-20,3.6],
  [-15,.22],[-12,608*au],[-10,50*au],[-6,11*au],[-3,3.5*au],[0,au]
]
export const eagleRanges=ranges.map(([t,d])=>[(t+span)/span,Math.log(eagleLegLY/d)])
// Preserve the four clouds' relative placement in STScI model units.
// The camera and every light use the same right-handed frame (x,z,−y).
export const modelLY=4/69.79
export const modelAU=modelLY*lightYear/AU
export const pillars=V(2.5,15.7,16)
export const cluster=V(29,168,-3)
export const proto=V(8.28,31.65,16.52)
// A typical 1,000 AU globule is just over a voxel across on the large
// grid. Resolve a handful separately on the illuminated crown of P2.
// Positions are artistic placements on the reconstructed surface. The
// last three numbers are diameter in AU, exposed length and neck erosion.
export const globules=[
  [9.78,33.61,15.47,1020,1.02,.21],
  [9.11,33.37,16.13,810,.83,1.16],
  [8.88,33.42,15.01,1190,.54,.05],
  [10.4,33.57,14.85,560,.36,.16],
  [8.33,33.15,16.16,740,.54,.38],
  [9.7,33.38,16.13,470,.31,.09],
  [8.67,32.81,16.74,620,.71,.79]
].map(([x,y,z,diameter,length,erosion],i)=>{
  const root=V(x,y,z)
  const head=root.clone().addScaledVector(cluster.clone().sub(root).normalize(),length)
  return {root,head,radius:diameter/(2*modelAU),length,erosion,seed:i*3.714+.18}
})
export const newborn=V(-4.51,21.81,-17.83)
export const engine=V(-8.05,37.19,-10.56)
export const jetAxis=V(.83,-.54,.27).normalize()
export const bowRange=10.76
// The knot and the tracking camera follow the same curved centreline.
// Its lateral displacement vanishes at the engine and at both bows.
export function jetSpine(s:number){
  const bend=Math.sin(Math.PI*Math.abs(s)/bowRange)
  return engine.clone().addScaledVector(jetAxis,s)
    .addScaledVector(V(.545,.838,0),(.061*Math.sin(s*1.33)+.018*Math.sin(s*2.68))*bend)
    .addScaledVector(V(.07,.14,-.95),.087*Math.sin(.756*s)*bend)
}
export const bow=jetSpine(bowRange)
