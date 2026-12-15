// Recover a folded pulse from the actual stereo mix. All three passages use
// the measured radio profile at the same reference spin frequency.
import assert from 'node:assert/strict'
import {scoreFile} from './assets/earthlight.mjs'
import {execFileSync} from 'node:child_process'
import {crabStops,pulsar,radioWindows,spinAt} from '../src/crab.ts'
import {radio,radioPeak} from '../src/crabData.ts'
import {duration} from '../src/mission.ts'

const track=scoreFile(),rate=44100,bins=radio.length
const seconds=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration',
  '-of','default=noprint_wrappers=1:nokey=1',track],{encoding:'utf8'}))
assert.ok(Math.abs(seconds-duration)<.1,'Music and journey end at different times')
function center(a){
  const mean=a.reduce((x,y)=>x+y,0)/a.length
  return a.map(x=>x-mean)
}
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
const secondary=a=>a.indexOf(Math.max(...a.slice(Math.floor(.35*bins),Math.ceil(.58*bins))))
const template=center(radio)
for(const [from,to] of radioWindows){
  // Fold the middle five seconds, away from the musical fades.
  const offset=(from+to-5)/2
  const start=crabStops.crab+offset
  assert.equal(spinAt(offset).rate,1)
  assert.equal(spinAt(offset+5).rate,1)
  const bytes=execFileSync('ffmpeg',['-v','error','-ss',String(start),'-i',track,'-t','5',
    '-ac','1','-ar',String(rate),'-f','f32le','-'])
  const samples=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
  assert.equal(samples.length,5*rate)
  const sums=Array(bins).fill(0),counts=sums.slice()
  const phase=spinAt(offset).phase+radioPeak/bins
  for(let i=0;i<samples.length;i++){
    const k=Math.floor(((phase+i/rate/pulsar.period)%1)*bins)
    sums[k]+=samples[i]
    counts[k]++
  }
  const mix=center(sums.map((x,i)=>x/counts[i]))
  const correlation=dot(template,mix)/Math.sqrt(dot(template,template)*dot(mix,mix))
  const peak=mix.indexOf(Math.max(...mix)),interpulse=secondary(mix)
  assert.ok(correlation>.8,'Radio signal missing or out of phase at '+start)
  assert.ok(Math.abs(peak-radioPeak)<=1&&Math.abs(interpulse-secondary(radio))<=2)
  assert.ok(mix[peak]>.15&&mix[interpulse]>.08*mix[peak]&&mix[interpulse]<.55*mix[peak])
  console.log('Radio at '+start+' s. Peak bins '+peak+' and '+interpulse+', correlation '+correlation.toFixed(3))
}
