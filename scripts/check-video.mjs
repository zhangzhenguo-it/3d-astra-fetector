// Check the two earlier Solar System editions and the current 4K60 export.
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import * as web from '../src/mission.ts'

const file=(process.env.ASTRA_VIDEO||'Astra-4K.mp4')
const probe=(...args)=>execFileSync('ffprobe',['-v','error',...args,file],{encoding:'utf8',maxBuffer:64*1024*1024})
const meta=JSON.parse(probe('-of','json','-show_streams','-show_chapters'))
const stream=kind=>meta.streams.find(s=>s.codec_type===kind)
const video=stream('video'),audio=stream('audio'),text=stream('subtitle')
const allowArchive=!process.argv.includes('--current')
const original=allowArchive&&+video.duration===524
const solar=allowArchive&&+video.duration===810
const originalTimes=[0,18,36,49,76,96,121,140,158,178,194,210,226,252,268,288,318,335,354,374,390,410,432,453,477,499]
const duration=original?524:solar?810:web.duration
const archivedEnd={id:'interstellar',start:785,title:'星际空间',
  brief:'航向重新对准银河。',observation:'地球已经看不见了，Astra 号还在飞行。'}
const archived=[...web.chapters.filter(ch=>ch.start<archivedEnd.start),archivedEnd]
const chapters=original?archived.filter(ch=>ch.id!=='voyager').map((ch,i)=>({...ch,start:originalTimes[i]})):
  solar?archived:web.chapters
const endOf=i=>chapters[i+1]?.start??duration
const chapterAt=t=>chapters.findLastIndex(ch=>t>=ch.start)
function caption(t){
  if(solar&&t>=archivedEnd.start)return t<797.25?archivedEnd.brief:archivedEnd.observation
  if(!original)return web.caption(t)
  // The archived film retains its independent 49-second launch.
  if(t<12)return t<4.3?'地球 · 海滨发射场':t<5.9?'主发动机点火':'固定臂释放，火箭升空。'
  if(t>22.5&&t<26.3)return '芯一级关机，与上面级分离。'
  if(t>=26.3&&t<30.1)return '上面级点火，继续加速。'
  if(t>=30.1&&t<36)return '整流罩分离，探测器露出。'
  if(t>=40.4&&t<46.6)return '太阳翼展开，伸出磁强计探杆。'
  const i=chapterAt(t),ch=chapters[i]
  return (t-ch.start)/(endOf(i)-ch.start)<.49?ch.brief:ch.observation
}
console.log(original||solar?'Checking archived '+duration+' s edition.':'Checking current WebGL timeline.')
assert.deepEqual([video.width,video.height],[3840,2160])
assert.ok(['hvc1','avc1'].includes(video.codec_tag_string))
assert.equal(audio.channels,2)
assert.equal(text.tags.language,'zho')
assert.equal(+video.duration,duration)
assert.equal(+audio.duration,duration)
const ratio=s=>{const [n,d]=s.split('/').map(Number);return n/d}
const fps=ratio(video.avg_frame_rate)
const expectedCues=solar?[...web.titleTracks.filter(t=>t.start<archivedEnd.start).flatMap(t=>t.cues),
  [785,790.3],[797.25,802.65]]:web.titleTracks.flatMap(t=>t.cues)
if(!original){
  assert.equal(fps,60)
  assert.equal(ratio(video.r_frame_rate),60)
  assert.equal(+video.start_time,0)
  assert.equal(+audio.start_time,0)
  assert.equal(audio.codec_name,'aac')
  assert.equal(+audio.sample_rate,44100)
  assert.equal(text.codec_name,'mov_text')
  assert.equal(text.disposition.default,0,'Avoid duplicating the in-picture captions')
  assert.equal(text.disposition.forced,0)
  const packets=probe('-select_streams','a:0','-show_packets','-show_entries','packet=pts,dts,duration',
    '-of','csv=p=0').trim().split('\n').filter(Boolean)
  let expected
  for(const [i,line] of packets.entries()){
    const [pts,dts,span]=line.split(',').map(Number)
    assert.ok(pts===dts&&span>0&&(i===0?pts<=0:pts===expected),'Audio discontinuity at packet '+i)
    expected=pts+span
  }
  const padding=expected-duration/ratio(audio.time_base)
  assert.ok(padding>=0&&padding<1024,'Incorrect AAC sample count')
  console.log(packets.length,'continuous AAC packets.')
}
const ptsStep=1/(fps*ratio(video.time_base))
const rows=probe('-select_streams','v:0','-show_packets','-show_entries','packet=pts,dts,duration,flags',
  '-of','csv=p=0').trim().split('\n').filter(Boolean)
