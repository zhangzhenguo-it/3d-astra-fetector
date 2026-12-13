// Edit and spatialise the archival speech once. The browser then has one
// clock for the music, voices and picture, including after a seek or mute.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {openSync,closeSync,readFileSync,readSync,writeSync} from 'node:fs'
import assert from 'node:assert/strict'
import {greetings,greetingEnd} from '../../src/greetings.ts'
import {voyagerStart} from '../../src/voyage.ts'
import {cameraPose} from '../../src/encounter.ts'
import {smooth,clamp,pulse} from '../../src/math.ts'

const rate=44100,frame=t=>Math.round(rate*t)
const dry='scripts/assets/greetings.flac'
const pcm=['-f','f32le','-ac','1','-ar',String(rate)]
function decode(file,filter='anull'){
  const bytes=execFileSync('ffmpeg',['-v','error','-i',file,'-af',filter,...pcm,'-'],{maxBuffer:64<<20})
  return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4)
}

// Optional: rebuild the compact, unprocessed mono takes from the original.
// The archive and all in/out points are documented in docs/assets.md.
if(process.argv.includes('--extract')){
  const original='.work/raw/greetings.mp3'
  const hash=createHash('sha256').update(readFileSync(original)).digest('hex')
  assert.equal(hash,'72e19421515a4ee1debbd5595c90140a739e300805443303d1b485be73cd3630','Wrong source recording')
  const audio=decode(original)
  const takes=greetings.map(([,,lo,hi])=>Buffer.from(audio.buffer,audio.byteOffset+frame(lo)*4,(frame(hi)-frame(lo))*4))
  execFileSync('ffmpeg',['-v','error',...pcm,'-i','-','-c:a','flac','-sample_fmt','s32','-compression_level','8',
    '-metadata','artist=NASA / JPL','-metadata','title=Voyager Golden Record • Greetings (10 excerpts)','-y',dry],
    {input:Buffer.concat(takes)})
  process.exit(0)
}

const first=12,last=41
const voice=new Float32Array(frame(last-first))
// Gentle rumble cut and presence lift for the 1977 microphones. Match
// each speaker separately, leaving breaths, pacing and pitch intact.
const takes=decode(dry,'highpass=f=86,equalizer=f=2450:t=o:w=2:g=2.7')
let cursor=0
for(const [i,[at,language,lo,hi]] of greetings.entries()){
  const start=frame(at-first),len=frame(hi)-frame(lo)
  assert.ok(start>=0&&start+len<=frame((greetings[i+1]?.[0]??last)-first),'Overlapping voices')
  const clip=takes.subarray(cursor,cursor+len)
  cursor+=len
  const rms=Math.sqrt(clip.reduce((sum,x)=>sum+x*x,0)/len)
  assert.ok(rms>.01&&rms<.15,language+' outside the expected level')
  // Ride very loud opening syllables gently, especially the child's
  // "Hello". A centred window avoids a fast gain change on consonants.
  const radius=frame(.094)
  let power=0,trim=1,total=0
  for(let j=-radius;j<len;j++){
    if(j+radius<len)power+=clip[j+radius]**2
    if(j<0)continue
    if(j>radius)power-=clip[j-radius-1]**2
    const relative=power/((radius*2+1)*rms*rms)
    trim+=.001*(clamp(relative,.28,12)**(-.175)-trim)
    const x=clip[j]*trim
    voice[start+j]=x
    total+=x*x
  }
  const gain=.091/Math.sqrt(total/len)
  for(let j=0;j<len;j++){
    const fade=smooth(0,.025*rate,j)*smooth(0,.045*rate,len-1-j)
    voice[start+j]=.68*Math.tanh(voice[start+j]*gain/.68)*fade
  }
}
assert.equal(cursor,takes.length,'Re-extract the takes after changing source cuts')

// Read just the passage around the close-up in the freshly rendered score.
const fd=openSync('.work/score.f32','r+')
const offset=frame(voyagerStart+first)*8
const stereo=new Float32Array(voice.length*2)
assert.equal(readSync(fd,stereo,0,stereo.byteLength,offset),stereo.byteLength)

// A separate, shorter diffuse field for speech. The delay lines exchange
// energy through an orthogonal reflection. High frequencies decay first.
const paths=[1451,1693,1907,2221,2467,2791,3163,3469].map(n=>({
  buf:new Float32Array(n),p:0,low:0,feedback:10**(-3*n/(rate*2.25))
}))
let pole1=0,pole2=0,pan=0,closeness=0
for(let i=0;i<voice.length;i++){
  const age=first+i/rate
  if(i%147===0){
    const lens=cameraPose(age,16/9)
    const focus=clamp(Math.log(3.7/lens.z)/Math.log(3.7/.54),0,1)
    closeness=.64*pulse(13,23.35,31.35,39.1,age)+.36*focus
    pan=lens.x*1.65
  }
  const edge=pulse(greetings[0][0]-.04,greetings[0][0]+.54,greetingEnd-.68,greetingEnd+.12,age)
  const gain=10**((-9.4*(1-closeness))/20)
  const cutoff=1750*7**closeness
  const k=1-Math.exp(-2*Math.PI*cutoff/rate)
  pole1+=k*(voice[i]-pole1)
  pole2+=k*(pole1-pole2)
  const x=pole2*gain*edge
  let sum=0
  for(const d of paths){
    d.low+=.52*(d.buf[d.p]-d.low)
    sum+=d.low
  }
  let left=0,right=0
  const send=x*(.21-.186*closeness)
  for(let j=0;j<paths.length;j++){
    const d=paths[j]
    d.buf[d.p]=(j&1?send:-send)+d.feedback*(d.low-.25*sum)
    if(++d.p===d.buf.length)d.p=0
    left+=(j&2?1:-1)*d.low
    right+=(j&4?1:-1)*d.low
  }
  // Clear a little space before the first voice. Restore the score under
  // the trailing reflections, before Astra comes back into the foreground.
  // The solo brass overlaps both distant voices. Pull that phrase further
  // down than the quiet strings under the clear central greetings.
  const duck=.46+.26*smooth(17.75,14.65,age)+.16*smooth(36.15,37.9,age)
  const music=1-duck*pulse(first,13.72,38.2,40.65,age)
  const tail=smooth(last,39.5,age)*.62
  stereo[i*2]=stereo[i*2]*music+x*Math.sqrt(1-pan)+left*tail
  stereo[i*2+1]=stereo[i*2+1]*music+x*Math.sqrt(1+pan)+right*tail
}
const peak=stereo.reduce((peak,x)=>Math.max(peak,Math.abs(x)),0)
assert.ok(peak<.89,'Clipping risk in the encounter mix')
assert.equal(writeSync(fd,stereo,0,stereo.byteLength,offset),stereo.byteLength)
closeSync(fd)
console.log(greetings.length+' greetings mixed at '+(voyagerStart+greetings[0][0])+' s, peak '+(20*Math.log10(peak)).toFixed(1)+' dBFS')
