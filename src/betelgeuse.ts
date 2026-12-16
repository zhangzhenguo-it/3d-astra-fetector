import {Quaternion,type Vector3} from 'three'
import {betelgeuseLY,lightYear} from './astrometry.ts'
import {playbackStops} from './stellarClock.ts'
import {rad,smooth,pulse} from './math.ts'

// VLTI K-band diameter (Jan 2019) scaled to the adopted route distance.
// The mass is a model estimate. Bolometric power follows from the same
// radius and temperature, not the variable visual magnitude.
export const discMas=42.61
export const redRadius=betelgeuseLY*lightYear*Math.tan(discMas*rad/7.2e6)
const temperature=3650
export const betelgeuse={
  mass:19.5,radius:redRadius/695700,temperature,spectral:'M1–M2 Ia–Iab',
  luminosity:4*Math.PI*(redRadius*1000)**2*5.670374419e-8*temperature**4/3.828e26
}
export const redKeys={
  betelgeuseFlight:1944,betelgeuse:2086,betelgeuseCells:2122,betelgeuseBurst:2166,
  betelgeuseDust:2212,betelgeuseDimming:2250,betelgeuseReturn:2290,toCygnus:2326
}
export const redStops=playbackStops(redKeys)
export const redDiameter=.391
export const redPace={enter:.021,leave:0}
// Advance along the next line of sight at each end of the survey, in ly.
// The outgoing motion also has a transverse component until the turn ends.
export const orionTurn={advance:.008,rate:.69}
export const swanTurn={advance:.016,rate:.69}

// Rotate the departing camera and its radius vector together. The law
// of cosines fixes the range to the next target without a jump in either
// the sky or the angular diameter of the departing star.
export function bendCourse(eye:Vector3,outbound:Vector3,span:number,turn:typeof orionTurn,dt:number){
  const r=eye.length(),f=turn.advance*Math.exp(turn.rate*dt)
  const along=(r*r+f*(2*span-f))/(2*span)
  const direction=eye.clone().projectOnPlane(outbound)
    .setLength(Math.sqrt(Math.max(0,r*r-along*along))).addScaledVector(outbound,along)
  const twist=new Quaternion().setFromUnitVectors(eye.clone().normalize(),direction.normalize())
  return new Quaternion().slerp(twist,smooth(-8,-1,dt))
}

// The eruption is one event, seen first in profile and later through the
// cooling cloud. These cues drive the displaced surface, flow, dust and
// lighting. Seeking to the middle of the event needs no simulation warmup.
export const burstPeak=104
export const minimumLight=187
export const sourceLatitude=21*rad
export function redActivity(t:number){
  const height=.68*smooth(82,117,t)+.32*smooth(108,152,t)+.39*smooth(143,226,t)
  const hot=pulse(77,burstPeak,110,142,t)
  const cool=pulse(114,157,196,229,t)
  const dust=pulse(144,minimumLight,191,231,t)
  const eclipse=pulse(150,minimumLight,192,222,t)
  return {height,hot,cool,dust,eclipse}
}

// Share the unresolved star and its diffraction across the turn.
export const redTint=[1.72,.346,.093] as const
export function redFlux(d:number){
  const log=Math.log2(Math.max(1e-12,d))
  const flux=.78+.28*smooth(-22,-14,log)+.26*smooth(-14,-6,log)
  const power=.05*smooth(-25,-16,log)+.213*smooth(-15,-7,log)+.54*smooth(-7,-2.7,log)
  return {flux,glare:flux*power*smooth(.53,.142,d)}
}
