import assert from 'node:assert/strict'

// Drive the browser's touch pipeline. Locator clicks auto-scroll into view
// and would pass even if no part of the list responded to a finger.
export async function testRouteScroll(p,tap){
  const client=await p.context().newCDPSession(p)
  const send=(type,x,y)=>client.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]
  })
  const scroll=list=>list.evaluate(el=>el.scrollTop)
  const initial=p.viewportSize()
  const wide={width:initial.height,height:initial.width}
  for(const [mode,turn,size] of [['auto',0,initial],['landscape',1,initial],['reverse',3,initial],
    ['auto',0,wide],['reverse',2,wide]]){
    if(p.viewportSize().width!==size.width)await p.setViewportSize(size)
    if(await p.getAttribute('[data-orientation="'+mode+'"]','aria-pressed')!=='true'){
      await tap('#settings')
      await tap('[data-orientation="'+mode+'"]')
    }
    await tap('#routes')
    await tap('#by-chapter')
    const list=p.locator('#chapter-list')
    const box=await list.boundingBox()
    const at=(x,y)=>turn===1?[box.x+box.width-y,box.y+x]:
      turn===2?[box.x+box.width-x,box.y+box.height-y]:
      turn===3?[box.x+y,box.y+box.height-x]:[box.x+x,box.y+y]
    const width=turn%2?box.height:box.width,height=turn%2?box.width:box.height
    const drag=async(x,dy,end='touchEnd')=>{
      const y=dy>0?height-55:55
      await send('touchStart',...at(x,y))
      for(let k=1;k<=6;k++)await send('touchMove',...at(x+k,y-dy*k/6))
      if(end==='touchEnd')await p.waitForTimeout(110)
      await send(end)
      await p.waitForTimeout(45)
      assert.ok(await p.locator('#chapters').isVisible(),'Swiping selected a row')
    }
    // The image, title, time and gutter must all move the same distance.
    const xs=[78,width*.48,width-65,10]
    for(const [i,x] of xs.entries()){
      await drag(x,110)
      const top=await scroll(list)
      assert.ok(Math.abs(top-110*(i+1))<3,mode+' drag from '+x+' stopped at '+top)
    }
    await drag(width/2,-110)
    assert.ok(Math.abs(await scroll(list)-330)<3)
    if(size===initial&&mode==='auto'){
      // A flick should coast, then brake on touch without activating a row.
      await send('touchStart',...at(170,420))
      for(let k=1;k<=6;k++)await send('touchMove',...at(170,420-28*k))
      await send('touchEnd')
      await p.waitForFunction(()=>document.getElementById('chapter-list').scrollTop>515,null,{timeout:2000})
      await p.touchscreen.tap(...at(170,240))
      const stopped=await scroll(list)
      await p.waitForTimeout(150)
      assert.equal(await scroll(list),stopped)
      assert.ok(await p.locator('#chapters').isVisible())
    }
    await tap('#by-leg')
    const legs=p.locator('#leg-list'),before=await scroll(legs)
    await drag(width/2,110)
    assert.ok(Math.abs(await scroll(legs)-before-110)<3)
    await drag(width/2,80,'touchCancel')
    await tap('#by-chapter')
    await tap('#dismiss')
  }
  await tap('#landscape')
  await p.setViewportSize(initial)
  await client.detach()
  console.log('Touch scrolling passed across rows, margins, chapters, legs and both landscape locks.')
}
