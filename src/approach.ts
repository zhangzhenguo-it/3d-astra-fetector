import {AU,lightYear,stellarLegs,stellarTimeAtRange} from './centauri.ts'
import {chapterAt,chapters} from './mission.ts'

// Include the departure and turn before the chart opens. Cas A is
// light-years wide, so enter far enough out to see the entire remnant.
export const longApproaches=stellarLegs.filter(l=>l.length>lightYear).map(({start,to})=>({
  to,start:chapters[chapterAt(start)].start,chartStart:start,
  landing:stellarTimeAtRange(to,to==='cassiopeia'?120*lightYear:50*AU)
}))
export const centauriDeparture=longApproaches.find(a=>a.to==='proxima')!
export const casClassicStart=longApproaches.find(a=>a.to==='cassiopeia')!.landing
export const cygnusClassicStart=longApproaches.find(a=>a.to==='cygnus')!.landing

export function skipCrossing(t:number){
  return longApproaches.find(a=>t>=a.start&&t<a.landing)?.landing??t
}

const key='astra.skipLightYears'
export function initialSkipping(){
  try{return localStorage.getItem(key)==='true'}catch{return false}
}
export function rememberSkipping(enabled:boolean){
  // Some private windows and file URLs only allow an in-memory choice.
  try{localStorage.setItem(key,String(enabled))}catch{}
}
