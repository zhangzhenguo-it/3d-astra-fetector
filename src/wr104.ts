import {AU,lightYear,wrLegLY} from './astrometry.ts'
import {playbackStops} from './stellarClock.ts'

// Seconds after reaching the close pair. Scene, data windows, captions
// and the score share this schedule, independent of cruise compression.
export const wrCuesAt={
  wr104:0,wrSpiral:48,wrCompanion:98,wrShells:142,wrPair:224,
  wrCarbon:282,wrOB:346,wrShock:406,wrDust:460,wrTurn:520,
  wrTilt:592,wrVista:638,interstellar:700
} as const
const survey=Object.fromEntries(Object.entries(wrCuesAt).map(([id,sec])=>[id,4750+sec])) as Record<keyof typeof wrCuesAt,number>
export const wrKeys={wrFlight:4605,...survey}
export const wrStops=playbackStops(wrKeys)
const span=wrKeys.wr104-wrKeys.wrFlight,au=AU/lightYear
export const wrDeparture={advance:wrLegLY-2220,speed:21}
export const wrArrival=15*AU
// Log range to the binary's center of mass. The 2 ly entry lies
// outside the dust plume so the approach crosses its near side.
export const wrRanges=[
  [-span,2220],[-137,2030],[-120,1670],[-90,1180],[-59,625],
  [-56,383],[-51,112],[-46,25],[-43,10.3],[-41,5.65],[-39,2.89],
  [-38,2],[-34,.49],[-31,.166],
  [-27,3450*au],[-22,935*au],[-17,251*au],[-12,77*au],[-10,50*au],
  [-7,29*au],[-4,19*au],[0,wrArrival/lightYear]
].map(([t,d])=>[(t+span)/span,Math.log(wrLegLY/d)])

// AU in a right-handed frame, +Z along the pole. Adopted stellar
// parameters from Soulain et al. (2022). Only the period and the
// primary's wind speed enter the ballistic pitch, not the camera clock.
export const period=241.5
export const carbon={solarMass:10,solarRadius:6,solarPower:140000,temperature:45000,speed:1220,loss:8e-6}
export const ob={solarMass:20,solarRadius:13.5,solarPower:130000,temperature:30000,speed:2000,loss:5e-8}
export const pitch=period*86400*carbon.speed/AU
export const extent=30*pitch
export const separation=Math.cbrt((carbon.solarMass+ob.solarMass)*(period/365.25)**2)
export const orbitB=separation*carbon.solarMass/(carbon.solarMass+ob.solarMass)
export const orbitA=separation-orbitB
const momentum=Math.sqrt(ob.loss*ob.speed/(carbon.loss*carbon.speed))
export const shockGap=separation*momentum/(1+momentum)
export const apex=orbitB-shockGap
export const carbonRadius=carbon.solarRadius*695700/AU
export const obRadius=ob.solarRadius*695700/AU
export const projectedB=.9755*2580
