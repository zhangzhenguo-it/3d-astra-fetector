import {AU,C} from './astrometry.ts'
import {discMas,redKeys,redRadius} from './betelgeuse.ts'
import type {Language} from './language.ts'

type Detail=Exclude<keyof typeof redKeys,'betelgeuseFlight'|'betelgeuse'|'toCygnus'>
export const isRedDetail=(id:string):id is Detail=>
  id!=='betelgeuse'&&id!=='betelgeuseFlight'&&id!=='toCygnus'&&Object.hasOwn(redKeys,id)
type Field=[string,string|number,string?]
type Fact=[string,string]
type Panel=[string,string,Field,Field,Field,Field,Fact,Fact,Fact]

// Keep the angular diameters in their respective passbands. A radio
// brightness temperature is not the effective temperature of the star.
export function redReading(id:Detail,language:Language):Panel{
  const tr=(zh:string,en:string)=>language==='en'?en:zh
  const mas=tr('毫角秒','mas'),days=tr('天','d')
  if(id==='betelgeuseCells')return [
    tr('巨型对流泡','Convection'),tr('光球层','Photosphere'),
    [tr('星体直径','Stellar diameter'),(2*redRadius/AU).toFixed(2),'AU'],
    [tr('光穿越时间','Light crossing'),(2*redRadius/C/60).toFixed(1),tr('分钟','min')],
    [tr('角直径 · K 波段','Diameter · K band'),discMas,mas],
    [tr('测量误差','Uncertainty'),'± 0.05',mas],
    [tr('干涉仪','Instrument'),'VLTI'],
    [tr('观测时间','Observation'),tr('2019 年 1 月','Jan 2019')],
    [tr('星面起伏','Surface relief'),tr('延时模拟','Time-lapse model')]
  ]
  if(id==='betelgeuseBurst')return [
    tr('物质喷发','Mass ejection'),tr('南半球','Southern hemisphere'),
    [tr('光球外流','Photospheric outflow'),'≈ 6','km/s'],
    [tr('观测年份','Observation year'),2019],
    [tr('镁谱线 · k','Mg II k'),279.6,'nm'],[tr('镁谱线 · h','Mg II h'),280.3,'nm'],
    [tr('紫外增强','UV brightening'),tr('9 月至 11 月','Sep – Nov')],
    [tr('观测仪器','Instrument'),tr('哈勃 · STIS','Hubble · STIS')],
    [tr('喷发形态','Plume shape'),tr('模拟','Illustrative')]
  ]
  if(id==='betelgeuseDust')return [
    tr('外层大气','Outer atmosphere'),tr('射电亮温','Radio brightness'),
    [tr('距星心 2.1 倍半径','At 2.1 stellar radii'),'2,270','K'],
    [tr('距星心 2.6 倍半径','At 2.6 stellar radii'),'2,580','K'],
    [tr('内层距星心约','Inner layer'),(2.1*redRadius/AU).toFixed(1),'AU'],
    [tr('外层距星心约','Outer layer'),(2.6*redRadius/AU).toFixed(1),'AU'],
    [tr('射电望远镜','Radio telescope'),'VLA'],
    [tr('测量对象','Emission'),tr('冷却的气体','Cool gas')],
    [tr('尘粒分布','Dust geometry'),tr('模拟','Illustrative')]
  ]
  if(id==='betelgeuseDimming')return [
    tr('大变暗','Great Dimming'),tr('可见光','Visible light'),
    [tr('极小期视星等','V at minimum'),1.614,'mag'],
    [tr('南部相对亮度','South vs. usual'),'≈ 10','%'],
    [tr('成像波长','Image wavelength'),644.9,'nm'],
    [tr('角直径 · K 波段','Diameter · K band'),42.11,mas],
    [tr('亮度最低','Minimum'),tr('2020 年 2 月','Feb 2020')],
    [tr('成像仪器','Imager'),'VLT · SPHERE'],
    [tr('遮蔽区域','Obscured area'),tr('南半球','Southern half')]
  ]
  return [
    tr('星光恢复','Recovery'),tr('变星','Variable star'),
    [tr('原有主要周期','Pre-event cycle'),'≈ 400',days],
    [tr('长次周期','Long cycle'),'≈ 2,100',days],
    [tr('平常最亮约','Typical bright V'),0.1,'mag'],
    [tr('平常最暗约','Typical faint V'),'1.0','mag'],
    [tr('亮度恢复','Recovery'),tr('2020 年 4 月','Apr 2020')],
    [tr('变光类型','Variability'),tr('半规则','Semiregular')],
    [tr('抛出物','Ejecta'),tr('气体与尘埃','Gas and dust')]
  ]
}
