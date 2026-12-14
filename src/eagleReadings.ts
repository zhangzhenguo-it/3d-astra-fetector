import {AU,eagleLY,lightYear,pillarsLegLY} from './astrometry.ts'
import type {eagleStops} from './eagle.ts'
import type {Language} from './language.ts'

type Survey=Exclude<keyof typeof eagleStops,'eagleFlight'|'interstellar'>
export function isEagle(id:string):id is Survey{
  return id.startsWith('eagle')&&id!=='eagleFlight'
}
type Field=[string,string|number,string?]
type Line=[string,string]
type Reading=[string,string,Field,Field,Field,Field,Line,Line,Line]

// Pair measured quantities with their actual apertures or samples.
// In particular, disk counts refer to the survey, not the single
// illustrated accretion disk. P2 plasma values are for the ionised tip.
export function eagleReading(id:Survey,language:Language,scientific:(n:number)=>string):Reading{
  const l=(zh:string,en:string)=>language==='zh'?zh:en
  const number=(x:number)=>x.toLocaleString('en-US')
  const ly=l('光年','ly'),yr=l('年','yr')
  const earth:Field=[l('距地球','From Earth'),'≈ '+number(eagleLY),ly]
  const leg:Field=[l('距蟹状星云','From the Crab'),'≈ '+number(Math.round(pillarsLegLY/100)*100),ly]
  const span:Field=[l('星云宽度','Nebula width'),'≈ 70',ly]
  const height:Field=[l('最高柱体','Tallest pillar'),'3–4',ly]
  const pieces:Field=[l('独立云团','Separate clouds'),4]
  const visible:Field=[l('正面轮廓','Apparent pillars'),3]
  const speed:Field=[l('喷流速度估计','Est. jet speed'),'≈ 200','km/s']
  const change:Field=[l('喷流伸长','Jet extension'),'≈ '+scientific(9.7e10),'km']
  const years:Field=[l('观测间隔','Time baseline'),19,yr]
  const telescope:Line=[l('观测设备','Instrument'),l('哈勃 · WFC3','Hubble · WFC3')]
  const terrain:Line=[l('三维模型','3D model'),'NASA · STScI']
  const estimate:Field=[l('源总光度估计','Est. luminosity'),'≈ '+scientific(7.7e27),'W']
  const hydrogen:Line=[l('主要成分','Composition'),l('分子氢、星际尘埃','Molecular hydrogen, dust')]
  const member:Line=[l('年轻星团','Young cluster'),'NGC 6611']
  const dates:Line=[l('观测年份','Hubble epochs'),'1995 · 2014']
  const disks:Field=[l('有盘年轻星','Stars with disks'),219]
  const none:Field=[l('未见盘的年轻星','No disk detected'),964]
  switch(id){
    case 'eagle':return [l('鹰状星云','Eagle Nebula'),'M16',earth,leg,span,[l('星云高度','Nebula height'),'≈ 55',ly],
      [l('星座','Constellation'),l('巨蛇座','Serpens')],member,[l('区域','Region'),l('恒星形成区','Stellar nursery')]]
    case 'eagleCluster':return [l('年轻星团','Young cluster'),'NGC 6611',
      [l('全区 X 射线源','X-ray sources'),'> 1,700'],[l('年轻星样本','Young stars'),'1,183'],disks,none,
      [l('观测视场','Survey field'),l('鹰状星云','Eagle Nebula')],
      [l('X 射线','X-rays'),l('钱德拉','Chandra')],[l('红外','Infrared'),'Spitzer · ESO']]
    case 'eaglePillars':return [l('创生之柱','Pillars of Creation'),'M16',
      height,[l('光跨越柱体','Light travel time'),'3–4',yr],earth,span,
      hydrogen,member,[l('当前波段','Band'),l('可见光','Visible light')]]
    case 'eagleDepth':return [l('四片云团','Four clouds'),l('三维重建','3D view'),
      visible,pieces,[l('左柱云团数','Left column'),2],height,
      [l('左柱','Left'),l('1A 在后，1B 在前','1A behind 1B')],
      [l('中央与右侧','Center and right'),'2 · 3'],terrain]
    case 'eagleEdge':return [l('光致蒸发','Photoevaporation'),l('中央柱顶','Pillar 2'),
      [l('气体流速','Flow speed'),'5.3 ± 0.3','km/s'],[l('电子温度','Electron temp.'),'≈ 8,800','K'],
      [l('电子密度','Electron density'),'≈ 2,300','cm⁻³'],[l('柱顶半径','Tip radius'),'≈ 0.08','pc'],
      [l('观测设备','Instrument'),'VLT · MUSE'],[l('测量区域','Region'),l('电离气体','Ionized gas')],member]
    case 'eagleEggs':return [l('蒸发气体球','Globules'),'EGGs',
      [l('调查样本','Globules studied'),73],[l('含候选天体','With candidates'),'≈ 15','%'],
      [l('典型直径','Typical diameter'),'≈ 1,000','AU'],[l('光穿过直径','Light travel time'),'≈ 5.8',l('天','days')],
      [l('候选天体','Candidates'),l('年轻恒星或褐矮星','Young stars or brown dwarfs')],
      [l('观测波段','Band'),l('近红外','Near-infrared')],[l('观测设备','Instrument'),'VLT · ISAAC']]
    case 'eagleCore':return [l('柱顶红光','Embedded source'),'P2',
      [l('短波滤镜','Short filter'),.9,'μm'],[l('长波滤镜','Long filter'),4.7,'μm'],
      [l('合成滤镜数','Filters'),6],earth,
      [l('观测设备','Instrument'),'Webb · NIRCam'],[l('波段','Band'),l('近红外','Near-infrared')],
      [l('红色通道','Red channel'),'F470N']]
    case 'eagleDisk':return [l('吸积盘','Accretion disk'),l('内部示意','Model'),
      disks,none,[l('样本中有盘','Disk fraction'),'≈ 18.5','%'],[l('样本总数','Sample size'),'1,183'],
      [l('统计范围','Sample'),l('M16 年轻 X 射线源','Young X-ray sources in M16')],
      [l('盘中物质','Disk material'),l('气体、尘埃','Gas and dust')],
      [l('盘内运动','Motion'),l('差速旋转、向内迁移','Rotation and inflow')]]
    case 'eagleIgnition':return [l('原恒星','Protostar'),l('星面示意','Model'),
      estimate,[l('X 射线光度估计','Est. X-ray power'),'≈ '+scientific(1.3e23),'W'],
      [l('原始光子计数','Raw counts'),5],[l('扣除背景','Net counts'),4.7],
      [l('柱顶参考源','Reference source'),'M16ES-2'],[l('X 射线观测','X-rays'),l('钱德拉 · 弱信号','Chandra · weak signal')],
      [l('热斑机制','Hot spots'),l('吸积加热','Accretion heating')]]
    case 'eagleFactory':return [l('鹰状星云巡天','M16 survey'),l('红外','Infrared'),
      [l('年轻星候选体','YSO candidates'),'> 400'],[l('相机波段数','IRAC bands'),4],
      [l('最短波长','Shortest band'),3.6,'μm'],[l('最长波长','Longest band'),'8.0','μm'],
      [l('统计范围','Survey field'),l('鹰状星云区域','Eagle Nebula region')],
      [l('观测设备','Instrument'),'Spitzer · IRAC'],
      [l('云核内景','Inside the core'),l('模拟分布','Simulated population')]]
    case 'eagleYoung':return [l('左柱受光面','Irradiated rim'),l('左柱顶部','Pillar 1'),
      [l('光蒸发流速','Flow speed'),'4.5 ± 0.3','km/s'],[l('电子温度','Electron temp.'),'≈ 8,800','K'],
      [l('电子密度','Electron density'),'≈ 1,800','cm⁻³'],[l('柱顶半径','Tip radius'),'≈ 0.14','pc'],
      [l('数据范围','Data region'),l('左柱顶电离层','Ionized tip of Pillar 1')],
      [l('观测设备','Instrument'),'VLT · MUSE'],[l('照明星团','Illumination'),'NGC 6611']]
    case 'eagleJets':return [l('双向喷流','Bipolar jets'),l('哈勃观测','Hubble'),
      speed,years,change,[l('换算为天文单位','In AU'),'≈ '+Math.round(9.7e10/AU),'AU'],
      dates,[l('喷流起源','Origin'),l('被尘埃遮蔽的年轻星','A hidden young star')],
      [l('流动方向','Direction'),l('沿旋转轴向两极','Along the rotation axis')]]
    case 'eagleShock':return [l('弓形激波','Bow shock'),l('冲击示意','Model'),
      speed,years,[l('氢滤镜 · Hα','Hα filter'),657,'nm'],[l('硫滤镜 · [S II]','[S II] filter'),673,'nm'],
      [l('速度依据','Speed estimate'),l('哈勃测得的喷流伸长','Observed jet extension')],
      telescope,[l('发光原因','Emission'),l('气体碰撞加热','Shock heating')]]
    case 'eagleVista':return [l('恒星的摇篮','Stellar nursery'),'M16',
      span,height,pieces,[l('一光年','One light-year'),scientific(Number(lightYear.toPrecision(3))),'km'],
      hydrogen,[l('可见光','Visible'),'Hubble · WFC3'],[l('近红外','Near-infrared'),'Webb · NIRCam']]
  }
}
