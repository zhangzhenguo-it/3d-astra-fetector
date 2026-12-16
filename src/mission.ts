import type {Language} from './language.ts'
import {chapterTime,duration,flightPlan,orbitStart,screenTime,voyagerStart,lookbackStart} from './voyage.ts'
import {stops,stellarLegs} from './centauri.ts'
import {centralObject,centreChapters,centreCues,revealTime} from './galacticStory.ts'
import {archesChapters,archesCues} from './archesStory.ts'
import {wrChapters,wrCues} from './wr104Story.ts'
import {eagleChapters,eagleCues} from './eagleStory.ts'
import {windSpeed} from './arcturus.ts'
import {smooth} from './math.ts'
export {duration}

export type Chapter={
  start:number, id:string, title:string, english:string, brief:string, observation:string, briefEn:string, observationEn:string
}
type Line=[zh:string,en:string]
type Itinerary=[number,string,string,string,Line,Line][]
const itinerary:Itinerary=[
  [0,'launch','点火升空','Liftoff',
    ['地球 · 海滨发射场','Earth · Coastal launch site'],
    ['Astra 号穿过低空云层，开始向东转弯。','Astra climbs through low clouds and turns east.']],
  [18,'separation','级间分离','Staging',
    ['两侧助推器关机，向外分离。','Both boosters shut down and fall away.'],
    ['上面级接力点火，整流罩即将打开。','The upper stage ignites. The fairing is about to open.']],
  [36,'deployment','释放探测器','Deployment',
    ['末级关机，Astra 号脱离适配器。','The final engine shuts down and Astra slips free.'],
    ['太阳翼锁定，天线开始对准地球。','Arrays lock. The dish turns to Earth.']],
  [49,'earth','环绕地球','Earth orbit',
    ['Astra 号沿近地轨道飞行一周。','Astra makes one circuit of Earth in low orbit.'],
    ['越过晨昏线，城市的灯光在云层下浮现。','Across the night side, city lights shine through the clouds.']],
  [76,'moon','月球','The Moon',
    ['灰色的月海铺展在明亮的高地之间。','Dark lunar plains stretch between bright highlands.'],
    ['月球地平线上方，仍能望见蓝色的地球。','Blue Earth still hangs above the lunar horizon.']],
  [96,'sun','太阳','The Sun',
    ['探测器转向太阳，逐渐靠近日冕。','Astra turns toward the Sun and closes in on its corona.'],
    ['炽热的等离子体沿磁场升起，形成拱形的日珥。','Hot plasma arches along magnetic fields in solar prominences.']],
  [121,'mercury','水星','Mercury',
    ['水星从太阳的强光中显露。','Mercury emerges from the glare of the Sun.'],
    ['密布的撞击坑保留着太阳系早期的痕迹。','Its craters record impacts from the early Solar System.']],
  [140,'venus','金星','Venus',
    ['淡黄色的硫酸云遮住了金星的地表。','Pale clouds of sulfuric acid hide the surface of Venus.'],
    ['高层云带绕行一圈，比金星自转一周快得多。','The upper clouds race around Venus far faster than it spins.']],
  [158,'mars','火星','Mars',
    ['铁的氧化物给火星染上了赤红色。','Iron oxides give Mars its rusty red color.'],
    ['巨大的峡谷横贯赤道附近的高原。','Vast canyons cut across the highlands near the equator.']],
  [178,'belt','小行星带','Asteroid belt',
    ['越过火星轨道，岩石碎片从舷侧掠过。','Beyond Mars, fragments of rock sweep past Astra.'],
    ['残留的岩块记录着行星形成时的碰撞。','These rocks bear the scars of collisions as planets formed.']],
  [194,'vesta','灶神星','Vesta',
    ['Astra 号迎向小行星带里的岩石世界。','Astra closes in on a rocky world in the asteroid belt.'],
    ['猛烈的撞击改变了灶神星南半球的轮廓。','Powerful impacts reshaped Vesta’s southern hemisphere.']],
  [210,'ceres','谷神星','Ceres',
    ['前方是小行星带最大的天体，矮行星谷神星。','Ceres is a dwarf planet, the largest body in the asteroid belt.'],
    ['陨石坑里的亮斑，来自曾经抵达地表的盐水。','Brine once reached the surface, leaving bright salts in craters.']],
  [226,'jupiter','木星','Jupiter',
    ['木卫一从木星前方掠过，影子扫过云带。','Io crosses Jupiter, casting a shadow on the cloud bands.'],
    ['大红斑逆时针旋转，外圈的云比中心转得快。','The Great Red Spot spins counterclockwise, fastest at its rim.']],
  [252,'io','木卫一','Io',
    ['木星的引力反复拉伸木卫一，产生巨大的热量。','Jupiter’s gravity flexes Io, generating intense heat.'],
    ['喷发的火山在地表涂上硫磺的颜色。','Volcanic eruptions paint the surface in shades of sulfur.']],
  [268,'europa','木卫二','Europa',
    ['暗红色的裂纹纵横交错，切开明亮的冰壳。','Dark red fractures crisscross the bright shell of ice.'],
    ['冰层之下，很可能藏着一片咸水海洋。','A saltwater ocean likely lies beneath the ice.']],
  [288,'saturn','土星','Saturn',
    ['无数冰粒在不同的轨道上绕行，构成土星环。','Countless grains of ice orbit Saturn to form its rings.'],
    ['飞抵环面，宽阔的光环收成一条细线。','Seen edge-on, the broad rings narrow to a fine line.']],
  [318,'titan','土卫六','Titan',
    ['浓厚的橙色霾层笼罩着泰坦。','A thick orange haze envelops Titan.'],
    ['在极地，液态甲烷和乙烷汇成湖海。','Liquid methane and ethane fill lakes and seas near the poles.']],
  [335,'enceladus','土卫二','Enceladus',
    ['冰雪覆盖的土卫二，在土星环前升起。','Ice-covered Enceladus rises against Saturn’s rings.'],
    ['水蒸气与冰粒从南极附近的裂缝中喷出。','Water vapor and ice erupt from cracks near the south pole.']],
  [354,'neptune','海王星','Neptune',
    ['Astra 号抵达遥远的蓝色冰巨星。','Astra reaches a distant blue ice giant.'],
    ['高速的风卷动高空的明亮云层。','Powerful winds sweep bright clouds high above Neptune.']],
  [374,'triton','海卫一','Triton',
    ['这颗冰冷的卫星逆着海王星自转的方向公转。','This icy moon orbits against the spin of Neptune.'],
    ['掠过冰原之后，探测器转向天王星。','Past the ice plains, Astra turns toward Uranus.']],
  [390,'uranus','天王星','Uranus',
    ['天王星几乎横躺在公转轨道上。','Uranus spins almost on its side as it orbits the Sun.'],
    ['沿着倾斜的赤道，暗淡而狭窄的环带逐渐显现。','Faint, narrow rings appear around its tilted equator.']],
  [410,'pluto','冥王星','Pluto',
    ['冥王星和它的卫星卡戎一同进入视野。','Pluto and its moon Charon come into view together.'],
    ['心形亮区的西半部是一片广阔的氮冰平原。','A plain of nitrogen ice fills the western half of Pluto’s heart.']],
  [432,'kuiper','柯伊伯带','Kuiper belt',
    ['越过冥王星，四周散布着冰质小天体。','Beyond Pluto lies a scattering of small, icy worlds.'],
    ['阿罗科斯的两个叶瓣，曾是分开的天体。','The two lobes of Arrokoth were once separate bodies.']],
  [453,'heliosphere','日球层边界','Heliopause',
    ['太阳风逐渐减速，星际介质的影响开始增强。','The solar wind slows. Interstellar gas begins to dominate.'],
    ['穿过日球层顶，Astra 号进入星际介质。','Astra crosses the heliopause into the interstellar medium.']],
  [473,'voyager','旅行者 1 号','Voyager 1',
    ['在日球层之外，Astra 号追上了旅行者 1 号。','Beyond the heliopause, Astra catches up to Voyager 1.'],
    ['它带着地球的声音，继续飞向群星。','It carries the sounds of Earth onward to the stars.']],
  [477,'lookback','回望太阳系','Looking back',
    ['Astra 号转过身，最后一次对准太阳。','Astra turns back toward the Sun one last time.'],
    ['在那一点微光附近，有我们出发的地方。','Somewhere near that speck of light is home.']]
]
// The launch and Solar System use the original animation clock. From
// the turn away from the Sun, all chapters use the flight clock directly.
const nextSystem:Itinerary=[
  [stops.crossing,'crossing','飞向南门二','To Alpha Centauri',
    ['太阳渐渐隐入群星，Astra 号转向南门二。','The Sun fades. Astra turns toward Alpha Centauri.'],
    ['即使是光，飞到最近的比邻星也要四年多。','Light takes over four years to reach Proxima.']],
  [stops.proxima,'proxima','比邻星','Proxima Centauri',
    ['南门二 C 是一颗红矮星，也是离太阳最近的恒星。','Alpha Centauri C is a red dwarf, the nearest star to the Sun.'],
    ['一道耀斑突然照亮了探测器的太阳翼。','A flare lights up Astra’s solar arrays.']],
  [stops.proximaD,'proximaD','比邻星 d','Proxima d',
    ['这颗行星只用五天多就能绕比邻星一周。','A year on this planet lasts just over five Earth days.'],
    ['它的引力使比邻星轻微摆动，光谱中留下了线索。','Its gravity tugs on Proxima, shifting the lines in the star’s spectrum.']],
  [stops.proximaB,'proximaB','比邻星 b','Proxima b',
    ['再往外，Astra 号进入比邻星的宜居带。','Farther out, Astra enters Proxima’s habitable zone.'],
    ['这里是否有大气和液态水，仍是未知数。','An atmosphere and liquid water both remain open questions.']],
  [stops.rigil,'rigil','南门二 A','Alpha Centauri A',
    ['越过一万多天文单位，Astra 号抵达双星中较亮的一颗。','After more than 10,000 AU, Astra reaches the brighter star of the pair.'],
    ['它和太阳一样属于 G 型，光度约为太阳的 1.5 倍。','This G-type star shines about 1.5 times as brightly as the Sun.']],
  [stops.toliman,'toliman','南门二 B','Alpha Centauri B',
    ['橙色的伴星逐渐占满视野，它比太阳更小、更冷。','The orange companion fills the view. It is smaller and cooler than the Sun.'],
    ['两颗恒星绕共同的质心运行，近八十年才转一圈。','The pair takes almost 80 years to orbit its common center of mass.']],
  [stops.triad,'triad','南门二三星系统','Alpha Centauri',
    ['镜头拉远，双星的轨道逐渐显现。','The two orbits emerge as the view widens.'],
    ['遥远的比邻星也与双星引力相连。','Gravity binds distant Proxima to the pair.']],
  [stops.outbound,'toBarnard','飞向巴纳德星','To Barnard’s Star',
    ['南门二的三颗恒星在身后渐渐合成一点。','Three stars fade into a single point.'],
    ['从南门二到巴纳德星，光也要走近六年半。','Light takes nearly 6½ years to cross this gap.']],
  [stops.barnard,'barnard','巴纳德星','Barnard’s Star',
    ['这颗暗淡的红矮星，可能已有一百亿岁。','This faint red dwarf may be ten billion years old.'],
    ['它是离太阳最近的单星，约每 142 天自转一周。','The nearest single star to the Sun spins once in about 142 days.']],
  [stops.barnardD,'barnardD','巴纳德星 d','Barnard d',
    ['四颗行星里，d 离母星最近。','The innermost of the four planets is Barnard d.'],
    ['这里的一年，只有地球上的两天多。','A year here lasts just over two Earth days.']],
  [stops.barnardB,'barnardB','巴纳德星 b','Barnard b',
    ['每隔 3.15 天，母星的光谱就重复一次微小的偏移。','A tiny shift in the star’s spectrum repeats every 3.15 days.'],
    ['凭借这道信号，天文学家率先确认了行星 b。','This signal gave astronomers their first confirmed planet here.']],
  [stops.barnardC,'barnardC','巴纳德星 c','Barnard c',
    ['行星 c 牵动母星，留下四颗行星中最强的速度信号。','Of the four planets, Barnard c gives the strongest velocity signal.'],
    ['即使如此，测得的半振幅也只有每秒 45 厘米左右。','Even so, the semi-amplitude is only about 45 centimeters per second.']],
  [stops.barnardE,'barnardE','巴纳德星 e','Barnard e',
    ['四颗行星中，最外侧的 e 留下的信号最微弱。','The outermost planet, Barnard e, leaves the faintest signal.'],
    ['两台光谱仪的观测汇在一起，才确认了它的存在。','It took measurements from two spectrographs to confirm this world.']],
  [stops.quartet,'quartet','巴纳德恒星系统','The Barnard system',
    ['四条轨道都挤在距母星不到 0.04 天文单位的范围内。','All four orbits fit inside 0.04 AU.'],
    ['最外侧的行星绕行一周，最内侧的已绕行近三周。','As the outer planet completes one orbit, the inner one makes nearly three.']],
  [stops.toSirius,'toSirius','飞向天狼星','To Sirius',
    ['四颗行星隐入暮色，巴纳德星缩成一点红光。','Four planets fade. Barnard’s Star shrinks to a red dot.'],
    ['从这里到天狼星，光要走十四年多。','Light takes over 14 years to reach Sirius.']],
  [stops.siriusA,'siriusA','天狼星 A','Sirius A',
    ['从地球看，这是夜空中最亮的恒星。','From Earth, this is the brightest star in the night sky.'],
    ['这颗蓝白色主序星每秒释放的能量约为太阳的 25 倍。','This blue-white main-sequence star radiates nearly 25 times the Sun’s power.']],
  [stops.siriusB,'siriusB','天狼星 B','Sirius B',
    ['这颗白矮星比地球还小，质量却略大于太阳。','This white dwarf is smaller than Earth yet slightly more massive than the Sun.'],
    ['按平均密度算，一立方厘米的物质就有约 2.7 吨。','At its average density, a cubic centimeter has a mass of about 2.7 metric tons.']],
  [stops.siriusPair,'siriusPair','天狼星双星系统','The Sirius binary',
    ['Astra 号越过白矮星，回望这对相伴的恒星。','Beyond the white dwarf, Astra turns to look back at the pair.'],
    ['两颗星沿椭圆轨道绕行，约五十年才转一圈。','The two stars take about fifty years to complete one orbit.']],
  [stops.siriusLookback,'siriusLookback','回望天狼星','Looking back at Sirius',
    ['在模拟的长焦视野里，白矮星移到了主星前方。','In this simulated telescope view, the white dwarf passes in front of Sirius A.'],
    ['白矮星的引力把主星的光弯成了两道弧。','The white dwarf bends light from Sirius A into two arcs.']],
  [stops.toArcturus,'toArcturus','飞向大角星','To Arcturus',
    ['白矮星的微光渐渐隐入主星的光芒。','The white dwarf fades into the glare of its companion.'],
    ['从天狼星到大角星，光也要走四十多年。','Light takes over forty years to travel from Sirius to Arcturus.']],
  [stops.arcturus,'arcturus','大角星','Arcturus',
    ['这颗红巨星的直径约为太阳的 25.4 倍。','This red giant spans about 25.4 times the diameter of the Sun.'],
    ['它的体积约为太阳的 1.6 万倍，质量却与太阳相近。','It fills the volume of 16,000 Suns with little more than the mass of one.']],
  [stops.toBetelgeuse,'toBetelgeuse','飞向参宿四','To Betelgeuse',
    ['恒星风把大角星的物质带入星际空间。','The wind carries matter from Arcturus into interstellar space.'],
    ['从大角星到猎户座的肩头，光也要走约 719 年。','Light takes about 719 years to get from Arcturus to the shoulder of Orion.']],
  [stops.betelgeuse,'betelgeuse','参宿四','Betelgeuse',
    ['猎户座肩头的红光，来自一颗直径约 14 亿公里的红超巨星。','The red light on Orion’s shoulder comes from a supergiant about 1.4 billion km across.'],
    ['刚才的大角星，沿它的直径能排下近 39 颗。','Nearly 39 stars the size of Arcturus would fit across its face.']],
  [stops.betelgeuseCells,'betelgeuseCells','巨型对流泡','Giant convection cells',
    ['从这里望去，连星缘也在起伏。','From here, even the edge of the star heaves.'],
    ['极热的气体从深处升起，在星面上向四周翻卷。','Hot gas wells up from deep within the star and rolls out across the surface.']],
  [stops.betelgeuseBurst,'betelgeuseBurst','星面物质喷发','Surface mass ejection',
    ['2019 年，参宿四南半球涌出一大团炽热的气体。','In 2019 a great mass of hot gas erupted from the southern hemisphere.'],
    ['这段延时模拟把几个月的变化浓缩到眼前。','This time-lapse reconstruction compresses months of activity.']],
  [stops.betelgeuseDust,'betelgeuseDust','星尘凝结','Stardust forms',
    ['沿着喷出的气体向外飞，脚下的星面渐渐冷却。','As Astra follows the gas outward, the patch of surface below it cools.'],
    ['气体在远离星面时膨胀、降温，细小的固体颗粒开始凝结。','The expanding gas cools enough for tiny solid grains to form.']],
  [stops.betelgeuseDimming,'betelgeuseDimming','参宿四大变暗','The Great Dimming',
    ['转向地球所见的角度，尘云挡住了南半球的星光。','From Earth’s line of sight, the cloud blocks light from the southern hemisphere.'],
    ['2020 年 2 月，参宿四暗到肉眼也能看出变化。','By February 2020, the change was obvious to the naked eye.']],
  [stops.betelgeuseReturn,'betelgeuseReturn','重现的星光','The light returns',
    ['尘幕渐渐散开。到了 2020 年 4 月，参宿四已恢复往常的亮度。','The veil thinned. By April 2020, Betelgeuse was back to its usual brightness.'],
    ['星风会把一部分尘埃带向星际空间。','The stellar wind carries some of this dust into interstellar space.']],
  [stops.toCygnus,'toCygnus','飞向天鹅座 X-1','To Cygnus X-1',
    ['参宿四的红光退到身后，Astra 号转向天鹅座。','As the glow of Betelgeuse recedes, Astra turns toward Cygnus.'],
    ['沿这条航线，光也要走约 6,889 年。','Even light takes about 6,889 years to cover this distance.']],
  [stops.cygnus,'cygnus','天鹅座 X-1','Cygnus X-1',
    ['蓝超巨星与一颗恒星级黑洞，绕着共同的质心运行。','A blue supergiant and a stellar black hole circle their common center of mass.'],
    ['两者中心相距约 3,650 万公里，比水星到太阳还近。','Just 36.5 million km separate them. Mercury orbits farther from the Sun.']],
  [stops.hde,'hde','蓝超巨星 HDE 226868','HDE 226868',
    ['这颗蓝超巨星的直径约为参宿四的四十四分之一。','This blue supergiant is about one forty-fourth as wide as Betelgeuse.'],
    ['它的表面温度却有 31,100 K，超过参宿四的八倍。','At 31,100 K, its surface is more than eight times as hot.']],
  [stops.cygnusWind,'cygnusWind','星风汇流','The stellar wind',
    ['恒星的辐射把气体推向太空。','Radiation drives gas away from the star.'],
    ['黑洞的引力让一部分星风改变方向。','The black hole pulls some of the wind off course.']],
  [stops.x1,'x1','黑洞与吸积盘','The accretion disk',
    ['气体绕着黑洞旋转，逐渐失去角动量，向内漂移。','As the gas loses angular momentum, it spirals inward.'],
    ['同一圈气体，朝我们运动的一侧显得格外明亮。','The approaching side of the disk looks brighter as the gas races toward us.']],
  [stops.cygnusLens,'cygnusLens','光子环','The photon ring',
    ['黑洞背面的盘面，沿弯曲的光路映到阴影上下。','Light from the far side of the disk bends above and below the shadow.'],
    ['同一颗星的光沿不同路径抵达，映成多个像。','Light from a single star can reach us along several paths, forming multiple images.']],
  [stops.cygnusJets,'cygnusJets','双极喷流','Bipolar jets',
    ['沿着吸积盘的转轴，两束等离子体向相反方向喷出。','Two jets of plasma stream away from opposite sides of the disk.'],
    ['十八年的射电观测，记录了喷流方向的细微变化。','Radio observations spanning 18 years reveal small changes in the jets’ direction.']],
  [stops.toCassiopeia,'toCassiopeia','飞向仙后座 A','To Cassiopeia A',
    ['蓝超巨星和吸积盘的光，渐渐汇成一点。','The supergiant and the glowing disk recede into a single point of light.'],
    ['从天鹅座 X-1 出发，前方还有约 7,400 光年。','From Cygnus X-1, the crossing spans about 7,400 light-years.']],
  [stops.cassiopeia,'cassiopeia','仙后座 A','Cassiopeia A',
    ['约 350 年前，一颗大质量恒星爆炸的光抵达了地球。','About 350 years ago, light from an exploding star reached Earth.'],
    ['恒星的核心向内坍缩，外层物质被抛向四面八方。','The star’s core collapsed. Its outer layers flew into space.']],
  [stops.casEcho,'casEcho','尘埃中的光回声','A light echo',
    ['把目光移向遗迹后方，那里还有一团尘埃在发光。','Far behind the remnant, another cloud of dust lights up.'],
    ['当年的闪光刚刚抵达这里，加热了一层又一层尘埃。','The original flash has reached these folds of dust, heating each in turn.']],
  [stops.casShock,'casShock','冲击波前沿','The blast wave',
    ['外缘的蓝色细弧，勾勒出冲击波的前沿。','Thin blue arcs trace the leading edge of the blast wave.'],
    ['它每秒向外推进约 5,000 公里。','The shock advances about 5,000 kilometers every second.']],
  [stops.casEjecta,'casEjecta','破碎的抛射物','Shattered ejecta',
    ['亮丝散开，成群的气团正以每秒数千公里的速度飞散。','The filaments resolve into knots racing outward at thousands of kilometers a second.'],
    ['氧、硫、硅、氩和铁，随它们一起飞向星际空间。','They carry oxygen, sulfur, silicon, argon and iron into space.']],
  [stops.casWeb,'casWeb','内腔丝网','The inner web',
    ['穿过这层尘埃，另一张更纤细的网显露出来。','Beyond the dust, a finer web comes into view.'],
    ['这里的富氧气体还没有被反向激波加热。','The reverse shock has yet to heat this oxygen-rich gas.']],
  [stops.neutron,'neutron','仙后座 A 中子星','Cassiopeia A Neutron Star',
    ['这颗年轻的中子星，就是爆炸后留下的恒星核心。','This young neutron star is the surviving core of the star that exploded.'],
    ['从一端到另一端，只有二三十公里。','It measures just 20 to 30 kilometers across.']],
  [stops.neutronCarbon,'neutronCarbon','十厘米的碳大气','A veil of carbon',
    ['在这里，引力把碳大气压缩到约十厘米厚。','Gravity compresses the carbon atmosphere to roughly ten centimeters.'],
    ['穿过这层碳的 X 射线，带着星面温度的信息。','X-rays escaping through the carbon reveal the temperature below.']],
  [stops.neutronLens,'neutronLens','星缘之外','Beyond the limb',
    ['看星缘旁的亮丝。它们来自我们刚刚穿过的遗迹。','The filaments near the limb belong to the same remnant we just crossed.'],
    ['中子星的引力弯曲光路，把远方的星光拉成弧。','Gravity bends the light, stretching distant stars into arcs.']],
  [stops.casReturn,'casReturn','回望爆心','Looking back',
    ['在真空中，光走过这颗星的直径只需约 86 微秒。','In a vacuum, light travels the width of this star in about 86 microseconds.'],
    ['从明亮壳层的一端到另一端，却要十多年。','Crossing the bright shell takes more than a decade.']],
  [stops.toCrab,'toCrab','飞向蟹状星云脉冲星','To the Crab Pulsar',
    ['Astra 号转向金牛座。','Astra turns toward Taurus.'],
    ['下一束脉冲，来自近一万一千光年外。','The next pulse comes from nearly 11,000 light-years away.']],
  [stops.crab,'crab','蟹状星云脉冲星','Crab Pulsar',
    ['你听到的节拍，来自这颗中子星的射电脉冲。','That rhythm comes from the radio pulses of this neutron star.'],
    ['一秒钟里，它已经转了近三十圈。','In one second, it completes almost thirty turns.']],
  [stops.crabSpin,'crabSpin','掠过磁极','Over the magnetic pole',
    ['假如把这颗星放进一座城市，直径只有约二十公里。','This star would fit inside a city. It may be just 20 km across.'],
    ['赤道上的一点，每秒能跑过约一千九百公里。','A point on its equator would travel about 1,900 km every second.']],
  [stops.crabBeam,'crabBeam','灯塔效应','The lighthouse effect',
    ['磁轴倾斜着，绕自转轴画出一个圆锥。','The tilted magnetic axis traces a cone around the spin axis.'],
    ['当辐射束扫过视线，我们就收到一次脉冲。','When a beam sweeps across our line of sight, we receive a pulse.']],
  [stops.crabSignal,'crabSignal','听见脉冲','Listening to the pulses',
    ['射电望远镜记录下一个强峰，紧跟着一个较弱的峰。','A radio telescope picks up a strong peak and a weaker one.'],
    ['把一圈圈的信号叠起来，两个峰就清晰了。','Stacking many rotations brings both peaks into focus.']],
  [stops.crabWind,'crabWind','光柱之外','Beyond the light cylinder',
    ['离自转轴约一千六百公里，刚性共转就要达到光速。','About 1,600 km from the axis, rigid rotation would reach light speed.'],
    ['越过这道界限，带电粒子向外奔流。','Beyond this boundary, charged particles stream outward.']],
  [stops.crabRing,'crabRing','赤道激波','The termination shock',
    ['高速粒子风撞上星云内部的物质，急剧减速。','The fast wind slows abruptly as it meets the surrounding nebula.'],
    ['在赤道附近，激波勾出一圈断续的亮环。','Near the equator, the shock traces a broken ring of light.']],
  [stops.crabWisps,'crabWisps','追逐亮纹','Chasing the wisps',
    ['看内环的边缘，新生的亮纹正一层层向外推移。','Watch the inner ring. New wisps ripple outward from its edge.'],
    ['最快的一些亮纹，能以约一半光速传播。','Some of the fastest wisps travel at about half the speed of light.']],
  [stops.crabJets,'crabJets','两极喷流','Polar jets',
    ['镜头转向自转轴。一列亮结正沿着喷流远去。','Along the spin axis, a train of bright knots moves down the jet.'],
    ['它们穿过周围的粒子风，路径渐渐弯曲。','Their path bends as they travel through the surrounding wind.']],
  [stops.crabSynchrotron,'crabSynchrotron','同步辐射','Synchrotron light',
    ['电子和正电子以接近光速的速度运动。','Electrons and positrons race through the nebula at nearly light speed.'],
    ['磁场使它们的轨迹弯曲，沿途放出同步辐射。','Magnetic fields bend their paths, producing synchrotron light.']],
  [stops.crabFilaments,'crabFilaments','恒星的残骸','Stellar filaments',
    ['这片缠绕的亮丝，曾经是恒星的一部分。','These tangled filaments were once part of a star.'],
    ['爆炸把气体抛向四方，星云至今仍在膨胀。','The explosion flung gas outward. The nebula is still expanding.']],
  [stops.crabGuest,'crabGuest','天关客星','The guest star of 1054',
    ['公元 1054 年，北宋天文学家在天关星附近记下了一颗客星。','In 1054, astronomers in Song China recorded a guest star near Tianguan.'],
    ['它一度亮到白天也能看见。','For a time, it was bright enough to see in daylight.']],
]
function chapter([at,id,title,english,[brief,briefEn],[observation,observationEn]]:Itinerary[number],start=at):Chapter{
  return {start,id,title,english,brief,observation,briefEn,observationEn}
}
export const chapters=[
  ...itinerary.map(item=>chapter(item,Math.round(chapterTime(item[1],item[0])*1000)/1000)),
  ...nextSystem.map(item=>chapter(item)),...eagleChapters,...wrChapters,...archesChapters,
  ...centreChapters
]
export const chapterAt=(time:number)=>{
  let i=0
  while(i<chapters.length-1&&time>=chapters[i+1].start)i++
  return i
}
export const endOf=(i:number)=>chapters[i+1]?.start??duration
// Leave the captions in the observation window, before the navigation view.
export const observationEnd=(i:number)=>{
  const id=chapters[i].id
  const leg=id==='crossing'?stellarLegs[0]:id==='toBarnard'?stellarLegs.find(l=>l.to==='barnard'):
    id==='toSirius'?stellarLegs.find(l=>l.to==='siriusA'):id==='toArcturus'?stellarLegs.find(l=>l.to==='arcturus'):
    id==='toGalactic'?stellarLegs.find(l=>l.to==='galactic'):
    id==='toArches'?stellarLegs.find(l=>l.to==='arches'):
    id==='toWR104'?stellarLegs.find(l=>l.to==='wr104'):
    id==='toEagle'?stellarLegs.find(l=>l.to==='eagle'):
    id==='toCrab'?stellarLegs.find(l=>l.to==='crab'):
    id==='toCassiopeia'?stellarLegs.find(l=>l.to==='cassiopeia'):
    id==='toBetelgeuse'?stellarLegs.find(l=>l.to==='betelgeuse'):
    id==='toCygnus'?stellarLegs.find(l=>l.to==='cygnus'):id==='cygnusWind'?stellarLegs.find(l=>l.to==='x1'):
      flightPlan.find(l=>l.from===(id==='kuiper'?'arrokoth':id))
  return leg?Math.min(endOf(i),leg.start+1):endOf(i)
}
export const two=(n:number)=>String(n).padStart(2,'0')
export function stamp(t:number){
  const sec=Math.max(0,Math.floor(t))
  return two(Math.floor(sec/60))+':'+two(sec%60)
}
// A neutral chapter name keeps the destination private on the opening rail,
// the chapter picker and the seek tooltip until the two probes meet.
const beyond={id:'beyond',title:'日球层外',english:'Beyond the heliopause'}
export function chapterLabel(ch:Chapter,now:number){
  return ch.id==='voyager'&&now<voyagerStart?beyond:ch
}
// The in-shot heading changes within the fourth chapter. The chapter
// picker and rail retain the name of the opening S-star shot.
export function shotHeading(ch:Chapter,time:number){
  return ch.id==='sStars'&&time>=revealTime?centralObject:ch
}
export function chapterTitle(ch:Pick<Chapter,'title'|'english'>,language:Language){
  return language==='en'?ch.english:ch.title
}

