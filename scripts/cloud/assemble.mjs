import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createReadStream,createWriteStream,existsSync,mkdtempSync,readFileSync,renameSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {chapters,chapterLabel,endOf} from '../../src/mission.ts'
import {muxFilm} from '../film-mux.mjs'
import {scoreBytes} from '../film-sound.mjs'
import {fps,gop,height,total,width} from './plan.mjs'
import {checksum} from './parts.mjs'
import {indexGops,split} from './split.mjs'

export function checkTracks(info,item,text){
  const stream=kind=>info.streams.find(s=>s.codec_type===kind)
  const v=stream('video'),a=stream('audio')
  assert.deepEqual([v.codec_name,v.codec_tag_string,v.width,v.height,+v.nb_frames,v.avg_frame_rate],
    ['hevc','hvc1',width,height,item.frames,fps+'/1'])
  assert.deepEqual([a.codec_name,+a.sample_rate,a.channels],['aac',44100,2])
  for(const s of [v,a]){
    assert.equal(+s.start_time,0)
    assert.ok(Math.abs(+s.duration-item.frames/fps)<.0011,'Wrong track duration')
  }
  if(text){
    const sub=stream('subtitle')
    assert.deepEqual([sub.codec_name,sub.tags.language,sub.disposition.default],['mov_text','zho',0])
  }
  assert.equal(stream('data').tags.language,'zho')
  const wanted=chapters.flatMap((ch,i)=>ch.start<item.end&&endOf(i)>item.start?[{
    title:chapterLabel(ch,item.start).title,start:Math.max(0,ch.start-item.start),end:Math.min(item.end,endOf(i))-item.start
  }]:[])
  assert.equal(info.chapters.length,wanted.length)
  for(const [i,ch] of info.chapters.entries()){
    assert.equal(ch.tags.title,wanted[i].title)
    assert.ok(Math.abs(ch.start_time-wanted[i].start)<.0011&&Math.abs(ch.end_time-wanted[i].end)<.0011,'Chapter timing')
  }
}
function verify(file,item,text){
  const probe=(...args)=>execFileSync('ffprobe',['-v','error',...args,file],{encoding:'utf8',maxBuffer:64*1024*1024})
  const info=JSON.parse(probe('-show_streams','-show_chapters','-of','json'))
  checkTracks(info,item,text)
  const [num,den]=info.streams.find(s=>s.codec_type==='video').time_base.split('/').map(Number)
  const step=den/(num*fps)
  const lines=probe('-select_streams','v:0','-show_entries','packet=pts,dts,duration,flags','-of','csv=p=0').trim().split('\n')
  assert.equal(lines.length,item.frames)
  for(const [i,row] of lines.entries()){
    const [pts,dts,span,flags]=row.split(',')
    assert.ok(pts===dts&&Math.abs(pts-i*step)<1&&Math.abs(span-step)<1&&(i%gop||flags.includes('K')),
      'Invalid video packet at '+(item.first+i))
  }
}
export async function* readGroups(groups){
  for(const {file,offset,bytes} of groups){
    yield* createReadStream(file,{start:offset,end:offset+bytes-1,highWaterMark:1024*1024})
  }
}
export const destination=(dir,limit)=>join(dir,'movies-'+limit)
export async function assemble(dir,records,job,limit,sound){
  const groups=indexGops(records,total)
  if(statSync(sound).size!==scoreBytes)throw Error('Incomplete audio master')
  const output=destination(dir,limit)
  if(existsSync(output))throw Error('Output already exists: '+output)
  const stage=mkdtempSync(join(dir,'mux-')),base=join(stage,'part'),raw=base+'.hevc'
  let movie
  const files=await split(groups,limit,async({first,frames},selection)=>{
    console.log('Muxing',first/fps,'to',(first+frames)/fps,'seconds')
    await pipeline(readGroups(selection),createWriteStream(raw))
    movie=muxFilm({base,start:first/fps,length:frames/fps,fps,raw,sound,hevc:true})
    unlinkSync(raw)
    return statSync(movie).size
  },async item=>{
    verify(movie,item,readFileSync(base+'.srt','utf8').trim().length>0)
    assert.ok(item.bytes<=limit)
    item.sha256=await checksum(movie)
    renameSync(movie,join(stage,item.name))
    console.log(item.name,item.bytes,'bytes, new footage at',item.newFrom+'s')
  })
  for(const ext of ['.meta','.srt'])unlinkSync(base+ext)
  writeFileSync(join(stage,'index.json'),JSON.stringify({job,limit,fps,width,height,total,files},null,2)+'\n')
  writeFileSync(join(stage,'Astra.m3u8'),'#EXTM3U\n'+files.map(f=>
    '#EXTINF:'+(f.frames/fps)+','+f.name+'  |  '+f.start+'s - '+f.end+'s  |  新内容 / New footage +'+f.newFrom+'s\n'+f.name).join('\n')+'\n')
  renameSync(stage,output)
  console.log('Verified export:',resolve(output))
}
