import {openSync,readSync,writeSync,closeSync,fstatSync} from 'node:fs'

// FFmpeg creates a separate QuickTime chapter track after stream metadata is
// assigned. Tag that track as Chinese, and leave the separate, searchable
// subtitle track off. The timed captions are already part of the picture.
// FFmpeg's MP4 muxer can enable the first subtitle even with -disposition 0.
// Neither of these fixed-width edits changes offsets or any media samples.
export function markChineseChapters(file,expectSubtitles=true){
  const fd=openSync(file,'r+')
  try{
    const read=(pos,len)=>{
      const data=Buffer.alloc(len)
      if(readSync(fd,data,0,len,pos)!==len)throw Error('Truncated MP4 box')
      return data
    }
    function* boxes({start,end}){
      while(start+8<=end){
        const header=read(start,8)
        const size=header.readUInt32BE(0)
        const type=header.toString('ascii',4,8)
        const length=size===1?Number(read(start+8,8).readBigUInt64BE(0)):size||end-start
        const prefix=size===1?16:8
        if(length<prefix||start+length>end)throw Error('Invalid MP4 box '+type)
        yield {type,start:start+prefix,end:start+length}
        start+=length
      }
    }
    const child=(parent,type)=>{
      for(const box of boxes(parent))if(box.type===type)return box
      throw Error('Missing MP4 box '+type)
    }
    const movie=child({start:0,end:fstatSync(fd).size},'moov')
    let chapters=false,subtitles=false
    for(const track of boxes(movie)){
      if(track.type!=='trak')continue
      const media=child(track,'mdia')
      const handler=child(media,'hdlr')
      const type=read(handler.start+8,4).toString('ascii')
      if(type==='sbtl'||type==='subt'){
        const header=child(track,'tkhd')
        if(header.start+4>header.end)throw Error('Invalid subtitle track header')
        const flag=read(header.start+3,1)
        flag[0]&=0xfe // clear track_enabled, retain track_in_movie
        if(writeSync(fd,flag,0,1,header.start+3)!==1)throw Error('Subtitle flag write failed')
        subtitles=true
      }
      if(type!=='text')continue
      const header=child(media,'mdhd')
      const version=read(header.start,1)[0]
      const offset=header.start+(version===1?32:20)
      if(version>1||offset+2>header.end)throw Error('Invalid media header')
      // ISO 639-2/T "zho" encoded as three five-bit letters.
      const code=Buffer.alloc(2)
      code.writeUInt16BE((26<<10)|(8<<5)|15)
      if(writeSync(fd,code,0,2,offset)!==2)throw Error('Chapter language write failed')
      chapters=true
    }
    if(!chapters)throw Error('QuickTime chapter track missing')
    if(expectSubtitles&&!subtitles)throw Error('Chinese subtitle track missing')
  }finally{
    closeSync(fd)
  }
}