export const route:[id:string,zh:string,en:string,thumbnail?:string][]=[
  ['launch','地球','Earth','earth'],['moon','月球','Moon'],['sun','太阳','Sun'],['mercury','水星','Mercury'],
  ['venus','金星','Venus'],['mars','火星','Mars'],['belt','小行星带','Asteroid belt'],['jupiter','木星','Jupiter'],
  ['saturn','土星','Saturn'],['neptune','海王星','Neptune'],['uranus','天王星','Uranus'],['pluto','冥王星','Pluto'],
  ['kuiper','柯伊伯带','Kuiper belt'],['heliosphere','日球层','Heliosphere'],
  ['voyager',beyond.title,'Beyond',beyond.id],['crossing','南门二','α Centauri'],
  ['toBarnard','巴纳德星','Barnard’s Star'],['toSirius','天狼星','Sirius'],['toArcturus','大角星','Arcturus'],
  ['toBetelgeuse','参宿四','Betelgeuse'],['toCygnus','天鹅座 X-1','Cygnus X-1'],['toCassiopeia','仙后座 A','Cassiopeia A'],['toCrab','蟹状星云','Crab Pulsar'],
  ['toEagle','鹰状星云','Eagle Nebula'],['toWR104','WR 104','WR 104'],['toArches','拱门星团','Arches'],['toGalactic','银河系中心','Galactic center']
]
// Keep a single clock for both languages, including every timed launch cue.
type Cue=[start:number,end:number,zh:string,en:string]
export const cueText=(cue:Cue,language:Language)=>language==='en'?cue[3]:cue[2]
// These captions follow the actual burn and deployment events. Leave
// breathing room between lines without replaying the chapter heading.
const [launch,separation,deployment]=chapters
export const launchCues:Cue[]=[
  [0,4.15,launch.brief,launch.briefEn],
  [4.3,5.84,'主发动机点火','Main engine ignition.'],
  [5.9,10.56,'固定臂释放，火箭升空。','The clamps release. Liftoff.'],
  [13.3,17.94,'越过发射塔，海岸线渐渐远去。','The rocket clears the tower. The coast recedes.'],
  [20.4,25.2,'火箭穿过低空云层。','The rocket climbs through low clouds.'],
  [28.2,33.25,'云海在下方铺开，火箭向东转弯。','Clouds stretch out below as the rocket turns east.'],
  [37.8,43.35,'地平线渐渐弯曲，天空由蓝转暗。','The horizon curves. The blue sky darkens.'],
  [screenTime(18),50.45,separation.brief,separation.briefEn],
  [52,55.84,'火箭继续爬升，大气越来越稀薄。','The air thins as the rocket climbs.'],
  [57.43,60.04,'芯一级关机，与上面级分离。','The core stage shuts down and separates.'],
  [screenTime(26.05),64.84,'上面级点火，继续加速。','The upper stage fires, picking up speed.'],
  [screenTime(30.11),71.8,'整流罩分离，探测器露出。','The fairing falls away, revealing Astra.'],
  [screenTime(36),80.18,deployment.brief,deployment.briefEn],
  [80.41,86.38,'太阳翼展开，伸出磁强计探杆。','Solar arrays unfold. The magnetometer boom extends.'],
  [86.63,orbitStart-.07,deployment.observation,deployment.observationEn]
]
const voyager=chapters.find(c=>c.id==='voyager')!
const encounterCues:Cue[]=[
  [0,6.3,voyager.brief,voyager.briefEn],
  [6.3,12.2,'那面白色的天线，依然朝着地球。','The white dish still points back at Earth.'],
  [12.2,17.3,'机身侧面，固定着一张镀金铜唱片。','A gold-plated copper record is mounted on the spacecraft.'],
  [17.3,23.4,'盖上的脉冲星图标出了太阳的位置。','A map of pulsars on the cover marks the Sun’s location.'],
  [23.4,28.8,'透过保护盖，能看到《地球之声》的音槽。','The cover fades, revealing the grooves of The Sounds of Earth.'],
  [28.8,34.6,'海浪、鲸鸣和人类的问候都刻在这里。','They hold the sounds of waves, whales and human greetings.'],
  [34.6,40.7,'2012 年，它率先穿过了日球层顶。','In 2012, Voyager 1 became the first craft to cross the heliopause.'],
  [40.7,lookbackStart-voyagerStart,voyager.observation,voyager.observationEn]
]
export const voyagerCues:Cue[]=encounterCues.map(([lo,hi,zh,en])=>[voyagerStart+lo,voyagerStart+hi,zh,en])

