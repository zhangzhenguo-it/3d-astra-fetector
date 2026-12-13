import { V,track,smooth,mix,pulse,rad,clamp,type Track } from './math.ts'
import { approachMetres } from './voyage.ts'

// Orbit about the feed first, then ease the pivot onto the actual record.
// Heading, elevation and roll are unwrapped model-to-camera angles.
const lens:Track=[
  [-12,.203,.158, 58,-24, -9,0],
  [-4,.177,.136, 57,-24, -8,0],
  [0,.158,.098, 55,-22, -6,0],
  [4.5,.112,.043, 51,-13, 4,0],
  [7.5,.031,.061, 44,-4, 13,.03],
  [10,.006,.088, 32,11, 18,.18],
  [12.4,-.029,.11, 15,20, 11,.42],
  [14.4,-.056,.093, 3,26, 6,.86],
  [16.8,-.018,.065, -7,22, -5,1],
  [19.8,.004,.059, -5,11,-3,1],
  [23.2,-.012,.05, 2,-3,1,1],
  [25.4,-.021,.051, 4,-10,4,1],
  [28.7,-.031,.055, 1,-16,2,1],
  [30.9,-.027,.04, -3,-19,-3,1],
  [34.3,-.014,.066, -7,-25,-6,1],
  [36.8,-.018,.085, -10,-33,-9,.89],
  [39,-.029,.103, 0,-41,-6,.32],
  [41.5,-.116,.096, 19,-48,-3,.02],
  [44,-.242,.131, 30,-50,3,0],
  [47,-.352,.155, 32,-50,5,0]
]
// Actual distance from the lens to the moving pivot. Once the spacecraft
// are alongside, only the camera travels the last few metres.
const ranges:Track=[
  [2,32],[4.5,19.2],[7.5,11.4],[10,7.85],[12.4,4.79],[14.4,2.44],
  [16.8,1.058],[19.8,.648],[23.2,.586],[25.4,.551],[28.7,.52],
  [30.9,.51],[34.3,.712],[36.8,1.884],[39,5.53],[41.5,14.45],
  [43.4,36.9],[45,201],[46.2,2940],[47,88000]
].map(([s,m])=>[s,Math.log(m)])
function stacking(w:number,h:number){
  return w<=690&&w<=h||w<=560&&h>=445
}
export function cameraPose(age:number,aspect:number,height=900){
  const [x,y,tilt,yaw,bank,blend]=track(age,lens)
  const range=age<=4.5?approachMetres(age):Math.exp(track(age,ranges)[0])
  const macro=pulse(13,17,34.8,38.8,age)
  const width=height*aspect
  const narrow=smooth(1.38,.53,aspect),stack=stacking(width,height)
  // Reserve the same safe area as the two-column or stacked reading layout.
  const top=70,bottom=height-Math.max(100,.136*height)-clamp(width*.446,163,183)-78-22*smooth(371,325,width)
  const windowH=Math.max(110,bottom-top)
  const portraitFit=Math.max(.96/aspect,.88*height/windowH)
  const upright=smooth(1.31,.91,aspect)
  const margin=smooth(1030,680,width)
  const square=.29*margin*pulse(.81,.99,1.07,1.26,aspect)
  const macroFit=stack?portraitFit:Math.max(1,(mix(1.76+.91*margin,1.09+.21*margin,upright)+square)/aspect)
  const fit=mix(Math.max(1,1.48/aspect,stack?portraitFit:1),macroFit,macro)
  const centre=stack?.5-(top+bottom)*.5/height:.13
  const fy=stack?centre+(y-.055)*.47:y+narrow*.072+.069*upright*macro
  // Keep the approach point clear of the upper star chart in portrait.
  const shift=aspect<.94?mix(.035,fy,smooth(-3.1,1.3,age)):fy
  return {x:x*(1-.25*narrow),y:shift,z:range*fit,tilt:tilt*rad,yaw:yaw*rad,bank:bank*rad,blend,macro}
}

// Pass behind Astra's solar wing on the way in. Leave the camera alone
// with Voyager during the macro shot, then let Astra pull ahead again.
const escort:Track=[
  [-18,-.105,.084,48,15,-4513,-19],
  [-10,-.18,.021,34,8,-4547,-13],
  [-4,-.213,-.01,29,-9,-4581,-5],
  [0,-.224,-.019,32,-13,-4610,6],
  [3.7,-.247,-.041,30,-4,-4647,24],
  [6.3,-.396,-.084,24,13,-4675,27],
  [9.7,-.879,-.176,18,24,-4711,39],
  [35,.96,.2,21,-23,-4618,-46],
  [38.5,.791,.162,23,-17,-4577,-32],
  [41,.362,.087,33,-7,-4531,-11],
  [43.4,.233,.031,44,5,-4495,5],
  [46.7,.15,-.016,31,0,-4482,-5]
]
export function escortPose(age:number,aspect:number,height=900){
  const [x,y,z,rx,ry,rz]=track(age,escort)
  const narrow=smooth(1.26,.47,aspect)
  const room=stacking(height*aspect,height)?clamp(.078+(844-height)*.00038,.06,.21):.015*narrow
  return {x,y:y+room,z:z*Math.max(1,1.29/aspect),angles:V(rx,ry,rz).multiplyScalar(rad),
    amount:pulse(-18,-6,42.5,46.95,age),visible:age<9.7||age>35}
}
