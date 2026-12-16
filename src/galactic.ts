import {archesExit} from './arches.ts'
import {AU,C,centreOffset,lightYear} from './astrometry.ts'
import {rad,V} from './math.ts'
import {playbackStops} from './stellarClock.ts'

// The last 27 seconds include the turn, departure and empty field.
// There is no arrival at M31 and therefore no new skippable crossing.
export const farewell={turn:1333,aligned:1343,burn:1344,gone:1356,hold:4} as const
export const periapsis=1141
const surveyActs={
  galactic:0,nuclear:190,minispiral:390,sStars:650,
  slingshot:1105,escape:1175,milkyWay:1245
} as const
export const centreActs={...surveyActs,onward:farewell.turn} as const
export const centreShots={
  ...surveyActs,cloudRidge:52,cloudNursery:112,redGiant:246,youngStars:330,
  westernArc:446,northernArm:504,easternArm:556,ionBar:605,
  s2Orbit:708,s29Pass:772,s301Pass:786,sagittarius:850,shadow:906,plasma:958,
  magnetic:1012,lightRing:1070,bulge:1213,spiralArms:1280
} as const
export const finaleLength=farewell.gone+farewell.hold
export const centreDurations:Record<keyof typeof centreShots,number>={
  galactic:36,cloudRidge:36,cloudNursery:42,nuclear:39,redGiant:43,youngStars:39,
  minispiral:39,westernArc:36,northernArm:37,easternArm:35,ionBar:30,
  sStars:35,s2Orbit:64,s29Pass:14,s301Pass:27,sagittarius:39,shadow:35,plasma:36,magnetic:36,lightRing:27,
  slingshot:28,escape:30,bulge:26,milkyWay:27,spiralArms:12
}
const arrival=7032
const times=Object.fromEntries(Object.entries(centreShots).map(([id,t])=>[id,arrival+t])) as Record<keyof typeof centreShots,number>
export const centreKeys={centreFlight:6928,...times,onward:arrival+farewell.turn,finale:arrival+finaleLength}
export const centreStops=playbackStops(centreKeys)
export const centreWindows=(Object.keys(centreShots) as (keyof typeof centreShots)[]).filter(id=>id!=='galactic')
  .map(id=>({id,stellar:true as const,start:centreStops[id],end:centreStops[id]+centreDurations[id]}))

// The last shot is already well outside the Arches core. Measure from
// that viewpoint to a survey waypoint 66 ly from the dynamical centre.
const {az,el,r,north}=archesExit
const lookout=V(Math.sin(az*rad)*Math.cos(el*rad),Math.sin(el*rad),Math.cos(az*rad)*Math.cos(el*rad)).multiplyScalar(r)
lookout.y+=north
export const entryDirection=lookout.sub(centreOffset)
export const surveyRadius=66,centreLegLY=entryDirection.length()-surveyRadius
export const centreDeparture={advance:3,speed:.5}
const span=arrival-centreKeys.centreFlight,au=AU/lightYear
export const centreRanges=[
  [-span,centreLegLY-centreDeparture.advance],[-93,52.1],[-85,47],[-70,36.2],[-50,21.1],
  [-33,9.9],[-24,4.57],[-19,1.16],[-15,.101],[-12,478*au],
  [-10,50*au],[-6,8.1*au],[-3,2.37*au],[0,au]
].map(([t,d])=>[(t+span)/span,Math.log(centreLegLY/d)])

export const centralMass=4.297e6,mu=centralMass*1.3271244e11 // km³/s²
export const rg=mu/(C*C),rgAU=rg/AU,auPerLy=lightYear/AU
export const s301PeriTime=798,flarePeak=1025,giantAU=.742