// Space the captions around the flare, low passes and the long, silent
// hold on the triple. Offsets are measured from each chapter's start.
function surveyCues(ch:Chapter):Cue[]{
  const {start,id,brief,briefEn,observation,observationEn}=ch
  const at=(a:number,b:number,zh=observation,en=observationEn):Cue=>[start+a,start+b,zh,en]
  const study=eagleCues.get(id)??wrCues.get(id)??archesCues.get(id)??centreCues.get(id)
  if(study)return study
  const intro=at(0,6.5,brief,briefEn)
  switch(id){
    case 'crossing':return [at(0,3.05,brief,briefEn),at(3.2,6.25)]
    case 'proxima':return [intro,at(11.2,16.6),at(19,25.5,
      '炽热的等离子体沿着磁力线弯成巨大的拱。','Hot plasma traces huge arches along the star’s magnetic field.')]
    case 'proximaD':return [intro,at(8.5,15.4),at(16,21.4,
      '星光映出的岩石与环形山，来自艺术想象。','These ridges and craters are an artist’s interpretation.')]
    case 'proximaB':return [intro,at(8.4,14),at(16.1,22.8,
      '眼前的云层和冰原，只是这个世界的一种可能。','The clouds and ice here are one possible portrait of this world.')]
    case 'rigil':return [intro,at(8.2,15.2),at(16.5,22.5,
      '亮斑之间的暗线，勾勒出翻涌的对流单元。','Dark lanes outline the rising cells of hot gas.')]
    case 'toliman':return [intro,at(10.1,17.5)]
    case 'triad':return [at(0,4.5,brief,briefEn),at(4.8,9.6,
      '全景压缩了星间距离，放大了恒星。','Distances are compressed and the stars enlarged.'),at(9.9,14.5)]
    case 'toBarnard':return [at(0,3.3,brief,briefEn),at(3.5,6.95)]
    case 'barnard':return [intro,at(7.4,14.3),at(16.6,24.1,
      '从地球望去，它每年在星空中移动约 10.4 角秒。','Seen from Earth, it moves about 10.4 arcseconds across the sky each year.')]
    case 'barnardD':return [intro,at(7.5,13.3),at(15.4,22.2,
      '明暗交界处的环形盆地，是对岩质地表的想象。','The ringed basin along the terminator is an imagined rocky landscape.')]
    case 'barnardB':return [intro,at(7.9,14.2),at(15.7,22.4,
      '眼前的火山口和发亮的裂隙，来自艺术想象。','The caldera and glowing fissures are an artist’s interpretation.')]
    case 'barnardC':return [intro,at(7.7,14.4),at(16.1,23.2,
      '这幅假想景观里，风把尘埃卷过层层峡谷。','In this imagined landscape, winds sweep dust over terraced canyons.')]
    case 'barnardE':return [intro,at(7.8,14.4),at(16,23.5,
      '它是否有大气仍是未知数。眼前的极光是一种设想。','An atmosphere is still an open question. The aurora here is imagined.')]
    case 'quartet':return [intro,at(7,13.6),at(14.3,19.8,
      '画面放大了星体，轨道运动经过加速。','The bodies are enlarged and their orbital motion is sped up.')]
    case 'toSirius':return [at(0,3.65,brief,briefEn),at(3.8,7.35)]
    case 'siriusA':return [intro,at(9,16.2),at(18.4,25.8,
      '从星盘边缘望进去，看到的是温度较低的外层。','Near the limb we see cooler gas higher in the atmosphere.'),
      at(31.2,38.6,'在可见光里，伴星的亮度只有它的万分之一左右。','In visible light its companion is about ten thousand times fainter.')]
    case 'siriusB':return [intro,at(8,15.3),at(17.2,24.7,
      '它的表面比主星更热，发光的面积却小得多。','Its surface is hotter than Sirius A’s, yet it covers a tiny fraction of the area.'),
      at(27,35,'光逃离这颗星时，强引力使它的波长变长。','As light climbs away from the white dwarf, gravity stretches its wavelength.')]
    case 'siriusPair':return [intro,at(8.2,14.5)]
    case 'siriusLookback':return [intro,at(8.4,14.2),
      at(14.5,22.5,'视线对准的一刻，两道弧合成了爱因斯坦环。','For a moment the two arcs meet in an Einstein ring.')]
    case 'toArcturus':return [at(0,3.9,brief,briefEn),at(4,8.45),at(8.6,11.95,
      '两颗恒星相距约 41.25 光年。','The two stars are about 41.25 light-years apart.')]
    case 'arcturus':return [intro,at(7.8,15.1),
      at(17.3,24.2,'炽热的气体从深处涌上来，铺成一片片亮区。','Hot gas rises from the depths and spreads into bright cells.'),
      at(25.6,32.4,'气体在表面冷却，沿亮区之间的暗沟下沉。','As the gas cools, it sinks into dark lanes between the cells.'),
      at(35,41.6,'越过明亮的星缘，稀薄的大气仍向外延伸。','A thin atmosphere stretches far beyond the bright limb.'),
      at(42.6,49.6,'气体向外加速，星风最终能达到每秒约 '+windSpeed+' 公里。','The gas accelerates outwards. The wind reaches about '+windSpeed+' km/s.'),
      at(50.7,57.8,'星光微微起伏，其中一种振荡约每 3.3 天重复一次。','The light varies slightly. One oscillation repeats about every 3.3 days.')]
    case 'toCrab':return [intro,at(7.7,14.6)]
    case 'crab':return [intro,at(10.6,19.8),at(24.1,29.5,
      '画面放慢到原速的 1/120。现在，一圈需要约四秒。','At 1/120 speed, a single turn takes about four seconds.'),
      at(30.1,35.5,'亮斑随磁极转过星缘，又从另一侧出现。','The bright caps turn past the limb and come back into view.')]
    case 'crabSpin':return [intro,at(7.7,14.1),at(16.7,23.9,
      '强引力弯曲光路，让星缘背后的亮斑也能进入视野。','Gravity bends light from a bright spot around the far limb.'),
      at(25.5,32.5,'这段近景把一次自转放慢到了约十二秒。','In this close pass, one turn stretches to about twelve seconds.')]
    case 'crabBeam':return [intro,at(8,14.9),at(17,23.6,
      '现在，镜头正对着辐射束扫过的方向。','Now the camera is in the path of the beam.'),
      at(27,34.6,'视线移开，脉冲就会减弱。星体仍在旋转。','As we move out of the beam, the pulse fades. The star keeps turning.')]
    case 'crabSignal':return [intro,at(7.7,14.3),at(16.9,23.2,
      '现在听到的是实测射电轮廓按原周期重复的声音。','The measured radio profile now repeats at the pulsar’s own rate.'),
      at(24.5,31.8,'在高能伽马射线里，也能认出这对峰。','The two peaks also stand out in high-energy gamma rays.')]
    case 'crabWind':return [intro,at(7.6,14.3),at(16.7,24.1,
      '脉冲星不断损失自转能，维持着这股风。','The star feeds the wind as it gradually spins down.')]
    case 'crabRing':return [intro,at(8.4,15.3),at(17.6,24.7,
      '从脉冲星到这圈亮环，光也要走约五个月。','Light takes about five months to travel from the pulsar to the ring.'),
      at(27.6,34.8,'朝我们运动的那一侧，显得更亮。','The side flowing toward us appears brighter.')]
    case 'crabWisps':return [intro,at(8.2,15.3),at(17.1,24.8,
      '哈勃和钱德拉连续观测，拍到了亮纹向外移动的过程。','Hubble and Chandra tracked this motion in a sequence of images.')]
    case 'crabJets':return [intro,at(8.2,15.1),at(18.5,25.8,
      '远处的亮结逐渐散开，新的亮结又从基部涌出。','Distant knots disperse as new ones emerge at the base.'),
      at(29.9,37.4,'另一极也有一束喷流。两束都沿着自转轴延伸。','A second jet extends along the spin axis from the opposite pole.')]
    case 'crabSynchrotron':return [intro,at(7.9,14.8),at(17.2,24.7,
      '这片横跨数光年的辉光，由中心那颗小星供能。','The tiny star at the center powers a glow several light-years across.')]
    case 'crabFilaments':return [intro,at(7.7,14.5),at(17,24.5,
      '向外涌动的粒子风，从内部挤压着这些气体。','The pulsar wind pushes against the filaments from within.'),
      at(26,33.5,'可见光和红外观测，让不同的气体和尘埃显现出来。','Visible and infrared light reveal different strands of gas and dust.')]
    case 'crabGuest':return [intro,at(8.1,14.8),at(17.3,24.7,
      '后来，客星从肉眼可见的天空中消失了。','Eventually the guest star faded from naked-eye view.'),
      at(27.4,35.3,'那场超新星爆炸留下了今天的蟹状星云，以及中心的脉冲星。','That supernova left the Crab Nebula and the pulsar at its heart.')]
    case 'toCassiopeia':return [intro,at(7.6,14.1)]
    case 'cassiopeia':return [intro,at(7.8,14.8),at(16.5,23.2,
      '膨胀的气体撕成无数亮丝，围出一道破碎的壳。','Expanding gas has torn into bright strands that form a broken shell.'),
      at(25,32.6,'眼前的颜色把红外线和 X 射线变成了可见光。','Here, color reveals infrared and X-ray light invisible to our eyes.')]
    case 'casEcho':return [intro,at(7.6,14.8),at(16.2,23.9,
      '掠过褶皱的是光。尘埃还留在原地，慢慢冷却。','Light sweeps across the folds. The dust stays in place and cools.')]
    case 'casShock':return [intro,at(7.9,14.4),at(16.3,23.2,
      '激波追上了恒星生前吹出的气体。','The shock has caught up with gas the star shed before it exploded.'),
      at(25.2,32.1,'受热的尘埃发出红外光，在这里呈现出橙色。','Heated dust radiates infrared light, shown here in orange.')]
    case 'casEjecta':return [intro,at(7.9,14.7),at(16,22.8,
      '反向激波迎上抛射物，从气团上剥离出细长的尾迹。','A reverse shock meets the ejecta and strips long tails from the knots.'),
      at(24.1,30.6,'前方那层多孔的尘埃，被称为“绿色怪物”。','The perforated sheet ahead is known as the Green Monster.'),
      at(32.1,39.1,'这些孔洞可能是高速碎片撞穿薄层后留下的。','Fast fragments may have punched these holes through the sheet.')]
    case 'casWeb':return [intro,at(7.9,14.5),at(16,22.8,
      '丝网深处，一点微光偏离了爆炸中心。','Deep in the web, a point of light lies just off the center of the explosion.'),
      at(24.3,31.6,'1999 年，钱德拉望远镜在第一张科学图像里发现了它。','Chandra spotted it in its first-light image in 1999.')]
    case 'neutron':return [intro,at(7.7,14.7),at(16.2,22.9,
      '这么小的空间里，挤着比太阳还多的物质。','More than the mass of the Sun fits inside this tiny sphere.'),
      at(24.4,31.6,'星面仍有约两百万开尔文，主要发出 X 射线。','At about two million kelvin, the surface radiates mostly in X-rays.')]
    case 'neutronCarbon':return [intro,at(7.7,14.6),at(16.2,23.1,
      '这里放大了细微的热差异。真实的星面至今无法分辨。','This view exaggerates subtle temperature differences. The real surface is unresolved.'),
      at(24.8,32.2,'至今没有测到稳定的脉冲，它的自转周期仍是个谜。','No steady pulse has revealed how fast this star spins.')]
    case 'neutronLens':return [intro,at(7.8,14.7),at(16.6,23.7,
      '连星面背后发出的光，也能绕过星缘抵达镜头。','Light from the far side of the star can reach us over the limb.'),
      at(25.2,32.6,'从远处看，这个模型能同时露出近八成的星面。','From afar, nearly four fifths of the surface are visible at once in this model.'),
      at(34.3,41.5,'光逃离引力场时，波长也会变长。这就是引力红移。','Light escaping the star stretches to longer wavelengths. This is gravitational redshift.')]
    case 'casReturn':return [intro,at(8.2,15.3),at(21.1,28.1,
      '这点微光，曾是整颗恒星的中心。','That speck of light was once the heart of a star.'),
      at(36.3,44.3,'从另一侧回望，爆炸的碎片仍在向外飞散。','From the other side, the debris is still rushing outward.')]
    case 'betelgeuse':return [intro,at(8,15.2),
      at(17.9,25.4,'如果把它放在太阳的位置，火星轨道也会埋进星体。','Put it in place of the Sun and even the orbit of Mars would lie inside the star.'),
      at(27.5,34.4,'就连光，横跨这颗星也要约 76 分钟。','Even light takes about 76 minutes to cross that span.')]
    case 'betelgeuseCells':return [intro,at(8.2,15.7),
      at(18.2,25.7,'一片亮区就可能占去星面很大一块。','A single bright cell can cover a large part of the visible face.'),
      at(28,35.2,'气体失去热量，又沿着暗色的沟壑沉下去。','As it loses heat, the gas sinks back down through dark lanes.')]
    case 'betelgeuseBurst':return [intro,at(8,15.4),
      at(29.6,37.2,'哈勃在紫外光下看到，南半球上空的气体一度格外明亮。','In ultraviolet light, Hubble saw gas flare up above the southern hemisphere.')]
    case 'betelgeuseDust':return [intro,at(9,16.5),
      at(20.3,28.2,'那些逆光显出的暗纹，是越来越浓的尘埃。','The dark threads against the star are growing concentrations of dust.')]
    case 'betelgeuseDimming':return [intro,at(8.8,16.1),
      at(18.6,26.1,'在可见光下，南半球的亮度只剩平时的十分之一左右。','In visible light the southern half shone at about a tenth of its usual brightness.'),
      at(29.4,36.6,'北边仍在发光，勾勒出尘云弯曲的边缘。','Light from the north still picks out the curved edge of the cloud.')]
    case 'betelgeuseReturn':return [intro,at(8.9,16.2),
      at(19,26.1,'有一天，这些微粒也许会成为一颗岩石行星的一部分。','One day, grains like these may become part of a rocky planet.')]
    case 'toBetelgeuse':
    case 'toCygnus':return [at(0,5.8,brief,briefEn),at(6.1,12.8)]
    case 'cygnus':return [intro,at(7.6,14.8),at(16.3,23.5,
      '这对双星每隔约 5.6 天就绕行一周。','The pair completes an orbit every 5.6 days.'),
      at(24.7,31.5,'蓝超巨星的运动和强烈的 X 射线，揭示了首个公认的黑洞。','The star’s motion and intense X-rays revealed the first widely accepted black hole.')]
    case 'hde':return [intro,at(7.8,14.5),at(16.1,22.6,
      '黑洞的潮汐引力把朝向它的星面拉长了。','Tides stretch the side of the star facing the black hole.'),
      at(24,30.4,'在这一侧，表面重力较弱，星光也稍暗。','The pull at the surface is weaker here, and the star shines a little less brightly.'),
      at(32.1,39.2,'越过星缘，可以看到成股的气体从表面涌出。','Beyond the limb, streams of gas rise from the surface.')]
    case 'cygnusWind':return [intro,at(7.6,14),at(15.3,22.1,
      '被俘获的气体携带着角动量，在黑洞周围形成吸积盘。','The captured gas carries angular momentum and settles into a disk.')]
    case 'x1':return [intro,at(7.6,14.3),at(15.5,22.9,
      '越靠近黑洞，绕行越快。湍流把热斑拉成长丝。','Gas orbits faster near the center. Turbulence stretches hot patches into filaments.'),
      at(24.1,30.5,'盘面上方的炽热日冕，让穿过它的光子获得更高的能量。','Above the disk, photons gain energy in the hot corona.'),
      at(32,38.9,'这里的颜色映射了肉眼看不见的高能辐射。','False color brings invisible high-energy radiation into view.')]
    case 'cygnusLens':return [intro,at(7.9,14.4),at(15.7,22.6,
      '蓝超巨星的光也被弯成了弧。','Light from the blue supergiant bends into arcs, too.'),
      at(24,30.9,'有些光绕过黑洞不止一圈，叠出一条极细的亮环。','Some light circles the hole repeatedly, tracing a fine ring.'),
      at(33,40.1,'这是光线追踪模拟。人类尚未直接拍到这颗黑洞的阴影。','This is a simulation. We have yet to image the shadow of Cygnus X-1 directly.')]
    case 'cygnusJets':return [intro,at(9.4,16.1),at(18.3,25.6,
      '一种拟合模型给出的喷流速度，约为光速的 68%。','One fit puts the jets’ speed at about 68% of the speed of light.'),
      at(27.8,34.5,'蓝超巨星吹来的星风，使两束喷流都向外偏转。','Wind from the supergiant bends both jets away from the star.'),
      at(37.5,45.9,'随双星公转，弯曲的喷流可能在远处绕出螺旋。','As the pair orbits, the bent jets may trace spirals far from the binary.')]
    default:return [intro,at(9.5,16.6)]
  }
}

