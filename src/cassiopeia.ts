import {C,lightYear} from './astrometry.ts'
import {halfH,V} from './math.ts'
import {playbackStops} from './stellarClock.ts'

// Distances are light-years in the remnant and km in the local metric.
// Use a single illustrative carbon-atmosphere fit (Wijngaarden et al.
// 2019). Neither the radius nor the temperature map is a direct image.
const mass=1.65,radius=12.9,temperature=2e6
const rs=2*1.3271244e11*mass/(C*C),compactness=rs/radius
const lapse=Math.sqrt(1-compactness)
export const cco={
  id:'CXOU J232327.9+584842',mass,radius,temperature,rs,compactness,lapse,
  impact:radius/lapse,redshift:1/lapse-1,escape:C*Math.sqrt(compactness),
  gravity:rs*C*C*500/(radius**2*lapse),
  luminosity:4*Math.PI*(radius*1000)**2*5.670374419e-8*temperature**4
}
export const remnant={age:350,shell:6.5,shock:8.4,shockSpeed:5000,echo:170}
// Roughly 7 arcsec projected offset. The radial component is unknown.
// +Z points toward Earth. X and Y lie in the plane of the Webb mosaic.
export const kick=V(-.33,-.183,0)
export const echoCentre=V(10,-5.9,-remnant.echo)
export const casKeys={
  casFlight:2828,cassiopeia:3007,casEcho:3047,casShock:3077,casEjecta:3117,
  casWeb:3162,neutronFlight:3198,neutron:3243,neutronCarbon:3282,
  neutronLens:3324,casReturn:3372,toCrab:3427
}
export const casStops=playbackStops(casKeys)
// At the end of the turn, range has closed by 0.05 ly. Most of the
// outgoing velocity at that instant is still transverse to this route.
export const casDeparture={advance:.05,rate:.236}
export const casArrival=.177,neutronArrival=.139,webRange=.82
export const remnantEntry=remnant.shell*Math.hypot(1,1/(halfH*casArrival))
export const ccoEntry=cco.impact*Math.hypot(1,1/(halfH*neutronArrival))
export const casPace={cassiopeia:{enter:.012,leave:0},neutron:{enter:.018,leave:0}}
export const webKm=webRange*lightYear
