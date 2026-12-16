// Distances in km, angles in radians unless a coordinate explicitly uses degrees.
import {rad,V} from './math.ts'

export const AU=149597870.7,C=299792.458,lightYear=C*86400*365.25
const pc=AU*648000/Math.PI
export const proximaLY=1.3012*pc/lightYear
export const binaryLY=pc/.75081/lightYear
export const barnardLY=pc/.5469759/lightYear

// Akeson et al. 2021, Tables 8–9. Propagate the AB barycentre from
// J2019.5 to the J2016 direction published for GJ 699 (González Hernández
// et al. 2024, Table 2). The catalogued RA motion includes cos(dec).
function direction(ra:number,dec:number){
  return V(Math.cos(ra*rad)*Math.cos(dec*rad),Math.sin(ra*rad)*Math.cos(dec*rad),Math.sin(dec*rad))
}
const years=2016-2019.5
const alpha=direction(219.85892215-years*3639.95/(3.6e6*Math.cos(-60.83163195*rad)),
  -60.83163195+years*700.40/3.6e6)
const gj699=direction(269.44850252544,4.73942005111)
// Use fixed distances and a common reference direction. The light time
// is a scale reference, independent of Astra's fictional flight clock.
const start=alpha.clone().multiplyScalar(binaryLY)
const end=gj699.clone().multiplyScalar(barnardLY)
export const barnardLegLY=start.distanceTo(end)
export const barnardTurn=alpha.angleTo(end.clone().sub(start))
export const barnardProperMotion=Math.hypot(-801.551,10362.394)/1000

// Orient the new crossing in the very same frame as the first two.
// All three coordinates are ICRS directions at the common J2016 epoch.
// Apply the catalogue proper motion to the J2000 direction of Sirius A.
const dec=-(16+42/60+58.0171/3600)
const rightAscension=15*(6+45/60+8.91728/3600)
const ra16=rightAscension-16*546.01/(3.6e6*Math.cos(dec*rad))
const north16=dec-16*1223.07/3.6e6
export const siriusParallax=.3789
export const siriusLY=pc/siriusParallax/lightYear
const sirius=direction(ra16,north16)
// α Boötis, HIP 69673. Use the same J2016 directional epoch as
// Sirius, including the cos(dec) factor in the reported eastward motion.
const booDec=19+10/60+56.6730/3600
const booRA=15*(14+15/60+39.67207/3600)
export const arcturusLY=pc/.08883/lightYear
const arcturus=direction(booRA-16*1093.39/(3.6e6*Math.cos(booDec*rad)),booDec-16*2000.06/3.6e6)
export const skyPositions={
  alpha:start,barnard:end,sirius:sirius.clone().multiplyScalar(siriusLY),
  arcturus:arcturus.multiplyScalar(arcturusLY),
  east:direction(ra16+90,0),north:direction(ra16,north16+90),away:sirius
}
export const siriusLegLY=end.distanceTo(skyPositions.sirius)
export const arcturusLegLY=skyPositions.sirius.distanceTo(skyPositions.arcturus)

// α Orionis (HIP 27989). ICRS J2000 direction, proper motion from
// Harper et al. (2017). Use a rounded route distance, since astrometric
// and asteroseismic estimates still differ substantially.
const oriRA=15*(5+55/60+10.30536/3600),oriDec=7+24/60+25.4304/3600
export const betelgeuseLY=700
export const betelgeusePosition=direction(oriRA+16*26.42/(3.6e6*Math.cos(oriDec*rad)),
  oriDec+16*9.60/3.6e6).multiplyScalar(betelgeuseLY)
export const betelgeuseLegLY=skyPositions.arcturus.distanceTo(betelgeusePosition)

// Adopted distance for this itinerary, separately from the VLBI estimate.
// HDE 226868, SIMBAD ICRS J2000, proper motion from Reid et al. (2011).
export const cygnusLY=6432
const cygDec=35+12/60+5.78451/3600
const cygRA=15*(19+58/60+21.675736/3600)
export const cygnusPosition=direction(cygRA-16*3.19/(3.6e6*Math.cos(cygDec*rad)),
  cygDec-16*6.35/3.6e6).multiplyScalar(cygnusLY)
