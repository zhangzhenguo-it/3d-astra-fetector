// A page-local orientation lock. The OS can stay in portrait, the browser
// can leave fullscreen, and the same canvas and audio nodes keep playing.
export type Orientation='auto'|'landscape'|'reverse'
export const viewport={width:0,height:0,turn:0,mode:'auto' as Orientation}
let heading=0

// Quarter turns relative to the device's natural orientation. Use the
// viewport shape as the authority if the rotation and resize events arrive
// separately, or a browser never reports a hardware angle.
function screenTurn(){
  // Some tablets report screen angles relative to landscape. When
  // available, the window angle already has the phone's portrait origin.
  const degrees=typeof window.orientation==='number'?window.orientation:screen.orientation?.angle??0
  return (4+Math.round(degrees/90))%4
}
export function playerTurn(mode:Orientation,portrait:boolean,anchor:number,screenAngle:number){
  if(mode==='auto')return 0
  const delta=(anchor-screenAngle+4)%4
  const turn=delta%2===Number(portrait)?delta:Number(portrait)
  return (turn+(mode==='reverse'?2:0))%4
}

const sides=['top','right','bottom','left']
export function resizeViewport(mode=viewport.mode){
  const w=innerWidth,h=innerHeight,portrait=w<h
  const angle=screenTurn()
  if(viewport.mode==='auto'&&mode!=='auto')heading=(angle+Number(portrait))%4
  const turn=playerTurn(mode,portrait,heading,angle)
  const width=turn%2?h:w,height=turn%2?w:h
  Object.assign(viewport,{width,height,turn,mode})
  // Modal dialogs live on the browser's top layer, outside of the
  // transformed viewport. Give them the same origin and axes.
  const style=document.documentElement.style
  style.setProperty('--view-width',width+'px')
  style.setProperty('--view-height',height+'px')
  const shifts=['','translateX('+w+'px)','translate('+w+'px,'+h+'px)','translateY('+h+'px)']
  style.setProperty('--view-turn',turn?shifts[turn]+' rotate('+turn*90+'deg)':'')
  sides.forEach((side,i)=>style.setProperty('--safe-'+side,'env(safe-area-inset-'+sides[(i+turn)%4]+', 0px)'))
}

// Pointer capture reports coordinates in the unrotated browser viewport.
// Express them in the same coordinate system as the camera and controls.
export function playerPoint({clientX:x,clientY:y}:Pick<PointerEvent,'clientX'|'clientY'>){
  const {turn,width,height}=viewport
  if(turn===1)return {x:y,y:height-x}
  if(turn===2)return {x:width-x,y:height-y}
  if(turn===3)return {x:width-y,y:x}
  return {x,y}
}
