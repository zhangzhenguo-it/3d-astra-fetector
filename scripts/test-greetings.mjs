// Compare the decoded master with each unprocessed take. This catches an
// old music-only master, a swapped language, a shifted voice or a lost fade.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {scoreFile} from './assets/earthlight.mjs'
import {greetings} from '../src/greetings.ts'
import {voyagerStart,lookbackStart} from '../src/voyage.ts'

const samples=t=>Math.round(t*44100)
function decode(args,channels){
  const bytes=execFileSync('ffmpeg',['-v','error',...args,'-ar','44100','-ac',String(channels),'-f','f32le','-'],{maxBuffer:24<<20})
  return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
}
const source=decode(['-i','scripts/assets/greetings.flac'],1)
const file=process.argv.includes('--video')?(process.env.ASTRA_VIDEO||'Astra-4K.mp4'):scoreFile()
const master=decode(['-ss',String(voyagerStart),'-i',file,'-map','0:a:0','-t',String(lookbackStart-voyagerStart)],2)
assert.equal(master.length,2*samples(lookbackStart-voyagerStart))
assert.ok(master.every(x=>Math.abs(x)<.92))
let cursor=0
const levels=greetings.map(([time,language,lo,hi])=>{
  const n=samples(hi)-samples(lo),start=samples(time)
  let cross=0,dry=0,mix=0
  for(let j=0;j<n;j++){
    const a=source[cursor++],k=(start+j)*2,b=(master[k]+master[k+1])*.5
    dry+=a*a
    mix+=b*b
    cross+=a*b
  }
  const match=cross/Math.sqrt(dry*mix)
  assert.ok(match>.55,language+' missing or out of sync: '+match)
  return 20*Math.log10(cross/Math.sqrt(dry*n))
})
assert.equal(cursor,source.length)
const [mandarin,english]=levels.slice(5,7)
assert.ok(Math.abs(mandarin-english)<2)
assert.ok(Math.min(mandarin,english)>Math.max(levels[0],levels.at(-1))+7)
console.log('All '+levels.length+' original voices aligned. Correlated levels in dBFS:',levels.map(v=>v.toFixed(1)).join(' '))
