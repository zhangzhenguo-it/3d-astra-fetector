import {observationAt} from '../src/observations.ts'
import {chapters,titleTracks} from '../src/mission.ts'

export async function testSurveyLayout(page,prefix,sizes){
  const includes=id=>Array.isArray(prefix)?prefix.includes(id):id.startsWith(prefix)
  const times=chapters.flatMap(({id},i)=>includes(id)?titleTracks[i].cues.map(([a,b])=>{
    const t=(a+b)/2
    return [id,t,Array.isArray(prefix)?observationAt(t)?.id:id]
  }):[])
  const first=page.viewportSize()
  try{
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,width/height)
      await page.evaluate(async times=>{
        // Only layout changes between captions. Use the real player
        // clock and CSS, but avoid resubmitting hundreds of GPU frames.
        const fly=stage.fly
        stage.fly=()=>{}
        try{
          for(const [id,t,reading] of times){
            await astra.frame(t)
            const panel=document.querySelector('#observation'),titles=document.querySelector('.titles')
            const fail=part=>{throw Error(id+' '+innerWidth+'×'+innerHeight+' '+part)}
            const b=titles.getBoundingClientRect(),r=panel.getBoundingClientRect()
            if(!panel.hidden&&(panel.dataset.body!==reading||r.top<0||r.bottom>innerHeight+.2||r.right>innerWidth+.2||
              r.left<b.right-.3&&r.top<b.bottom-.3||panel.scrollWidth>panel.clientWidth+1))fail('panel '+panel.dataset.body+' at '+t+' ('+panel.scrollWidth+' / '+panel.clientWidth+')')
            for(const item of [...panel.querySelectorAll('dd,dt,strong'),...titles.querySelectorAll('h2,.caption-lines span')]){
              const v=item.getBoundingClientRect()
              if(v.left<-.2||v.right>innerWidth+.2||v.top<0||v.bottom>innerHeight+.2||item.scrollWidth>item.clientWidth+2)fail(item.textContent)
            }
          }
        }finally{stage.fly=fly}
      },times)
    }
  }finally{
    await page.setViewportSize(first)
    await page.waitForFunction(ar=>Math.abs(stage.cinema.camera.aspect-ar)<.0001,first.width/first.height)
  }
  console.log(prefix+'. Captions and readings fit '+sizes.length+' viewports.')
}
