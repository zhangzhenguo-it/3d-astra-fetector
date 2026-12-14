import {AU,lightYear,stellarLegs,stellarTimeAtRange,type StellarTarget} from './centauri.ts'
import {chapterAt,chapters} from './mission.ts'

// Enter far enough out to see each remnant in full before going inside.
const entryRanges:Partial<Record<StellarTarget,number>>={
  cassiopeia:120*lightYear,
  crab:100*lightYear
}
// Include the departure and turn before the chart opens.
export const longApproaches=stellarLegs.filter(l=>l.length>lightYear).map(({start,to})=>({
  to,start:chapters[chapterAt(start)].start,chartStart:start,
  landing:stellarTimeAtRange(to,entryRanges[to]??50*AU)
}))
export const centauriDeparture=longApproaches.find(a=>a.to==='proxima')!
export const casClassicStart=longApproaches.find(a=>a.to==='cassiopeia')!.landing
export const crabClassicStart=longApproaches.find(a=>a.to==='crab')!.landing
export const eagleClassicStart=longApproaches.find(a=>a.to==='eagle')!.landing
export const cygnusClassicStart=longApproaches.find(a=>a.to==='cygnus')!.landing

export function skipCrossing(t:number){
  return longApproaches.find(a=>t>=a.start&&t<a.landing)?.landing??t
}

const key='astra.skipLightYears'
export function initialSkipping(){
  // A saved opt-out survives refreshes, including choices from earlier editions.
  try{return localStorage.getItem(key)!=='false'}catch{return true}
}
export function rememberSkipping(enabled:boolean){
  // Some private windows and file URLs only allow an in-memory choice.
  try{localStorage.setItem(key,String(enabled))}catch{}
}
