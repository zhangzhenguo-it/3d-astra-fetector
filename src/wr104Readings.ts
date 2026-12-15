import {AU,C,lightYear,wrLegLY,wrLY} from './astrometry.ts'
import type {Language} from './language.ts'
import {carbon,extent,ob,period,pitch,projectedB,separation,shockGap,type wrStops} from './wr104.ts'

type Survey=Exclude<keyof typeof wrStops,'wrFlight'|'interstellar'|'wrCarbon'|'wrOB'>
export function isPinwheel(id:string):id is Survey{
  return id.startsWith('wr')&&id!=='wrFlight'&&id!=='wrCarbon'&&id!=='wrOB'
}
type Field=[string,string|number,string?]
type Line=[string,string]
type Reading=[string,string,Field,Field,Field,Field,Line,Line,Line]

export function wrReading(id:Survey,language:Language):Reading{
  const l=(zh:string,en:string)=>language==='zh'?zh:en
  const ly=l('光年','ly'),day=l('天','days'),yrs=l('年','yr')
  const orbit:Field=[l('公转周期','Orbit'),period,day]
  const gap:Field=[l('双星间距','Star separation'),'≈ '+separation.toFixed(1),'AU']
  const step:Field=[l('螺旋间距','Coil spacing'),'≈ '+Math.round(pitch),'AU']
  const size:Field=[l('尘埃直径','Dust span'),'≈ 10,000','AU']
  const earth:Field=[l('距地球','From Earth'),'≈ '+(Math.round(wrLY/100)*100).toLocaleString('en-US'),ly]
  const width:Field=[l('折合光年','In light-years'),'≈ '+(2*extent*AU/lightYear).toFixed(2),ly]
  const span:Field=[l('喷出时间跨度','Dust history'),'≈ '+Math.round(period*30/365.25),yrs]
  const speed:Field=[l('富碳星风','WC9 wind'),'≈ '+carbon.speed.toLocaleString('en-US'),'km/s']
  const pair:Line=[l('核心双星','Central pair'),l('沃尔夫–拉叶星与 OB 星','Wolf–Rayet and OB stars')]
  const infrared:Line=[l('观测波段','Band'),l('红外 · 示意色','Infrared · false color')]
  const model:Line=[l('三维形态','3D geometry'),l('模型示意','Illustrative model')]
  const source:Line=[l('望远镜','Telescope'),'VLT · SPHERE / VISIR']
  switch(id){
    case 'wr104':return [l('风车星云','Pinwheel Nebula'),'WR 104',
      earth,[l('距创生之柱','From the Pillars'),'≈ '+(Math.round(wrLegLY/10)*10).toLocaleString('en-US'),ly],gap,orbit,
      [l('星座','Constellation'),l('人马座','Sagittarius')],pair,infrared]
    case 'wrSpiral':return [l('尘埃螺旋','Dust spiral'),'WR 104',
      step,[l('角间距','Angular step'),'66 ± 3','mas'],orbit,span,
      [l('近红外分辨','Resolved in K'),l('约 5 圈','≈ 5 turns')],
      [l('中红外范围','Mid-IR extent'),l('约 30 圈的尺度','≈ 30 turn spacings')],source]
    case 'wrCompanion':return [l('远伴星','Distant companion'),'B',
      [l('角距离','Separation'),'975.5 ± 0.9','mas'],[l('投影间距','Projected gap'),'≈ '+(Math.round(projectedB/100)*100).toLocaleString('en-US'),'AU'],
      [l('位置角','Position angle'),74.8,'°'],[l('温度估计','Est. temperature'),'≥ 33,000','K'],
      [l('观测年份','Epoch'),'2016 · SPHERE'],[l('运动','Motion'),l('与双星共同自行','Common proper motion')],
      [l('视线方向距离','Relative depth'),l('未确定','Unknown')]]
    case 'wrShells':return [l('尘埃薄壳','Dust shells'),l('红外','Infrared'),step,size,
      [l('近红外范围','Near-IR extent'),'≈ 15',l('圈','turns')],[l('中红外范围','Mid-IR extent'),'≈ 30',l('圈','turns')],
      [l('圈数含义','Turn counts'),l('按覆盖范围折算','From radial extent')],source,model]
    case 'wrPair':return [l('紧密双星','Close binary'),'WR 104',gap,orbit,
      [l('星风速度','WC9 wind'),carbon.speed.toLocaleString('en-US'),'km/s'],step,
      pair,[l('轨道模型','Orbit model'),l('近圆形','Nearly circular')],
      [l('星风示意色','Wind colors'),l('富碳 · 金色　富氢 · 蓝色','Gold · carbon / Blue · hydrogen')]]
    case 'wrShock':return [l('碰撞激波','Wind collision'),l('模型','Model'),speed,
      [l('富氢星风','OB wind'),'≈ '+ob.speed.toLocaleString('en-US'),'km/s'],
      [l('激波顶至 OB 星','Apex to OB star'),'≈ '+shockGap.toFixed(2),'AU'],gap,
      [l('碰撞面位置','Apex model'),l('按星风动量平衡估算','Wind momentum balance')],
      [l('激波下游','Downstream'),l('压缩、混合、冷却','Compression and cooling')],model]
    case 'wrDust':return [l('碳尘凝结','Carbon dust'),l('模型','Model'),
      [l('凝结半径','Formation radius'),'25–30','AU'],[l('模型粒径','Grain size'),'0.01–0.1','μm'],speed,orbit,
      [l('尘埃成分','Dust'),l('非晶碳','Amorphous carbon')],[l('凝结区域','Location'),l('激波下游','Downstream of shock')],
      [l('估算依据','Method'),l('流体与辐射传输模拟','Gas and radiation model')]]
    case 'wrTurn':return [l('一圈的诞生','One revolution'),l('延时模型','Time lapse'),orbit,step,
      [l('模型经过时间','Model time'),'<span class="wr-elapsed"></span>',day],
      [l('尘埃向外移动','Outward drift'),'<span class="wr-drift"></span>','AU'],
      [l('追踪对象','Tracking'),l('同一团尘埃','One dust clump')],
      [l('膨胀速度','Expansion'),'1,220 km/s'],infrared]
    case 'wrTilt':return [l('轨道倾角','Orbit tilt'),l('光谱与测光','Spectra & light'),
      [l('光谱推断下限','Min. inclination'),'≈ 30–40','°'],[l('画面模型倾角','Model tilt'),40,'°'],
      [l('测光模型估计','Photometric fit'),'≈ 42','°'],orbit,
      [l('光谱观测','Spectra'),l('凯克天文台','Keck Observatory')],
      [l('尘带投影','Dust pattern'),l('接近正面','Nearly face-on')],
      [l('伽马射线暴','Gamma-ray burst'),l('是否发生尚未知','Uncertain')]]
    case 'wrVista':return [l('风车星云','Pinwheel Nebula'),'WR 104',size,width,span,
      [l('光穿过直径','Light crossing'),'≈ '+Math.round(2*extent*AU/C/86400),day],
      [l('所在区域','Region'),l('银河系 · 人马座','Milky Way · Sagittarius')],pair,infrared]
  }
}
