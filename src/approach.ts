import {AU,lightYear,stellarTimeAtRange,stellarTransit} from './centauri.ts'
import {timeAtRange} from './math.ts'
import {chapterAt,chapters} from './mission.ts'
import {flightPlan,transitAt} from './voyage.ts'

// Enter far enough out to see extended targets before going inside.
const entryRanges:Partial<Record<typeof flightPlan[number]['to'],number>>={
  cassiopeia:120*lightYear,
  crab:100*lightYear,
  wr104:2*lightYear,
  galactic:30*lightYear // Range to the first cloud gap on the Arches leg.
}
// Choose a reachable marker, leaving at least a quarter of the distance
// to skip. A moon or close-in planet may be less than 1 AU away even at
// departure. Keep the last tenth of the range down to the flyby altitude.
function localRange(fromKm:number,toKm:number){
  for(const au of [50,3,1]){
    if(au*AU<=fromKm*.75&&au*AU>toKm)return au*AU
  }
  return toKm+(fromKm-toKm)*.1
}

// Only a change of target belongs here. A camera move through a nebula
// can span light-years without adding any leg to the flight plan.
const approaches=flightPlan.map(leg=>{
  const {to,start:chartStart,end}=leg
  const long=leg.length>lightYear
  // Include departure and turn before the interstellar chart opens.
  const start=long?chapters[chapterAt(chartStart)].start:chartStart
  const transit='stellar' in leg?stellarTransit:transitAt
  const km=long?(entryRanges[to]??50*AU):
    localRange(transit(chartStart)!.toKm,transit(end)!.toKm)
  const landing='stellar' in leg?stellarTimeAtRange(leg.to,km):
    timeAtRange(chartStart,end,km,t=>transitAt(t)!.toKm)
  return {leg,to,start,chartStart,end,landing,long}
})
export const longApproaches=approaches.filter(a=>a.long)
export const centauriDeparture=longApproaches.find(a=>a.to==='proxima')!
export const casClassicStart=longApproaches.find(a=>a.to==='cassiopeia')!.landing
export const crabClassicStart=longApproaches.find(a=>a.to==='crab')!.landing
export const galacticClassicStart=longApproaches.find(a=>a.to==='galactic')!.landing
export const archesClassicStart=longApproaches.find(a=>a.to==='arches')!.landing
export const wrClassicStart=longApproaches.find(a=>a.to==='wr104')!.landing
export const eagleClassicStart=longApproaches.find(a=>a.to==='eagle')!.landing
export const redClassicStart=longApproaches.find(a=>a.to==='betelgeuse')!.landing
export const cygnusClassicStart=longApproaches.find(a=>a.to==='cygnus')!.landing

export function skipCrossing(t:number){
  return longApproaches.find(a=>t>=a.start&&t<a.landing)?.landing??t
}

// Background callbacks can be minutes apart. Apply every crossed departure
// to the elapsed playback time, even when the next sample is past its landing.
export function advanceWithSkips(from:number,to:number){
  for(const {start,landing} of longApproaches){
    if(start>to)break
    if(from<landing)to+=landing-Math.max(start,from)
  }
  return to
}

// Eligibility is based on the whole leg, never playbackRate or the time
// left until the jump. The launch is a separate, fixed invitation.
export const offersSkip=({start,end}:{start:number,end:number})=>end>start+10
const deployment=chapters.find(c=>c.id==='deployment')!.start
const invitations=[
  {leg:null,to:'deployment' as const,start:15,end:deployment,landing:deployment,long:false},
  ...approaches.filter(offersSkip)
]
export function skipInvitation(t:number,skipLong:boolean){
  return invitations.find(a=>t>=a.start&&t<a.landing&&!(skipLong&&a.long))
}

const key='astra.skipLightYears'
export function initialSkipping(){
  // Only an explicit saved choice enables automatic skips.
  try{return localStorage.getItem(key)==='true'}catch{return false}
}
export function rememberSkipping(enabled:boolean){
  // Some private windows and file URLs only allow an in-memory choice.
  try{localStorage.setItem(key,String(enabled))}catch{}
}
