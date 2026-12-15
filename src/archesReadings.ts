import {archesCentreLY,archesFrontLY,archesLY,AU} from './astrometry.ts'
import {f2A,f2B,f2E,f2Period,f2Semi,radiusA,radiusB,archesCuesAt} from './arches.ts'
import type {Language} from './language.ts'

type Survey=Exclude<keyof typeof archesCuesAt,'archesBlue'|'archesWolf'|'interstellar'>
export function isArches(id:string):id is Survey{
  return Object.hasOwn(archesCuesAt,id)&&id!=='archesBlue'&&id!=='archesWolf'&&id!=='interstellar'
}
type Field=[string,string|number,string?]
type Fact=[string,string]
type Reading=[string,string,Field,Field,Field,Field,Fact,Fact,Fact]
export function archesReading(id:Survey,language:Language):Reading{
  const tr=(zh:string,en:string)=>language==='en'?en:zh
  const ly=tr('光年','ly')
  const n=(x:number)=>x.toLocaleString('en-US')
  const earth:Field=[tr('距地球','From Earth'),'≈ '+n(archesLY),ly]
  const age:Field=[tr('年龄','Age'),'2–4',tr('百万年','Myr')]
  const centre:Field=[tr('距银心 · 投影','Projected to center'),'≈ 100',ly]
  const wolf:Field=[tr('沃尔夫–拉叶星','Wolf–Rayet stars'),'≈ 13',tr('颗','stars')]
  const hot:Field=[tr('O 型星','O stars'),'> 100',tr('颗','stars')]
  const light:Field=[tr('热气体温度','Hot gas'),'≈ 60,000,000','K']
  const period:Field=[tr('公转周期','Period'),f2Period,tr('天','days')]
  const size:Field=[tr('相对轨道半长轴','Semimajor axis'),f2Semi.toFixed(3),'AU']
  const gas:Fact=[tr('观测波段','Band'),tr('X 射线 · 示意色','X-rays · false color')]
  const model:Fact=[tr('空间深度','Depth'),tr('三维模型示意','Illustrative model')]
  const location:Fact=[tr('星座','Constellation'),tr('人马座','Sagittarius')]
  const telescope:Fact=[tr('观测设备','Observatory'),tr('钱德拉 X 射线天文台','Chandra')]
  const orbit:Fact=[tr('轨道模型','Orbit model'),tr('偏心率约 ','Eccentricity ≈ ')+f2E]
  const channel:Fact=[tr('观测方式','View'),tr('红外 · 示意色','Infrared · false color')]
  const speedA:Field=[tr('主星风速','WN wind'),'≈ '+n(f2A.speed),'km/s']
  const speedB:Field=[tr('伴星风速 · 假设','O wind · assumed'),n(f2B.speed),'km/s']
  switch(id){
    case 'arches':return [tr('拱门星团','Arches Cluster'),tr('年轻星团','Young cluster'),earth,
      [tr('距 WR 104','From WR 104'),'≈ '+n(Math.round(archesCentreLY/100)*100),ly],age,centre,location,
      [tr('观测起点','Entry point'),tr('距中心约 '+archesFrontLY+' 光年',archesFrontLY+' ly from center')],channel]
    case 'archesRim':return [tr('恒星密度','Stellar density'),tr('密度类比','Analogy'),
      [tr('参照半径','Radius'),'4.24',ly],[tr('可容纳恒星','Capacity'),'> 100,000',tr('颗','stars')],
      earth,age,[tr('参照距离','Reference'),tr('太阳至比邻星','Sun to Proxima')],
      [tr('来源','Source'),tr('NASA · 哈勃','NASA · Hubble')],model]
    case 'archesCore':return [tr('星团核心','Cluster core'),tr('大质量恒星','Massive stars'),hot,wolf,age,centre,
      [tr('亮星光谱','Spectra'),tr('O 型与富氢氮序星','O and WNh')],
      [tr('分布','Distribution'),tr('大质量星向中心集中','Mass segregation')],model]
    case 'archesF2':return [tr('食双星','Eclipsing binary'),'F2',period,size,
      [tr('轨道倾角','Inclination'),'≈ 67','°'],[tr('偏心率','Eccentricity'),f2E],
      [tr('主星','Primary'),f2A.spectral],[tr('伴星','Secondary'),f2B.spectral],
      [tr('测量方法','Method'),tr('光谱与测光','Spectra and light curve')]]
    case 'archesOrbit':return [tr('双星公转','Binary orbit'),'F2',period,
      [tr('每圈偏食','Partial eclipses'),2,tr('次','')],
      [tr('模型经过时间','Elapsed time'),'<span class="f2-days"></span>',tr('天','days')],
      [tr('两星中心间距','Separation'),'<span class="f2-range"></span>','AU'],orbit,
      [tr('视角','View'),tr('沿地球视线','From Earth')],
      [tr('模拟光变','Model light curve'),'']]
    case 'archesFront':return [tr('星风碰撞','Colliding winds'),'F2',speedA,speedB,
      [tr('近星点间隙','Min. gap'),'≈ '+n(Math.round((f2Semi*(1-f2E)-radiusA-radiusB)*AU/100000)*100000),'km'],
      [tr('远星点间隙','Max. gap'),'≈ '+n(Math.round((f2Semi*(1+f2E)-radiusA-radiusB)*AU/100000)*100000),'km'],
      [tr('风速口径','Wind speeds'),tr('远离星面的终端速度','Terminal velocities')],
      [tr('间隙估算','Gap estimate'),tr('按平均半径计算','Mean radii')],gas]
    case 'archesHot':return [tr('星团风','Cluster wind'),tr('复合影像','Composite'),hot,wolf,light,age,
      [tr('热源','Heating'),tr('高速星风碰撞','Colliding winds')],gas,telescope]
    case 'archesChorus':return [tr('高温气体','Hot envelope'),tr('示意色','False color'),light,centre,earth,age,
      [tr('蓝色区域','Blue regions'),tr('弥散 X 射线辐射','Diffuse X-rays')],
      [tr('加热机制','Heating'),tr('星风激波','Wind shocks')],telescope]
    case 'archesArcs':return [tr('弧形亮丝','Arched Filaments'),tr('电离气体','Ionized gas'),
      [tr('投影长度','Projected length'),'≈ 52',ly],[tr('投影宽度','Projected width'),'≈ 10',ly],
      hot,wolf,[tr('照明来源','Illumination'),tr('星团的紫外线','Cluster ultraviolet light')],
      [tr('发光物质','Emission'),tr('暖尘与电离气体','Warm dust and ionized gas')],channel]
    case 'archesVista':return [tr('拱门星团','Arches Cluster'),tr('银心附近','Galactic center'),centre,earth,hot,wolf,
      location,[tr('年龄','Age'),tr('约 200 万至 400 万年','About 2–4 million years')],model]
  }
}
