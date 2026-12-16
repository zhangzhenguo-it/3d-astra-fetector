import {playbackStops,stellarKeyTime} from './stellarClock.ts'
import {AU,arcturusLegLY,lightYear,skyPositions} from './astrometry.ts'
import {siriusExit,siriusOffset} from './sirius.ts'
import {TAU,V} from './math.ts'

// Ramírez & Allende Prieto (2011). Infer bolometric luminosity from
// the same radius and temperature rather than using visual brightness.
const radius=25.4,temperature=4286
export const giantRadius=695700*radius
export const arcturus={
  mass:1.08,radius,temperature,spectral:'K1.5 III',
  luminosity:4*Math.PI*(giantRadius*1000)**2*5.670374419e-8*temperature**4/3.828e26
}
export const giantKeys={arcturus:1850,toBetelgeuse:1926}
export const giantStops=playbackStops(giantKeys)
export const giantPace={enter:.039,leave:-.052}
export const giantDiameter=.258
// The SMEI signal is one measured mode, not a unique pulsation period.
// The stellar clock advances by 0.38 d per second of the flyby.
export const periodDays=1/(3.51e-6*86400)
export const giantDayRate=.38
export const giantDays=(t:number)=>(stellarKeyTime(t)-giantKeys.arcturus)*giantDayRate
export const oscillation=(t:number)=>Math.sin(TAU*giantDays(t)/periodDays)
export const molecularRadii=[1.04,2.6] as const
export const windSpeed=42.5

// Start at the actual point on the departing B orbit. The flight plan
// reports the full A–Arcturus length, even though some of it is behind us.
const incoming=skyPositions.sirius.clone().sub(skyPositions.barnard)
const pole=V().crossVectors(incoming,siriusOffset).normalize()
export const exitPosition=skyPositions.sirius.clone().addScaledVector(siriusOffset,1/lightYear)
  .addScaledVector(siriusOffset.clone().normalize().applyAxisAngle(pole,-siriusExit.angle),
    siriusExit.distanceAU*AU/lightYear)
export const giantFirst=1-exitPosition.distanceTo(skyPositions.arcturus)/arcturusLegLY
