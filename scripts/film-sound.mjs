// Mix each observation once on the full 44.1 kHz clock, independent of slices.
import {closeSync,copyFileSync,openSync,readSync,statSync,writeSync} from 'node:fs'
import {observationWindows,encounterWindows} from '../src/observations.ts'
import {stellarWindows} from '../src/centauri.ts'
import {duration} from '../src/mission.ts'
import {fillObservationTone} from '../src/observationTone.ts'

const rate=44100
export const scoreBytes=rate*8*duration
export const announcements=[...observationWindows,encounterWindows[0],...stellarWindows]
export function addCues(path,source='.work/score.f32'){
  if(statSync(source).size!==scoreBytes)throw Error('Incorrect stereo sample count')
  // A two-hour float master exceeds Node's 2 GiB readFile limit. Copy it
  // without a JS buffer and touch only 300 ms around each return.
  copyFileSync(source,path)
  const fd=openSync(path,'r+')
  try{
    const n=Math.round(rate*.3),ping=[new Float32Array(n),new Float32Array(n)]
    fillObservationTone(rate,ping)
    const pcm=new Float32Array(n*2)
    for(const {start,id} of announcements){
      const offset=Math.round((start+.25)*rate)*8
      if(readSync(fd,pcm,0,pcm.byteLength,offset)!==pcm.byteLength)throw Error('Short score at '+id)
      for(let i=0;i<n;i++)for(let ch=0;ch<2;ch++){
        const value=pcm[2*i+ch]+=ping[ch][i]
        if(!Number.isFinite(value)||Math.abs(value)>=1)throw Error('Audio peak at '+id)
      }
      if(writeSync(fd,pcm,0,pcm.byteLength,offset)!==pcm.byteLength)throw Error('Short write at '+id)
    }
  }finally{closeSync(fd)}
}
