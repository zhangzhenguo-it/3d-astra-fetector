// Compare the decoded picture with glyphs rendered by the offline player.
// Test the interiors of bright strokes so the scene can change behind them.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {prepareLayers} from './film-layers.mjs'
import {chapters,titleTracks} from '../src/mission.ts'
import {observationWindows,encounterWindows} from '../src/observations.ts'
import {flightPlan,voyagerStart} from '../src/voyage.ts'
import {stellarWindows} from '../src/centauri.ts'
import {greetings} from '../src/greetings.ts'

const width=3840,height=2160,fps=60
function checks(){
  const result=[]
  for(const [i,track] of titleTracks.entries()){
    const y=chapters[i].id==='belt'?1568:1904
    for(const [lo,hi,caption] of track.cues){
      const mid=(Math.max(lo,track.afterChart)+Math.min(hi,track.beforeChart))/2
      result.push({mid,label:caption,regions:[[120,y-235,1300,165],[120,y-54,1580,78]]})
    }
  }
  for(const leg of flightPlan){
    const mid=(leg.navigation[1]+leg.navigation[2])/2
    const regions=[[150,1630,1070,430]]
    if(leg.to!=='voyager')regions.push([2750,70,1090,2070])
    result.push({mid,label:leg.from+' → '+leg.to,regions})
  }
  for(const w of [...observationWindows,...encounterWindows,...stellarWindows]){
    result.push({mid:(w.start+w.end)/2,label:w.focus||w.id,regions:[[2600,920,1210,1100]]})
  }
  for(const [start,language,lo,hi] of greetings){
    result.push({mid:voyagerStart+start+(hi-lo)/2,label:language,language,regions:[]})
  }
  return result.sort((a,b)=>a.mid-b.mid)
}
export async function filmMasks(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
  try{
    const page=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width:width/2,height:height/2},deviceScaleFactor:2})
    await page.goto(pathToFileURL(resolve('Astra.html')).href+'?still&qa')
    await page.waitForFunction(()=>window.loaded,null,{timeout:60000})
    await prepareLayers(page)
    return await page.evaluate(async({tests,width,height,fps})=>{
      const ctx=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
      const masks=[]
      for(const {mid,label,language,regions} of tests){
        const frame=Math.round(mid*fps),t=frame/fps
        if(language){
          await astraFilm.layout(t)
          const lang=document.querySelector('.record-language')
          if(lang.textContent!==language)throw Error('Wrong label for '+language)
          const b=lang.getBoundingClientRect()
          regions.push([Math.floor(2*b.x),Math.floor(2*b.y),Math.ceil(2*b.width),Math.ceil(2*b.height)])
        }
        ctx.clearRect(0,0,width,height)
        astraFilm.paint(ctx,width,height,t)
        const samples=regions.map(([x,y,w,h])=>{
          const rgba=ctx.getImageData(x,y,w,h).data,points=[]
          for(let i=0;i<w*h;i++){
            const p=i*4
            if(rgba[p+3]>242&&rgba[p+1]>183&&rgba[p]>147)
              points.push((y+Math.floor(i/w))*width+x+i%w)
          }
          if(points.length<80)throw Error('Missing lettering for '+label+' at '+t)
          return points.filter((_,i)=>i%Math.ceil(points.length/1000)===0)
        })
        masks.push({frame,label,samples})
      }
      return masks
    },{tests:checks(),width,height,fps})
  }finally{await browser.close()}
}
export async function checkFilmLayers(file){
  const accel=process.platform==='darwin'?['-hwaccel','videotoolbox']:[]
  const masks=await filmMasks()
  let worst=1,weakest=''
  for(const [i,{frame,label,samples}] of masks.entries()){
    const luma=execFileSync('ffmpeg',['-v','error','-xerror',...accel,'-ss',String((frame-.25)/fps),
      '-i',file,'-an','-sn','-dn','-vf','extractplanes=y','-frames:v','1','-pix_fmt','gray','-f','rawvideo','-'],
      {maxBuffer:width*height+1024})
    assert.equal(luma.length,width*height)
    for(const region of samples){
      const rate=region.filter(p=>luma[p]>144).length/region.length
      if(rate<worst){worst=rate;weakest=label}
      assert.ok(rate>.85,'Missing or shifted layer at '+frame/fps+'s: '+label+' ('+rate+')')
    }
    if((i+1)%25===0)console.log('Decoded layers:',i+1,'of',masks.length)
  }
  console.log('Verified',masks.length,'frames with titles, captions, navigation, readings and languages.',
    'Lowest glyph match:',(worst*100).toFixed(1)+'%',weakest)
}
