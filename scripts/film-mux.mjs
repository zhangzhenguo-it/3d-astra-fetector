import {spawnSync} from 'node:child_process'
import {writeFileSync,unlinkSync} from 'node:fs'
import {chapters,chapterLabel,shotHeading,endOf,titleTracks} from '../src/mission.ts'
import {markChineseChapters} from './chapter-language.mjs'

const clock=seconds=>new Date(Math.round(seconds*1000)).toISOString().slice(11,23).replace('.',',')
export function outputMetadata(base,start,length){
  const credits=[
    '原创配乐《Earthlight》',
    '天体纹理经重采样、调色和三维渲染。Solar System Scope https://www.solarsystemscope.com/textures/',
    '木星大红斑影像经校正、融合和动画处理。NASA/JPL-Caltech/SwRI/MSSS，原图处理 © Kevin M. Gill https://science.nasa.gov/photojournal/the-great-red-spot/',
    '上述两项素材采用 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',
    '其他观测、星历、模型及声音资料来自 NASA、Goddard SVS / Ernie Wright、JPL-Caltech、USGS、Space Science Institute 和 NASA / JPL 金色唱片问候录音。'
  ]
  const metadata=[';FFMETADATA1','title=Astra 号 · 星际远航',
    'description=Astra 号从地球出发，穿越太阳系，经南门二飞往参宿四和天鹅座 X-1，随后穿过拱门星团和中央分子区飞向银河系中心，借引力弹弓飞出银盘，回望银河系后启程飞向仙女星系。本片为三维模拟，飞行时间和空间尺度经过艺术处理。',
    'comment='+credits.join('  ·  ')]
  const subtitles=[]
  let count=0
  for(let i=0;i<chapters.length;i++){
    const ch=chapters[i],a=ch.start,b=endOf(i)
    // A player's chapter menu may be opened before the encounter.
    if(b>start&&a<start+length)metadata.push('[CHAPTER]','TIMEBASE=1/1000','START='+Math.max(0,Math.round(1000*(a-start))),'END='+Math.min(1000*length,Math.round(1000*(b-start))),'title='+chapterLabel(ch,start).title)
    for(const [lo,hi,text] of titleTracks[i].cues){
      const first=Math.max(0,lo-start),last=Math.min(length,hi-start)
      if(last-first<.05)continue
      subtitles.push(String(++count),clock(first)+' --> '+clock(last),shotHeading(ch,lo).title+'  ·  '+text,'')
    }
  }
  writeFileSync(base+'.meta',metadata.join('\n')+'\n')
  writeFileSync(base+'.srt',subtitles.join('\n')+'\n')
  return count
}

export function muxFilm({base,start,length,fps,raw,sound,hevc}){
  const text=outputMetadata(base,start,length)>0
  const subtitleFlags=text?['-disposition:s:0','0']:[]
  const temp=base+'.tmp.mp4'
  const ffmpeg=spawnSync('ffmpeg',['-hide_banner','-loglevel','warning','-y','-fflags','+genpts','-r',String(fps),'-i',raw,
    '-f','f32le','-ar','44100','-ac','2','-ss',String(start),'-t',String(length),'-i',sound,
    '-f','ffmetadata','-i',base+'.meta',...(text?['-i',base+'.srt']:[]),'-map','0:v:0','-map','1:a:0',...(text?['-map','3:s:0']:[]),'-map_metadata','2','-map_chapters','-1',
    // The encoder yields an ordered elementary stream with no container clocks.
    '-c:v','copy','-bsf:v','setts=ts=N:duration=1:time_base=1/'+fps,'-tag:v',hevc?'hvc1':'avc1',
    '-c:a','aac','-b:a','320k',...(text?['-c:s','mov_text',...subtitleFlags,'-metadata:s:s:0','language=zho','-metadata:s:s:0','title=简体中文']:[]),
    '-movflags','+faststart',temp],{stdio:'inherit'})
  if(ffmpeg.status!==0)throw Error('MP4 mux failed')
  // Add chapters after establishing the movie timebase. A raw HEVC stream
  // can otherwise propagate nanosecond time units into the QT chapter track.
  const finished=base+'.chaptered.mp4'
  const markerPass=spawnSync('ffmpeg',['-v','error','-y','-i',temp,'-f','ffmetadata','-i',base+'.meta',
    '-map','0:v','-map','0:a','-map','0:s?','-map_metadata','1','-map_chapters','1','-c','copy',
    ...subtitleFlags,'-movflags','+faststart',finished],{stdio:'inherit'})
  if(markerPass.status!==0)throw Error('Chapter mux failed')
  markChineseChapters(finished,text)
  unlinkSync(temp)
  return finished
}
