import * as T from 'three'
import { rng } from './math'
import { canvasMap } from './files'
import { metal,noiseMap } from './workshop'

// A folded thermal blanket normal texture. Long creases, pinches near
// attachment points and shallow wrinkles have different spatial scales.
function foilMap(){
  const n=512
  const r=rng(4382)
  const height=new Float32Array(n*n)
  const at=(x:number,y:number)=>((x+n)%n)+n*((y+n)%n)
  for(let i=0;i<3000;i++){
    const len=6+Math.pow(r(),5)*112
    const width=len*(.032+.16*r())
    const strength=width*(r()-.5)*1.42
    const x0=r()*n,y0=r()*n,a=r()*Math.PI,c=Math.cos(a),s=Math.sin(a)
    const a2=Math.ceil(len*.5*Math.abs(c)+width*1.5*Math.abs(s))
    const b2=Math.ceil(len*.5*Math.abs(s)+width*1.5*Math.abs(c))
    for(let y=-b2;y<=b2;y++)for(let x=-a2;x<=a2;x++){
      const u=(x*c+y*s)/len,w=(-s*x+c*y)/width
      if(Math.abs(u)>.5||Math.abs(w)>1.5)continue
      height[at(Math.floor(x+x0),Math.floor(y+y0))]+=strength*(1-4*u*u)*Math.exp(-Math.abs(w)*2.7)
    }
  }
  const pixels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=at(x,y)
    const u=(height[at(x-1,y)]-height[at(x+1,y)])*.77+(r()-.5)*.14
    const v=(height[at(x,y-1)]-height[at(x,y+1)])*.77+(r()-.5)*.14
    const k=127/Math.hypot(u,v,1)
    pixels[4*i]=128+k*u;pixels[4*i+1]=128+k*v;pixels[4*i+2]=128+k;pixels[4*i+3]=255
  }
  const t=new T.DataTexture(pixels,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
}

function waferMap(){
  const rand=rng(246)
  return canvasMap(1024,1280,c=>{
    c.fillStyle='#111720';c.fillRect(0,0,1024,1280)
    for(let i=0;i<8;i++)for(let j=0;j<10;j++){
      const x=i*128,y=j*128,m=rand()
      c.save();c.translate(x+3,y+3)
      c.fillStyle='rgb('+Math.floor(15+m*12)+','+Math.floor(29+m*16)+','+Math.floor(61+m*28)+')'
      c.beginPath()
      c.moveTo(0,10);c.lineTo(10,0);c.lineTo(112,0);c.lineTo(122,10);c.lineTo(122,112)
      c.lineTo(112,122);c.lineTo(10,122);c.lineTo(0,112);c.closePath();c.fill()
      c.strokeStyle='#556380';c.lineWidth=1.3;c.stroke()
      c.fillStyle='rgba(86,125,166,.77)'
      for(let k=4;k<120;k+=5)c.fillRect(4,k,114,.65)
      c.fillStyle='#8690a3'
      for(let k=20;k<118;k+=40)c.fillRect(k,0,1.2,122)
      c.fillStyle='#d7c390'
      for(let k=15;k<115;k+=30)c.fillRect(k,123,5,5)
      c.restore()
    }
    c.fillStyle='#d9c2a2'
    for(let j=2;j<10;j+=2)c.fillRect(0,128*j-1,1024,2.5)
    for(let i=4;i<8;i+=4)c.fillRect(i*128-1,0,3,1280)
  })
}
export function palette(){
  const foil=foilMap()
  const noise=noiseMap(193)
  return {
    foil:metal(0xffb337,.79,.34,{normalMap:foil,normalScale:new T.Vector2(1.27,1.27)}),
    amber:metal(0xb5671d,.87,.35,{normalMap:foil,normalScale:new T.Vector2(1.24,1.24)}),
    thermal:metal(0xddddda,.85,.38,{normalMap:foil}),
    gold:metal(0xe8ad4d,.87,.24),
    copper:metal(0xb66b3b,.82,.32),
    frame:metal(0xe3e5ed,.72,.312),
    alloy:metal(0xa9abb3,.81,.35),
    dark:metal(0x37383d,.79,.42),
    black:metal(0x13171c,.47,.51),
    white:metal(0xe2e2db,.18,.56,{bumpMap:noise,bumpScale:.00074}),
    graphite:metal(0x303237,.7,.46,{normalMap:foil,normalScale:new T.Vector2(.48,.48)}),
    glass:metal(0x112543,.71,.12,{emissive:0x031831}),
    mirror:metal(0xededec,.32,.48,{side:T.DoubleSide,bumpMap:noise,bumpScale:.00048}),
    cell:metal(0xffffff,.38,.26,{map:waferMap(),envMapIntensity:.42,emissive:0x050b1a}),
  }
}
export type Finish=ReturnType<typeof palette>