assert.equal(rows.length,Math.round(duration*fps))
assert.equal(rows.length,+video.nb_frames)
for(const [i,row] of rows.entries()){
  const fields=row.split(',')
  const [pts,dts,delta]=fields.slice(0,3).map(Number)
  if(!original&&i%(fps*2)===0)assert.ok(fields[3].includes('K'),'Missing seek point at '+i/fps+' s')
  assert.ok(Math.abs(pts-i*ptsStep)<1&&Math.abs(dts-pts)<1&&Math.abs(delta-ptsStep)<1,
    'Invalid timecode in frame '+i)
}
assert.equal(meta.chapters.length,chapters.length)
assert.equal(+stream('data').nb_frames,chapters.length)
assert.equal(stream('data').tags.language,'zho')
for(const [i,ch] of meta.chapters.entries()){
  const label=original?chapters[i]:web.chapterLabel(chapters[i],0)
  assert.equal(ch.tags.title,label.title)
  assert.equal(+ch.start_time,chapters[i].start)
  assert.equal(+ch.end_time,endOf(i))
}
const subtitles=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:s:0','-f','srt','-'],{encoding:'utf8'})
const cues=subtitles.replaceAll('\r','').trim().split(/\n\n+/)
const seconds=value=>{
  const [h,m,s,ms]=value.split(/[:,]/).map(Number)
  return 3600*h+60*m+s+.001*ms
}
assert.equal(cues.length,original?57:expectedCues.length)
let last=0
const named=new Set()
for(const [index,cue] of cues.entries()){
  const [number,range,title]=cue.split('\n')
  const [start,end]=range.split(' --> ').map(seconds)
  const i=chapterAt(start)
  assert.equal(+number,index+1)
  assert.ok(start>=last&&end>start&&end<=endOf(i))
  assert.equal(title,web.shotHeading(chapters[i],start).title+'  ·  '+caption(start+.03))
  if(!original){
    const [lo,hi]=expectedCues[index]
    assert.ok(Math.abs(lo-start)<.0011&&Math.abs(hi-end)<.0011,'Incorrect caption timing at '+title)
  }
  named.add(i)
  last=end
}
assert.equal(named.size,chapters.length)
console.log(video.codec_tag_string,fps+' fps,',rows.length,'consecutive frames,',audio.duration+'s stereo,',
  named.size,'chapters and',cues.length,'Chinese cues verified.')
if(!original)execFileSync(process.execPath,['scripts/test-greetings.mjs','--video'],{stdio:'inherit'})
if(!original&&process.argv.includes('--layers')){
  assert.ok(!solar,'Layer comparison requires an export of the current timeline')
  const {checkFilmLayers}=await import('./check-film-layers.mjs')
  await checkFilmLayers(file)
}
if(process.argv.includes('--decode')){
  // Decode the audio and every video frame. Retain only two luma thumbnails
  // at a time to catch black frames, freezes and discontinuous particle motion.
  const w=192,h=108,bytes=w*h
  const accel=process.platform==='darwin'?['-hwaccel','videotoolbox']:[]
  const decoder=spawn('ffmpeg',['-v','error','-xerror',...accel,'-i',file,
    '-map','0:v:0','-vf','scale='+w+':'+h+':flags=area,format=gray','-fps_mode','passthrough',
    '-pix_fmt','gray','-f','rawvideo','pipe:1','-map','0:a:0','-f','null','-'],{stdio:['ignore','pipe','inherit']})
  const closed=once(decoder,'close')
  let tail=Buffer.alloc(0),previous,count=0,black=0,repeats=0,peak=0,peakTime=0
  for await(const chunk of decoder.stdout){
    const data=Buffer.concat([tail,chunk])
    let offset=0
    for(;offset+bytes<=data.length;offset+=bytes){
      const frame=data.subarray(offset,offset+bytes)
      let delta=0,maximum=0
      for(let i=0;i<bytes;i++){
        maximum=Math.max(maximum,frame[i])
        if(previous)delta+=Math.abs(frame[i]-previous[i])
      }
      if(maximum<12)black++
      if(previous&&delta===0)repeats++
      if(delta/bytes>peak){peak=delta/bytes;peakTime=count/fps}
      previous=frame
      count++
      if(count%(fps*120)===0)console.log('Decoded',count,'of',rows.length,'frames.')
    }
    tail=data.subarray(offset)
  }
  assert.equal((await closed)[0],0,'FFmpeg decode failed')
  assert.equal(tail.length,0)
  assert.equal(count,rows.length)
  assert.equal(black,0,'Black frames')
  assert.equal(repeats,0,'Repeated frames')
  console.log('Full decode passed. No black or repeated frames. Largest mean luma change',
    peak.toFixed(2)+'/255 at',peakTime.toFixed(3)+'s.')
}