export const cygnusLegLY=betelgeusePosition.distanceTo(cygnusPosition)

// CXOU J232327.9+584842. Its motion over the reference epoch is much
// smaller than the precision of the adopted position and distance.
// Keep the target at the compact object, slightly off the explosion centre.
export const casLY=11000
const casRA=15*(23+23/60+27.9/3600),casDec=58+48/60+42/3600
export const casPosition=direction(casRA,casDec).multiplyScalar(casLY)
export const casLegLY=cygnusPosition.distanceTo(casPosition)

// PSR J0534+2200 (B0531+21). J2000 direction from the Fermi 3PC
// timing solution. Adopt 6,500 ly independently of the fitted dispersion.
export const crabLY=6500
const crabRA=15*(5+34/60+31.94/3600),crabDec=22+52.1/3600
export const crabPosition=direction(crabRA,crabDec).multiplyScalar(crabLY)
export const crabLegLY=casPosition.distanceTo(crabPosition)
export const crabNorth=direction(crabRA,crabDec+90),crabEast=direction(crabRA+90,0)

// WFC3 field heic1501a, J2000. In this orientation north is 35° to
// the left of vertical. The near boundary is a survey convention for
// an extended object. Never assign the whole cloud a stellar radius.
export const eagleLY=6500,eagleFront=35
const eagleRA=15*(18+18/60+52.72/3600),eagleDec=-(13+50/60+21.97/3600)
export const eaglePosition=direction(eagleRA,eagleDec).multiplyScalar(eagleLY)
const earth=eaglePosition.clone().normalize().negate()
const north=direction(eagleRA,eagleDec+90),west=direction(eagleRA+90,0).negate()
export const eagleBasis={
  x:west.applyAxisAngle(earth,-35*rad),
  y:north.applyAxisAngle(earth,-35*rad),
  z:earth
}
export const pillarsLegLY=crabPosition.distanceTo(eaglePosition)
export const eagleLegLY=pillarsLegLY-eagleFront

// WR 104, J2000 (PACWB). Expansion distance for a 1,220 km/s wind,
// Soulain et al. 2018. Depart from the Pillars, not the M16 entry marker.
const wrRA=15*(18+2/60+4.1/3600),wrDec=-(23+37/60+42/3600)
export const wrLY=2580*pc/lightYear
export const wrPosition=direction(wrRA,wrDec).multiplyScalar(wrLY)
export const wrLegLY=eaglePosition.distanceTo(wrPosition)
export const wrNorth=direction(wrRA,wrDec+90),wrWest=direction(wrRA+90,0).negate()

// J2000 HST/NICMOS field centre. Keep the adopted Hubble distance
// independent of the less certain depth relative to the Galactic centre.
const archesRA=15*(17+45/60+50.5/3600),archesDec=-(28+49/60+28/3600)
export const archesLY=25000
export const archesPosition=direction(archesRA,archesDec).multiplyScalar(archesLY)
export const archesNorth=direction(archesRA,archesDec+90),archesWest=direction(archesRA+90,0).negate()
export const archesCentreLY=wrPosition.distanceTo(archesPosition)
// Survey starts on the near side of the ~3 pc field mapped by HST.
// This marker is a camera convention, not a physical tidal boundary.
export const archesFrontLY=10,archesLegLY=archesCentreLY-archesFrontLY

// Sgr A* (ICRS). Use the GRAVITY distance to convert the measured
// angular offset, not the difference of two rounded public distances.
// Depth between the Arches and the nucleus is uncertain. Assume zero
// line-of-sight separation in the local model (axes west, north, near).
export const centrePc=8277,centreLY=centrePc*pc/lightYear
const sight=direction(15*(17+45/60+40.04/3600),-(29+28.1/3600))
export const centreOffset=V(sight.dot(archesWest),sight.dot(archesNorth),0).multiplyScalar(centreLY)

export function eccentricAnomaly(mean:number,e:number){
  let E=mean
  for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E))
  return E
}
