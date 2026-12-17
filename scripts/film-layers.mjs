import {build} from 'esbuild'
import {observationWindows,encounterWindows} from '../src/observations.ts'
import {stellarWindows} from '../src/centauri.ts'
import {voyagerStart} from '../src/voyage.ts'
import {greetings} from '../src/greetings.ts'

// Bundle the same observation data and timeline as the player.
export async function prepareLayers(page){
  const bundle=await build({
    entryPoints:['scripts/film-display.mjs'],bundle:true,minify:true,write:false,
    format:'iife',globalName:'astraFilm',platform:'browser'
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
  console.error('Prepared',times.length,'transparent observation layers.')
}