// A chapter has one continuous title, even when its narration has pauses.
// Use film time for both fades so a seek or a rate change cannot replay them.
export const titleTracks=chapters.map((ch,i)=>{
  const {id,start,brief,observation,briefEn,observationEn}=ch
  const close=observationEnd(i),mid=start+.49*(close-start)
  const cues:Cue[]=start<orbitStart?launchCues.filter(([at])=>at>=start&&at<close):
    id==='voyager'?voyagerCues:start>=stops.crossing?surveyCues(ch):[
      [start,Math.min(start+5.3,mid),brief,briefEn],
      [mid,Math.min(mid+5.4,close),observation,observationEn]
    ]
  const end=cues[cues.length-1][1]
  const site=id==='kuiper'?'arrokoth':id==='toBarnard'?'centauri':id
  const arrival=flightPlan.find(l=>l.to===site),departure=flightPlan.find(l=>l.from===site)
  const afterChart=Math.max(start,arrival?.navigation[3]??start)
  const beforeChart=Math.min(end,departure?.navigation[0]??end)
  return {cues,start,end,afterChart,beforeChart}
})
function cueIndex(cues:Cue[],time:number){
  let i=cues.length-1
  while(i>0&&time<cues[i][0])i--
  return i
}
export function caption(time:number,language:Language='zh'){
  const {cues}=titleTracks[chapterAt(time)]
  return cueText(cues[cueIndex(cues,time)],language)
}
export function titleAt(i:number,time:number,data:boolean,instant:boolean){
  const track=titleTracks[i]
  const start=data?track.afterChart:track.start,end=data?track.beforeChart:track.end
  const cue=cueIndex(track.cues,time)
  const [from,to]=track.cues[cue]
  const reveal=revealTime
  // Fade out the S-star heading before the light paths disclose the name.
  const curtain=chapters[i].id!=='sStars'?1:instant?Number(time<reveal-5.5||time>=reveal):
    smooth(reveal-5.1,reveal-5.65,time)+smooth(reveal,reveal+.54,time)
  const title=instant?Number(time>=start&&time<end):smooth(start,start+.54,time)*smooth(end,end-.42,time)
  const line=instant?Number(time>=from&&time<to):
    (cue===0?1:smooth(from,from+.32,time))*(to>=end?1:smooth(to,to-.23,time))
  return {cue,title:title*curtain,line}
}
