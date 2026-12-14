import {clamp} from './math'
import {playerPoint} from './viewport'

// A native pan can cancel the pointer without scrolling the modal, especially
// over the lower rows in landscape. Move the real scroll container in player
// coordinates so taps, keyboard focus and the scrollbar still work as usual.
export function setupRouteScroll(drawer:HTMLDialogElement){
  let drag:{id:number,list:HTMLElement,x:number,y:number,top:number,limit:number,
    time:number,speed:number,moved:boolean}|null=null
  let frame=0,blockClick=false

  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    drag=null
  }
  drawer.addEventListener('pointerdown',e=>{
    const moving=!!frame
    stop()
    blockClick=false
    if(!e.isPrimary||e.pointerType==='mouse'||e.button!==0||!(e.target instanceof Element))return
    const list=e.target.closest<HTMLElement>('.entries')
    if(!list)return
    // Touching a moving list brakes it. A second tap selects the row.
    blockClick=moving
    const {x,y}=playerPoint(e)
    drag={id:e.pointerId,list,x,y,top:list.scrollTop,limit:list.scrollHeight-list.clientHeight,
      time:e.timeStamp,speed:0,moved:false}
  })
  function move(e:PointerEvent){
    if(!drag||e.pointerId!==drag.id)return
    const {x,y}=playerPoint(e)
    if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<6)return
    drag.moved=blockClick=true
    const dy=drag.y-y
    if(!dy)return
    const dt=Math.max(1,e.timeStamp-drag.time)
    const top=clamp(drag.top+dy,0,drag.limit)
    const speed=(top-drag.top)/dt
    drag.speed=dt>80?0:drag.speed*.4+speed*.6
    drag.list.scrollTop=drag.top=top
    drag.y=y
    drag.time=e.timeStamp
  }
  drawer.addEventListener('pointermove',move)
  drawer.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return
    move(e)
    const {list,top,limit,speed,time,moved}=drag
    drag=null
    if(!moved||e.timeStamp-time>75||Math.abs(speed)<.1)return
    const velocity=clamp(speed,-4,4)
    const start=performance.now()
    // Integrate exponential deceleration by elapsed time, including on 120 Hz
    // panels. Stop at the ends without passing the gesture to the player.
    const coast=(now:number)=>{
      const decay=Math.exp(-Math.max(0,now-start)/210)
      const next=top+velocity*210*(1-decay)
      list.scrollTop=clamp(next,0,limit)
      frame=next>0&&next<limit&&Math.abs(velocity)*decay>.04?requestAnimationFrame(coast):0
    }
    frame=requestAnimationFrame(coast)
  })
  const cancel=(e:PointerEvent)=>{if(drag?.id===e.pointerId)stop()}
  drawer.addEventListener('pointercancel',cancel)
  drawer.addEventListener('lostpointercapture',cancel)
  drawer.addEventListener('click',e=>{
    if(!blockClick||e.detail===0)return
    e.preventDefault()
    e.stopPropagation()
  },true)
  drawer.addEventListener('close',stop)
  drawer.addEventListener('wheel',stop,{passive:true})
  drawer.addEventListener('keydown',stop)
  window.addEventListener('resize',stop)
}
