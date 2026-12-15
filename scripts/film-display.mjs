// This is bundled only for the offline movie export. Run the same data
// components as the player and composite them after the camera exposure.
import {chapters,chapterAt,shotHeading,titleAt,titleTracks,two} from '../src/mission.ts'
import {orbitStart,voyagerStart} from '../src/voyage.ts'
import {observationDisplay,observationAt} from '../src/observations.ts'
import {altitudeKm,liftoff} from '../src/ascent.ts'
import {smooth} from '../src/math.ts'
import {greetingAt} from '../src/greetings.ts'
import {observationTone} from '../src/sound.ts'

const readout=document.getElementById('observation')
const show=observationDisplay(readout,()=>{})
const tiles=new Map()
const key=(target,t)=>target.id+'-'+(target.focus||'')+'-'+(target.focus==='record'?greetingAt(t-voyagerStart):'')

export async function layout(t){
  const target=observationAt(t)
  if(!target)throw Error('Missing card at '+t)
  show(t,true,false)
  await document.fonts.ready
  const box=readout.getBoundingClientRect(),pad=16
  const x=Math.floor(box.x)-pad,y=Math.floor(box.y)-pad
  const clip={x,y,width:Math.ceil(box.right)-x+pad,height:Math.ceil(box.bottom)-y+pad}
  const signal=readout.querySelector('.signal-line').getBoundingClientRect()
  const rows=[...readout.querySelectorAll('.reading-numbers,.reading-line')]
  const cuts=rows.map(el=>Math.round((el.getBoundingClientRect().y-y)*2))
  cuts.push(clip.height*2)
  if(x<0||y<0||x+clip.width>innerWidth||y+clip.height>innerHeight||readout.scrollWidth>readout.clientWidth+1)
    throw Error('Card overflow '+target.id)
  return {clip,key:key(target,t),line:Math.round(2*(signal.y-y)),cuts}
}
export async function storeTile({tile,png}){
  const blob=await (await fetch('data:image/png;base64,'+png)).blob()
  const image=await createImageBitmap(blob)
  if(image.width!==tile.clip.width*2||image.height!==tile.clip.height*2)throw Error('Incorrect overlay scale')
  const context=new OffscreenCanvas(image.width,image.height).getContext('2d')
  context.drawImage(image,0,0)
  const rgba=context.getImageData(0,0,image.width,image.height).data
  let clear=0,opaque=0
  for(let k=3;k<rgba.length;k+=4){
    if(rgba[k]===0)clear++
    if(rgba[k]>220)opaque++
  }
  if(clear<rgba.length*.1||opaque<800)throw Error('Empty or opaque card '+tile.key)
  tiles.set(tile.key,{...tile,image})
}
function paintCard(ctx,t){
  const target=observationAt(t)
  if(!target)return
  const tile=tiles.get(key(target,t))
  if(!tile)throw Error('Unprepared card '+key(target,t))
  const {clip,image,cuts,line}=tile
  const age=t-target.start,fade=smooth(0,.58,age)*smooth(target.end,target.end-.64,t)
  if(fade<=0)return
  ctx.save()
  ctx.translate(clip.x*2,clip.y*2)
  ctx.globalAlpha=fade
  ctx.drawImage(image,0,0,image.width,line,0,0,image.width,line)
  const length=Math.floor(image.width*smooth(.21,1.92,age))
  if(length>0)ctx.drawImage(image,0,line,length,cuts[0]-line,0,line,length,cuts[0]-line)
  for(let i=0;i<cuts.length-1;i++){
    const phase=smooth(.27+.3*i,.72+.3*i,age),top=cuts[i],h=cuts[i+1]-top
    if(phase===0)continue
    ctx.globalAlpha=fade*phase
    ctx.drawImage(image,0,top,image.width,h,0,top+8*(1-phase),image.width,h)
  }
  ctx.restore()
}
const sans='Manrope,"PingFang SC","Microsoft YaHei",Noto,sans-serif'
const gold='#ffce96'
const ink='#fcfdff'
function title(ctx,t){
  const index=chapterAt(t),ch=shotHeading(chapters[index],t)
  const {cue,title:fade,line}=titleAt(index,t,true,false)
  if(fade===0)return
  let detail=''
  if(t<10){
    const clock=t<liftoff?Math.ceil(liftoff-t):Math.floor(t-liftoff)
    detail='　·　T'+(t<liftoff?'−':'+')+'00:'+two(clock)
  }else if(t<orbitStart){
    const km=altitudeKm(t)
    detail='　·　ALT '+(km<1?Math.floor(km*1000)+' M':km.toFixed(1)+' KM')
  }
  const belt=ch.id==='belt'
  ctx.save()
  ctx.scale(2,2)
  // The same anchor is held for the entire chapter. While crossing the
  // main belt leave a clear slot below it for the active range display.
  ctx.translate(belt?92:76,belt?784:952)
  ctx.globalAlpha=fade
  ctx.textAlign='left'
  ctx.textBaseline='alphabetic'
  ctx.shadowColor='rgba(0,0,0,.98)'
  ctx.shadowBlur=6
  ctx.shadowOffsetY=2
  ctx.font='400 13px Plex,monospace'
  ctx.letterSpacing='2.55px'
  ctx.fillStyle=gold
  ctx.fillRect(0,-139,26,1)
  ctx.fillText(two(index+1)+'　/　'+ch.english.toUpperCase()+detail,42,-134)
  ctx.fillStyle=ink
  ctx.font='550 60px '+sans
  ctx.letterSpacing='7px'
  ctx.shadowBlur=10
  ctx.fillText(ch.title,0,-51)
  if(line>0){
    ctx.globalAlpha=fade*line
    ctx.font='450 21px '+sans
    ctx.letterSpacing='1.14px'
    ctx.shadowBlur=6
    ctx.fillText(titleTracks[index].cues[cue][2],0,0)
  }
  ctx.restore()
}
export function paint(ctx,w,h,t){
  const chart=window.astra.paintNavigation(ctx,w,h,t)
  if(!chart)paintCard(ctx,t)
  title(ctx,t)
}
export function sound(){
  const tone=observationTone(new OfflineAudioContext(2,13230,44100))
  return [0,1].map(c=>new Uint8Array(tone.getChannelData(c).buffer).toBase64())
}
