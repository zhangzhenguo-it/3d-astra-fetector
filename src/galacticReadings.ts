import {AU,centreLY,lightYear} from './astrometry.ts'
import {centreLegLY,centreShots,giantAU,rg,surveyRadius} from './galactic.ts'
import {diskRadius,periRG} from './outbound.ts'
import {currents} from './galacticFlows.ts'
import {s2,s301,stellarOrbits} from './galacticOrbits.ts'
import type {Language} from './language.ts'

type Shot=keyof typeof centreShots
export const isCentre=(id:string):id is Shot=>Object.hasOwn(centreShots,id)
type Field=[string,string|number,string?,string?]
type Fact=[string,string]
type Reading=[string,string,Field,Field,Field,Field,Fact,Fact,Fact]
export function centreReading(id:Shot,language:Language,scientific:(v:number)=>string,ratio:(n:number)=>string):Reading{
  const tr=(zh:string,en:string)=>language==='en'?en:zh
  const ly=tr('光年','ly'),years=tr('年','yr'),n=(x:number)=>x.toLocaleString('en-US')
  const near=(x:number)=>'≈ '+n(Number(x.toPrecision(3)))
  const earth:Field=[tr('距地球','From Earth'),near(centreLY),ly]
  const at:Field=[tr('观测点距银心','Survey radius'),surveyRadius,ly]
  const span:Field=[tr('巡天跨度','Survey span'),'> 650',ly]
  const density:Field=[tr('哈勃分辨恒星','Stars resolved'),'> 500,000',tr('颗','')]
  const radius:Field=[tr('半光半径','Half-light radius'),'13.7 ± 1.3',ly]
  const clusterRadius:Field=[tr('核星团半光半径','NSC half-light radius'),radius[1],ly]
  const model:Fact=[tr('空间结构','Geometry'),tr('三维重构示意','Illustrative 3D model')]
  const colour:Fact=[tr('色彩','Palette'),tr('多波段示意色','False color')]
  const infrared:Fact=[tr('观测波段','Band'),tr('红外','Infrared')]
  const plasma:Fact=[tr('成分','Material'),tr('电离气体','Ionized gas')]
  const axes:Field=[tr('主要气流','Main streams'),3,tr('股','')]
  const scale:Field=[tr('中心区半径','Inner region'),'≈ 6.5',ly]
  const bar:Fact=[tr('中央横带','Bar'),tr('两臂在此投影重叠','Overlapping arms')]
  const mass=(s:number):Field=>[tr('质量','Mass'),scientific(Number((s*1.988e30).toPrecision(3))),'kg',ratio(s)]
  const orbit:Field=[tr('S2 公转周期','S2 period'),near(s2.years),years]
  const closest:Field=[tr('S2 近心距','S2 pericenter'),near(s2.a*(1-s2.e)),'AU']
  const schwarz:Field=[tr('史瓦西半径','Schwarzschild radius'),near(2*rg),'km']
  const diameter:Field=[tr('史瓦西直径','Horizon diameter'),near(4*rg),'km']
  const image:Field=[tr('亮环角直径','Ring diameter'),'51.8 ± 2.3','μas']
  const wavelength:Field=[tr('观测波长','Wavelength'),1.3,'mm']
  const ring:Fact=[tr('成像','Imaging'),tr('事件视界望远镜','Event Horizon Telescope')]
  const geometry:Fact=[tr('光线模型','Ray model'),tr('无自旋 · 史瓦西','Schwarzschild')]
  const clock:Fact=[tr('时间','Time'),tr('变速演示','Variable time-lapse')]
  const label=tr('银心','Galactic center')
  const probe:Field=[tr('模型距银心','Model range'),'<span class="centre-radius"></span>','AU']
  const outward:Field=[tr('模型距银心','Model range'),'<span class="centre-radius"></span>',ly]
  const across:Field=[tr('银盘直径','Disk diameter'),near(diskRadius*2),ly]
  const sun:Field=[tr('太阳距银心','Sun to center'),near(centreLY),ly]
  const family:Fact=[tr('类型','Type'),tr('棒旋星系','Barred spiral')]
  switch(id){
    case 'slingshot':return [tr('近心点机动','Powered flyby'),'Sgr A*',probe,
      [tr('模型近心距','Pericenter'),near(periRG*rg/AU),'AU'],mass(4.3e6),
      [tr('模型视界半径','Horizon radius'),scientific(Number((2*rg).toPrecision(3))),'km'],
      [tr('变轨','Maneuver'),tr('近心点顺向点火','Prograde burn')],clock,model]
    case 'escape':return [tr('飞离银心','Leaving the center'),'Astra',probe,closest,clusterRadius,sun,
      [tr('航向','Course'),tr('银盘外','Out of the disk')],clock,model]
    case 'bulge':return [tr('银河系核球','Galactic bulge'),label,outward,
      [tr('核球跨度','Bulge span'),near(13000),ly],sun,across,
      [tr('中心','Center'),'Sgr A*'],colour,model]
    case 'milkyWay':return [tr('银河系','Milky Way'),tr('银盘','Disk'),outward,across,sun,
      [tr('光横越银盘','Light crossing'),near(diskRadius*2),years],family,
      [tr('棒的成分','Bar'),tr('恒星','Stars')],model]
    case 'spiralArms':return [tr('银河系旋臂','Spiral arms'),tr('银河系','Milky Way'),outward,across,sun,
      [tr('主旋臂模型','Major arms'),2,tr('条','')],family,
      [tr('太阳所在处','Sun’s location'),tr('猎户支臂','Orion Spur')],model]
    case 'galactic':return [tr('中央分子区','Central Molecular Zone'),'CMZ',span,at,
      [tr('本段模型航程','Model flight'),near(centreLegLY),ly],earth,
      [tr('巡天项目','Survey'),'ALMA · ACES'],[tr('主要成分','Material'),tr('冷分子气体与尘埃','Cold gas and dust')],model]
    case 'cloudRidge':return [tr('分子云纤维','Molecular filaments'),'ALMA',
      [tr('一氧化硫','SO'),3.019,'mm'],[tr('一氧化硅','SiO'),3.452,'mm'],
      [tr('一硫化碳','CS'),3.06,'mm'],[tr('氰基乙炔','HC₃N'),2.996,'mm'],
      [tr('数值','Values'),tr('分子谱线波长','Line wavelengths')],[tr('结构','Structure'),tr('湍流与致密丝束','Turbulent filaments')],colour]
    case 'cloudNursery':return [tr('恒星诞生区','Stellar nursery'),tr('模型','Model'),span,earth,
      [tr('氢电离能','H ionization'),13.6,'eV'],[tr('氢电离边','H limit'),91.2,'nm'],
      [tr('云核','Core'),tr('自引力坍缩','Gravitational collapse')],
      [tr('亮边','Rims'),tr('受紫外线照射的气体','UV-lit gas')],colour]
    case 'nuclear':return [tr('银心核星团','Nuclear Star Cluster'),'NSC',mass(25e6),radius,earth,density,
      [tr('形状','Shape'),tr('沿银道面扁平分布','Flattened along plane')],infrared,model]
    case 'redGiant':return [tr('红巨星','Red giant'),tr('示意星','Model star'),
      [tr('半径','Radius'),n(Math.round(giantAU*AU/1e6)*1e6),'km',ratio(Math.round(giantAU*AU/695700))],
      [tr('有效温度','Temperature'),'3,500','K'],
      [tr('光度','Luminosity'),scientific(Number((4*Math.PI*(giantAU*AU*1e3)**2*5.670374419e-8*3500**4).toPrecision(3))),'W'],
      [tr('半径换算','For scale'),giantAU,'AU'],
      [tr('表层运动','Surface flow'),tr('对流','Convection')],
      [tr('亮区','Bright cells'),tr('较热的上升气体','Rising hot gas')],[tr('数值','Values'),tr('示意恒星模型','Illustrative star')]]
    case 'youngStars':return [tr('年轻热星','Young hot stars'),'NSC',density,radius,
      [tr('哈勃视场跨度','Mosaic span'),'≈ 50',ly],earth,
      [tr('恒星族群','Population'),tr('蓝白色大质量恒星','Massive hot stars')],
      [tr('强风源','Winds'),tr('沃尔夫–拉叶星','Wolf–Rayet stars')],model]
    case 'minispiral':return [tr('迷你旋臂','Minispiral'),'Sgr A West',axes,scale,earth,
      [tr('视线速度量级','LOS speeds'),'10²','km/s'],plasma,[tr('电离源','Ionization'),tr('恒星紫外线','Stellar UV')],bar]
    case 'westernArc':
    case 'northernArm':
    case 'easternArm':{
      const k=id==='westernArc'?2:id==='northernArm'?0:1
      return [tr(['北臂','东臂','西弧'][k],['Northern Arm','Eastern Arm','Western Arc'][k]),'Sgr A West',
        [tr('拟合半长轴','Fitted axis'),near(currents[k].major.length()),ly],
        [tr('拟合偏心率','Eccentricity'),currents[k].e.toFixed(2)],
        [tr('轨道倾角','Inclination'),[139,122,117][k],'°'],
        [tr('升交点经度','Node'),[64,-42,71][k],'°'],
        [tr('拟合','Orbit fit'),'Zhao et al. · 2009'],
        [tr('方位起点','Node origin'),tr('天球正东','East on sky')],plasma]
    }
    case 'ionBar':return [tr('中央横带','The Bar'),'JWST',axes,scale,earth,
      [tr('韦布研究尺度','Webb study'),near(.1*AU*648000/Math.PI/lightYear),ly],
      [tr('仪器','Instrument'),'MIRI · MRS'],[tr('电离程度','Ionization'),tr('低于北臂','Lower than N. Arm')],bar]
    case 'sStars':return [tr('S 星群','S stars'),label,[tr('核心尺度','Inner scale'),'≈ 0.13',ly],
      [tr('跟踪轨道','Tracked orbits'),stellarOrbits.length,tr('条','')],orbit,closest,
      [tr('主要目标','Key stars'),'S2 · S29 · S38 · S55 · S301'],[tr('仪器','Instrument'),'VLTI · GRAVITY'],clock]
    case 's2Orbit':return [tr('S2 恒星','Star S2'),tr('轨道模型','Orbit model'),
      [tr('距焦点','Radius'),'<span class="s2-range"></span>','AU'],
      [tr('轨道速度','Speed'),'<span class="s2-speed"></span>','km/s'],orbit,
      [tr('偏心率','Eccentricity'),s2.e],[tr('引力红移','Grav. redshift'),'<span class="shift-gravity"></span>'],[tr('近心点进动','Precession'),'≈ 12′ '+tr('每圈','per orbit')],
      [tr('速度曲线','Speed'),'']]
    case 's29Pass':return [tr('S29 恒星','Star S29'),tr('观测','Observed'),
      [tr('近心距','Pericenter'),'≈ 90','AU'],[tr('近心点速度','Speed'),'≈ 8,740','km/s'],
      [tr('近心点年份','Passage'),2021],earth,[tr('观测团队','Source'),'ESO · GRAVITY'],
      [tr('数值','Values'),tr('观测发布约值','Published estimates')],clock]
    case 's301Pass':return [tr('S301 恒星','Star S301'),tr('轨道推演','Projection'),
      [tr('距焦点','Radius'),'<span class="orbit-range"></span>','AU'],
      [tr('轨道速度','Speed'),'<span class="orbit-speed"></span>','km/s'],
      [tr('公转周期','Period'),near(s301.years),years],
      [tr('近心距','Pericenter'),near(s301.a*(1-s301.e)),'AU'],
      [tr('引力红移','Grav. redshift'),'<span class="shift-gravity"></span>'],
      [tr('轨道拟合','Orbit fit'),'GRAVITY+ · 2026'],
      [tr('空间朝向','Orientation'),tr('两组解中的一组','One of two fits')]]
    case 'sagittarius':return [tr('人马座 A*','Sagittarius A*'),tr('黑洞','Black hole'),mass(4.3e6),earth,schwarz,diameter,
      [tr('类型','Type'),tr('超大质量黑洞','Supermassive')],[tr('质量测定','Mass from'),tr('恒星轨道','Stellar orbits')],geometry]
    case 'shadow':return [tr('黑洞阴影','The shadow'),'Sgr A*',schwarz,diameter,
      [tr('临界冲量参数','Critical impact'),near(3*Math.sqrt(3)*rg),'km'],probe,
      [tr('光子球','Photon sphere'),near(3*rg)+' km'],[tr('效应','Effect'),tr('引力透镜与多重像','Lensing and multiple images')],geometry]
    case 'plasma':return [tr('吸积流','Accretion flow'),'Sgr A*',mass(4.3e6),probe,
      [tr('最内稳定圆轨道','Stable orbit limit'),near(6*rg),'km'],
      [tr('光越过一个半径','Light time across Rₛ'),near(2*rg/299792.458),'s'],
      [tr('物质','Material'),tr('稀薄等离子体','Tenuous plasma')],[tr('亮侧','Bright side'),tr('朝向观测者','Approaching')],geometry]
    case 'magnetic':return [tr('磁场耀斑','Magnetic flare'),'JWST',probe,earth,
      [tr('近红外波长','Near IR'),2.1,'μm'],[tr('近红外波长','Near IR'),4.8,'μm'],
      [tr('仪器','Instrument'),'NIRCam'],[tr('可能机制','Possible cause'),tr('磁重联','Magnetic reconnection')],model]
    case 'lightRing':return [tr('银心亮环','Emission ring'),'EHT',image,wavelength,
      [tr('观测年份','Observation'),2017],[tr('首次发布','First image'),2022],ring,
      [tr('观测量','Measurement'),tr('毫米波亮环直径','Emission ring diameter')],colour]
  }
}
