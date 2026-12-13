import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {observationWindows,encounterWindows} from '../src/observations.ts'
import {stellarWindows} from '../src/centauri.ts'
import {voyagerStart} from '../src/voyage.ts'
import {greetings} from '../src/greetings.ts'

// Keep the web release unchanged. The export bundle needs the same short
// WebAudio tone and the same TypeScript data and timings as the player.
export async function prepareLayers(page){
  const bundle=await build({
    entryPoints:['scripts/film-display.mjs'],bundle:true,minify:true,write:false,
    format:'iife',globalName:'astraFilm',platform:'browser',
    plugins:[{name:'tone',setup(b){
      b.onLoad({filter:/\/src\/sound\.ts$/},({path})=>({
        contents:readFileSync(path,'utf8')+'\nexport {observationTone}',loader:'ts'
      }))
    }}]
  })
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  // Keep Chrome's layout of the superscripts, language names and icons.
  // Only the transparent corner is rasterized, once per unique reading.
  await page.addStyleTag({content:`
    html,body {background:transparent!important;color-scheme:normal!important}
    #scene,#boot,#overlay>:not(.player),.player>:not(#observation),.player:before{display:none!important}
    #overlay .player {opacity:1!important;visibility:visible!important;transition:none!important}
  `})
  await page.evaluate(async()=>{
    await Promise.all([document.fonts.load('400 13px Plex'),document.fonts.load('450 21px Manrope'),
      document.fonts.load('550 60px Noto','回望太阳系'),document.fonts.ready])
  })
  const times=[...observationWindows,...encounterWindows,...stellarWindows].map(w=>w.start+.15)
  times.push(...greetings.map(g=>voyagerStart+g[0]+.05))
  for(const t of times){
    const tile=await page.evaluate(t=>astraFilm.layout(t),t)
    const png=(await page.screenshot({type:'png',omitBackground:true,clip:tile.clip,scale:'device'})).toString('base64')
    await page.evaluate(data=>astraFilm.storeTile(data),{tile,png})
  }
  await page.evaluate(()=>document.getElementById('observation').hidden=true)
  console.log('Prepared',times.length,'transparent observation layers.')
}

// Start from the uncompressed score (with greetings already mixed in).
// This is a new file. Neither the score nor the offline page gets rewritten.
export async function addCues(page,path){
  const buffers=await page.evaluate(()=>astraFilm.sound())
  const ping=buffers.map(s=>{
    const buf=Buffer.from(s,'base64')
    return new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
  })
  const audio=readFileSync('.work/score.f32')
  const pcm=new Float32Array(audio.buffer,audio.byteOffset,audio.length/4)
  for(const window of [...observationWindows,encounterWindows[0],...stellarWindows]){
    const offset=Math.round((window.start+.25)*44100)
    for(let i=0;i<ping[0].length;i++)for(let ch=0;ch<2;ch++){
      const value=pcm[2*(offset+i)+ch]+=ping[ch][i]
      if(!Number.isFinite(value)||Math.abs(value)>=1)throw Error('Audio peak at '+window.id)
    }
  }
  writeFileSync(path,audio)
}
