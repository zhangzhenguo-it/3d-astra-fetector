# Astra 影像与声音

这是一次虚构的单探测器飞行。航图采用 2026 年 12 月 13 日 00:00 TDB 的太阳系几何位置。镜头压缩了飞行时间，近掠构图和碎屑密度经过艺术编排。日球层边界采用伪彩色可视化。部分卫星和矮行星的观测数据只覆盖一侧，镜头优先展示测绘清晰的区域。所有媒体随作品保存在本地，以下链接仅用于查阅来源。

## 天文素材

- [Solar System Scope — Solar Textures](https://www.solarsystemscope.com/textures/) 提供地球白昼、夜间、云层与镜面反射，太阳、水星、金星大气、火星、土星及环、天王星和海王星纹理。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。项目对原始纹理进行转码、尺寸调整、重采样、色彩变换、着色和动态光照处理。
- [NASA SVS — Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) 提供银河和恒星背景。NASA/Goddard Space Flight Center Scientific Visualization Studio。取银河坐标 8K EXR 图的辐亮度数据混合、映射并压缩。
- [NASA SVS — CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) 提供 LRO / LROC 地表和 LOLA 高程，Ernie Wright，NASA/Goddard Space Flight Center Scientific Visualization Studio。高程数据按每度 64 个样本读取，计算东西、南北方向的坡度，保存为切线空间法线及高程。
- [NASA Planetary Data System — MGS MOLA MEGDR](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html) 提供火星地形。采用 32 像素/度的全球高程产品 `megt90n000fb.img`，来源为 Mars Global Surveyor 的 Mars Orbiter Laser Altimeter。
- [USGS Astrogeology — Mercury MESSENGER Global DEM 665m](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m) 提供水星地形。采用 MESSENGER 的 Mercury Dual Imaging System 全球数字高程模型第二版。火星和水星的测绘栅格都经过经度对齐、重采样和坡度计算，近掠时放大了部分地形起伏。气态行星的细小风带、日珥、木卫一喷发及土卫二的冰雾均为程序化表现。
- [卡西尼号木星全球云图 PIA07782](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/) 由 NASA/JPL/Space Science Institute 提供。原始栅格为 2000 年 12 月的圆柱投影。去掉重复边界，经纬度对应到扁球体，并在着色器中重建光照与云带的局部对比度。
- 大红斑近景采用 NASA/JPL-Caltech/SwRI/MSSS 的 [JunoCam 第七次近木飞行数据](https://planetarydata.jpl.nasa.gov/img/data/juno/JNOJNC_0005/DATA/RDR/JUPITER/ORBIT_07/)，产品为 2017 年 7 月 11 日的 JNCR_2017192_07C00059_V01 至 07C00062_V01。依据 [NAIF 轨迹和姿态](https://naif.jpl.nasa.gov/pub/naif/JUNO/kernels/)和[相机模型](https://naif.jpl.nasa.gov/pub/naif/JUNO/kernels/ik/juno_junocam_v03.ti)把各滤色片的窄条扫描投到木星扁球上。红蓝波段的比值控制红色分布，多尺度亮度差异控制云团和高层薄云。云层高度、明暗与小尺度细节是渲染模型的结果。
- 西侧尾流参考[朱诺号 PIA23606](https://science.nasa.gov/photojournal/the-great-red-spot/)，数据来自 NASA/JPL-Caltech/SwRI/MSSS，原图由 Kevin M. Gill 处理，© [CC BY](https://creativecommons.org/licenses/by/4.0/)。采用 2019 年 2 月的两张 JunoCam 观测合成图，校正明暗和色彩，按涡旋位置与前两组不同时期的资料融合。
- [哈勃的大红斑风速观测](https://science.nasa.gov/asset/hubble/winds-in-jupiters-great-red-spot/)为外快内慢的逆时针环流提供了依据。片中用随纬度换向的急流、椭圆环流和次级涡旋模拟云层运动，按电影时间加速。云团的逐帧位置和木卫一凌日均为模拟。
- [Jupiter Global Map (2019)](https://science.nasa.gov/asset/hubble/jupiter-global-map-2019/) 早期版本和木星缩略图采用 Hubble OPAL 全球地图。NASA, ESA, A. Simon (Goddard Space Flight Center), and M. H. Wong (University of California, Berkeley)。未观测极区做渐变处理。
- [灶神星](https://science.nasa.gov/resource/vesta-3d-model/)、[谷神星](https://science.nasa.gov/resource/ceres-3d-model/)、[木卫一](https://science.nasa.gov/resource/io-3d-model/)、[木卫二](https://science.nasa.gov/resource/europa-3d-model/)、[土卫六](https://science.nasa.gov/resource/titan-3d-model/)、[土卫二](https://science.nasa.gov/resource/enceladus-3d-model/)、[海卫一](https://science.nasa.gov/resource/triton-3d-model/)、[冥王星](https://science.nasa.gov/resource/pluto-3d-model/)、[卡戎](https://science.nasa.gov/resource/charon-3d-model/)和[阿罗科斯](https://science.nasa.gov/resource/arrokoth-3d-model/)采用 NASA Science 提供的三维资料。重编码了材质贴图，为灶神星和阿罗科斯另提取并量化了几何和纹理坐标。轨道缩略图使用这些素材在本项目中重新渲染。
- 天文背景参考 NASA 的[太阳系概览](https://science.nasa.gov/solar-system/solar-system-facts/)、[行星](https://science.nasa.gov/solar-system/planets/)、[卫星](https://science.nasa.gov/asset/webb/moons-active-worlds/)、[阿罗科斯](https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/facts/)与[日球层的组成](https://science.nasa.gov/learn/heat/resource/components-of-the-heliosphere/)。
- 本作品独立制作，引用观测资料不代表相关机构对本作品的认可。

## 回望太阳系

全景与近掠镜头共用上列测绘和影像资料。地球分开采样白昼、城市灯光、水面与云层。木星使用卡西尼号全球云图和朱诺号大红斑资料，土星环的透明度变化取自环带纹理。灶神星和阿罗科斯沿用不规则三维网格。一次显示多颗天体时，按画面中的大小降低各自纹理的分辨率。

日冕、日珥和黄道光由程序模拟。主带与外侧的冰质碎屑按空间分布生成，亮度、数量和尺度均有夸张。薄弧线标示各颗行星的轨道，颜色用于区分远近。

## 南门二

比邻星和南门二 A、B 的光球、星斑、对流与星冕由程序模拟。沿磁场上升的等离子体由多束三维弧线组成。比邻星耀斑发生的时刻与形态为镜头设计。选章菜单中的恒星小图使用调色后的太阳缩略图。

比邻星 d 和 b 没有已测绘的地表。两份 4096 × 2048 高度场与选章缩略图均由 `scripts/assets/proxima.cpp` 生成。渲染器以高度场塑造地形，用红矮星的方向计算明暗。d 的岩石和撞击坑、b 的冰层、云和大气均为艺术想象。测量值及轨道来源收录在航程和天体观测说明中。

## 巴纳德星

光球、米粒组织、星斑、星冕与磁拱由实时程序生成。四颗行星的地貌为艺术设想。`scripts/assets/barnard.cpp` 生成四张 4096 × 2048 的地形图和选章图标。不同通道保存高度、地质区域和表面特征。光照、阴影与地形起伏在浏览器里计算。d 的盆地受低角度光照，b 的熔岩沿火山裂隙流动，c 的独立尘云层在峡谷投下阴影，e 的夜侧由三层沿磁场延伸的极光幕照亮。

第三乐章见 `scripts/assets/barnard-score.hpp`。四颗行星各有一段短旋律，全景时按公转周期的比例重复出现。提示音仍由网页在读数出现时单独播放。

## 天狼星

两颗星分别在旋转的三维球面上实时着色。A 的光球有随时间移动的亮斑、暗纹和蓝白色的薄边。B 的氢大气更平滑，星缘更窄。色彩、表面纹理、流动和自转速度均为艺术表现。长焦回望时，弯曲的光线与近景共用同一个 A 星表面。观测值与视角假设见航程和观测说明。

《Earthlight》第四乐章写在 `scripts/assets/sirius-score.hpp`。星际巡航中响起的四个音，抵达 A 时交给铜管，抵达 B 时转到更高的音区。回望时，左右两个声部逐渐靠拢到同一音高，再相互交错。

## 旅行者 1 号与金色唱片

- 探测器依据 NASA 的[结构介绍](https://science.nasa.gov/mission/voyager/spacecraft/)、[外形尺寸](https://science.nasa.gov/mission/voyager/frequently-asked-questions/)、[安装照片 PIA21740](https://science.nasa.gov/photojournal/voyager-installing-the-golden-record/)和 [NASA VTAD 三维模型](https://science.nasa.gov/resource/voyager-3d-model/)作参考，在项目中重新构建。十面设备舱、直径约 3.7 米的碟形天线、三组热电发生器和科学仪器平台分别建模。紧固件、布线、隔热材料、色泽与照明经过艺术处理。
- 实物的[磁强计伸展臂](https://pds.nasa.gov/data/vg1-j-pos-6-summ-s3coords-v1.1/vg_1501/document/mag/maginst.htm)约长 13 米。远离机身有助于减少探测器自身的磁场干扰。[两根等离子体波天线](https://pds.nasa.gov/data/vg1-j-spice-6-spk-v2.0/vg_1501/document/pws/pwsinst.htm)各长约 10 米。为方便两艘探测器同框，模型的桁架和两根细天线采用实长的 60%，分别约 7.8 米和 6 米。两只低场磁强计仍位于伸展臂约 57% 处和末端。数据栏注明实物长度。
- 保护盖与唱片正面的纹理取自 NASA/JPL 的[金色唱片保护盖资料](https://science.nasa.gov/mission/voyager/golden-record-cover/)。原始照片分别为 [Voyager Record Cover](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-record-cover-446eb9.jpg) 和 [Voyager Gold Record](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-gold-record-display.jpg)。两张照片各自配准在独立的三维表面上，金属刻纹、音槽和反光随镜头重新着色。盖面短暂变透明用于展示内部结构，飞行中的唱片保持封装。
- [唱片实物](https://science.nasa.gov/photojournal/voyagers-special-cargo-the-golden-record/)标称直径 12 英寸，换算为 30.48 厘米。唱片基材、保护盖和收录内容参考 [NASA 制作记录](https://science.nasa.gov/mission/voyager/making-of-the-golden-record/)、[唱片内容](https://science.nasa.gov/mission/voyager/golden-record-contents/)及[旅行者 1 号任务档案](https://science.nasa.gov/mission/voyager/voyager-1/)。特写段的原创键盘声每 3.6 秒重复一次节拍，对应封面刻出的播放周期。

## 星历与航线

[航程数据说明](navigation.md)列出各段距离和计算方法。参考 NASA/JPL NAIF 的 [DE440s 行星星历](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/)、[卫星星历](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/)、[小行星星历](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/asteroids/)及 [New Horizons SPICE 资料](https://naif.jpl.nasa.gov/pub/naif/pds/data/nh-j_p_ss-spice-6-v1.0/nhsp_1000/data/spk/)。光速、天文单位与引力参数取自 [JPL 天体动力学参数](https://ssd.jpl.nasa.gov/astro_par.html)。网页内只保留所选时刻的坐标与速度，离线播放无需调用外部服务。

## 发射场海岸远景

使用内置 imagegen 工具生成，最终本地路径为 `public/media/dawn.jpg`。远景是天空与远海的静态环境底图。运载火箭、Astra 号、塔架、分离结构、火焰和烟雾均由引擎独立生成并在三维空间中运动。

### 生成提示词原文

Use case: photorealistic-natural. Generate a very wide 2.3:1 cinematic background plate, ideally 3840 x 1664, for a 3D rocket launch scene. It is a real IMAX shot at dawn, from a camera mounted 40 metres above the coastal wetlands facing out across a sprawling subtropical Atlantic launch site toward distant sea. The sky is the subject, filling the top 76% of the picture. Thin dark distant horizontal low coastline at 76 percent of the image height. Bottom quarter shows very distant coastal wetlands in shadow, access roads, tidal inlets reflecting sunrise, a few faraway low industrial buildings and pinprick golden lights. Expansive atmospheric depth. Rich velvety storm blue sky up top gradually changing to pale blue and saturated amber apricot along the horizon, a few breathtaking banks of large scattered photoreal cumulonimbus clouds above the sea flanking both sides of the scene, beautiful natural textures and rippling thin cirrus streaks. Dramatic shafts of golden sunlight raking the low clouds from a brilliant sun peeking through a narrow cloud gap on the LEFT at x=24%, y=63%, luminous silver linings. Space in the central sky. Photographic realism, subtle anamorphic film look, high dynamic range, fine crisp detail. The ambience is still and majestic, minutes before liftoff. This is only the distant landscape and sky. NO foreground objects, NO rocket, no launch pad or launch tower, no vehicles, no people, no explosions, no fire, no streaks, no space objects, no text of any kind, no UI, no letterbox bars.

## 配乐和声音

《Earthlight》为这次飞行专门编写。通过 `scripts/assets/score.cpp` 的合成器生成弦乐织体、低音、键盘和金属泛音，四音动机在环绕地球、飞掠土星和航程末段多次出现。南门二段的乐谱见 `scripts/assets/centauri-score.hpp`，三颗恒星的旋律在全景中汇合。倒计时、点火、分离和仪器展开等音效也由程序合成。

唱片特写选用 NASA / JPL 1977 年[金色唱片的 55 种问候](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/)中的十段原声。录音取自 [Voyager Golden Record – Greetings In 55 Languages](https://commons.wikimedia.org/wiki/File:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3)，该归档页标为美国公有领域作品。语种参照[分段时间表](https://commons.wikimedia.org/wiki/TimedText:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3.en.srt)核对。未选用唱片中的音乐。

12:09.50 至 12:34.63 依次响起韩语、德语、印地语、西班牙语、法语、普通话、英语、日语、俄语和葡萄牙语。保留说话速度和音高，重新安排顺序和句间停顿。原录音的剪辑点和片内时间见 `src/greetings.ts`。镜头靠近时，混音逐渐提高人声清晰度，减弱混响。镜头退远时，声音渐轻，余响散向两侧。这是电影配音，飞行中的唱片保持密封。

观测提示音由 `src/sound.ts` 通过 Web Audio 合成。两个音沿用倒计时的音高，持续约 0.3 秒。每组观测数据首次出现时播放一次，音量随播放器调节。按 D 隐藏观测数据后，提示音也会关闭，配乐和问候声照常播放。

## 软件与字体

Three.js 采用 MIT 许可。Manrope、IBM Plex Mono 与 Noto Sans SC 字体依据 SIL Open Font License 使用，中文字体已按片内文字子集化。完整许可证见 public/credits 目录及离线播放器的“关于任务与影像来源”。

## 大角星的光球和星风

大角星使用程序生成的三维对流场。几何起伏、亮区和暗沟随时间共同演化。镜头沿视线累积外层气体的光，逐束绘制从星缘逸出的星风。配乐《Earthlight》第五乐章从天狼星尾声接入，持续的低音随模拟振荡周期起伏。数据依据见[观测说明](observations.md)。

## 参宿四的星面与尘幕

[星面](../src/shaders/betelgeuse.frag.glsl)与[轮廓](../src/shaders/betelgeuse.vert.glsl)取样同一个随时间演变的三维对流场。镜头贴近时，视线会越过隆起的气泡。喷发由[细束](../src/betelgeuseGas.ts)和[沿视线积分的气体](../src/shaders/redPlume.frag.glsl)共同构成。气团升高、展开、冷却，尘埃的消光逐渐增强。转到地球方向后，前方的尘云遮住南半球。形态与运动是根据[观测资料](observations.md#参宿四)创作的延时模拟。

《Earthlight》[第六乐章](../scripts/assets/betelgeuse-score.hpp)用左右两组不同节奏的键盘声表现翻涌的对流泡。铜管在喷发时合流。大变暗时，高声部逐渐退去，复明后四音动机重新展开。喷发和最暗时刻由[同一组参数](../src/betelgeuse.ts)控制画面与配乐。

## 天鹅座 X-1

蓝超巨星的几何、星风和喷流均由程序生成。盘面、伴星和背景星的多重像来自同一套光线积分。近景用伪彩色呈现高能辐射，喷流远景依据射电观测模型创作。详见[观测说明](observations.md)。《Earthlight》第七乐章中，两个声部随双星绕行在左右声道交错，内盘的复节奏在光子环前逐渐让位给泛音。

## 仙后座 A 的三维遗迹

[钱德拉团队发布的 2023 年三维模型](https://chandra.si.edu/photo/2025/3dmodels/more.html#model23)提供破碎壳层的整体形状。原模型由 Salvatore Orlando（INAF 巴勒莫天文台）制作，NASA/CXC/SAO 的 A. Jubett 和 N. Wolk 将它制成可供三维打印的版本。片中使用该版本的 GLB 文件。

两幅韦布红外合成图提供亮丝的分布和走向。

- [MIRI 中红外影像](https://science.nasa.gov/asset/webb/cassiopeia-a-miri-image/)由 NASA、ESA、CSA、Danny Milisavljevic、Tea Temim 和 Ilse De Looze 提供，Joseph DePasquale（STScI）处理。
- [NIRCam 近红外影像](https://science.nasa.gov/asset/webb/cassiopeia-a-nircam-image/)由 NASA、ESA、CSA、STScI、Danny Milisavljevic、Ilse De Looze 和 Tea Temim 提供，Alyssa Pagan（STScI）处理。

制作时将两幅影像对齐，按发光强度分布采样，再用三维模型前后两侧的起伏估计深度。离线文件保存 178,100 个带方向、颜色和尺度的样本。每个气团的深度、速度和色彩都有模拟成分，不能用这些颜色直接测元素丰度。激波、气团尾迹、带孔薄层和内腔的丝网在三维空间中分别演化。远处尘埃的光回声按闪光走过的路程绘制。

中子星附近的镜头从探测器一侧追踪光线。落在星面上的光线显示模拟的热辐射，掠过星缘的光线则追溯到周围的遗迹和星空。两颗用于演示光线弯曲的背景星及其对齐时机由镜头设计决定。真实的中子星在观测中仍是一个光点。详见[观测说明](observations.md)。

《Earthlight》第八乐章《回声》在尘埃、内腔和星缘三次引入同一组五个音。最后一次，第二声部按模型中引力红移的频率比降调。旋律与节奏由作曲设定，不代表中子星发出的脉冲。

## 蟹状星云与脉冲声

[哈勃 2024 年可见光影像](https://science.nasa.gov/asset/hubble/crab-nebula-2024/)提供氧、硫等气体的亮丝和细节。影像来自 NASA、ESA、STScI 和 William Blair（JHU）。[韦布 NIRCam 与 MIRI 红外影像](https://science.nasa.gov/asset/webb/crab-nebula-nircam-and-miri-image/)补充尘埃脊和内部的同步辐射，来自 NASA、ESA、CSA、STScI 和 Tea Temim（普林斯顿大学）。两幅影像均由 STScI 的 Joseph DePasquale 处理。

[钱德拉 X 射线三维模型](https://science.nasa.gov/3d-resources/crab-nebula/)由 NASA 的 Francis J. Summers 和 Robert L. Hurt 制作。程序沿环面法线切取两侧喷流的截面，估算弯曲轴线和宽度，再沿各自的轴线模拟向外传播的亮结和细丝。[多波段三维可视化说明](https://science.nasa.gov/missions/hubble/nasas-great-observatories-help-astronomers-build-a-3d-visualization-of-an-exploded-star/)介绍了各个波段呈现的结构。

制作程序先对齐可见光和红外影像，再依据亮度梯度提取 119,000 个可见光样本和 101,000 个红外样本。每个样本保存三维位置、长轴、尺度、朝向和发光颜色。模拟的前后两层各有起伏，靠近脉冲星时还能看到后方气体经引力偏折形成的像。亮丝的深度、磁场、扰动及曝光均有艺术处理。投影和时序参考观测，不能据此测量单个气团的真实深度或速度。

### 从望远镜到耳机

[费米大面积望远镜第三版伽马射线脉冲星表](https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/)发布了 PSR J0534+2200 的相位轮廓。配套 FITS 文件的 RADIO_PROFILE 表标明 JBO（焦德雷尔班克天文台）和 1,400 MHz。播放器取一个周期的 256 个射电采样和 400 个高于 100 MeV 的伽马射线采样，分别扣除基线、按峰值归一化，保留两个波段的相对相位。曲线可比较峰形和位置，不能直接比较两个波段的能量。

《Earthlight》第九乐章《天关》在 49:54 至 50:12、50:21 至 50:31 和 52:33 至 52:44 留出空间，让射电轮廓按约 33.65 毫秒的周期重复。听到的是多次自转叠加后的平均脉冲轮廓的声化。它保留了观测到的主峰和副峰，无法还原每一发脉冲的变化。慢镜中，合成音按镜头与磁轴对齐的时刻响起。选择 1× 速度可听到设计的节律。静音会同时关闭配乐和信号。

### 重新生成这部分素材

普通构建直接使用项目中的成品。重建时，在项目的 Node.js 环境下准备 FFmpeg，把以下原始资料放到 `.work/raw/`，或用 `RAW_DIR` 指定目录。

- 上述哈勃的 3864 × 3864 像素 JPEG 保存为 `HST-full.jpg`，韦布的 10509 × 9151 像素 PNG 保存为 `JWST.png`。
- 上述 NASA 模型的原始 `Crab Nebula.glb` 保存为 `NASA.glb`。
- 从 3PC 的 `3PC_ProfileData_20250718.tgz` 中取 `3PC_ProfileData/J0534+2200_3PC_data.asc`，保存为 `Crab.asc`。

运行 `node scripts/assets/crab.mjs` 生成 `public/media/crab.bin` 和 `src/crabData.ts`。随后运行 `sh scripts/assets/score.sh` 重新生成整轨配乐，需要 C++17 编译器。播放器使用内嵌资料，播放时无需访问上述网站。

## 鹰状星云与创生之柱

- [NASA / STScI · Pillars of Creation Model for 3D Printing](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) — Leah Hustak and Ralf Crawford (STScI). [All Four Pillars (Positioning Reference)](https://assets.science.nasa.gov/content/dam/science/missions/webb/outreach/migrated/2024/STScI-01HZ7N38N8CXJGNQCCJMPSET2P.tif/jcr:content/renditions/All%20Four%20Pillars%20%28Positioning%20Reference%29.stl) → `pillars.stl`.
- [ESO · Eagle Nebula, Wide Field Imager, eso0926a](https://www.eso.org/public/images/eso0926a/) — ESO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [ESO terms](https://www.eso.org/public/outreach/copyright/). [4000 × 4000](https://cdn.eso.org/images/publicationjpg/eso0926a.jpg) → `wfi.jpg`.
- [ESA/Hubble · heic1501a](https://esahubble.org/images/heic1501a/) — NASA, ESA/Hubble and the Hubble Heritage Team. [3835 × 4000](https://cdn.esahubble.org/archives/images/publicationjpg/heic1501a.jpg) → `hst.jpg`.
- [ESA/Webb · weic2216a](https://esawebb.org/images/weic2216a/) — NASA, ESA, CSA, STScI. Image processing by Joseph DePasquale, Anton M. Koekemoer and Alyssa Pagan (STScI). [1200 × 1200](https://cdn.esawebb.org/archives/images/large/weic2216a.jpg) → `nir.jpg`.

[重建脚本](../scripts/assets/eagle.mjs)先校验四份原始文件的 SHA-256。[体素化程序](../scripts/assets/pillars.cpp)读取 NASA / STScI 定位模型的 737,170 个三角面，把四片云的相对位置保存在 208 × 320 × 384 的三维网格中。两个通道分别记录带正负号的表面距离和来自 NGC 6611 方向的光照。

[外围分子云模型](../scripts/assets/molecular-cloud.hpp)另用 176 × 160 × 192 的网格延伸柱脚，加入受遮蔽的气体、分支和尘幕。这一层的深度与形态由项目模拟。渲染时，光线依次穿过稀薄气体和致密云柱，沿途累积吸收、散射与发光。5,099 束光致蒸发流从受照的山脊伸出，向星团方向弯曲。

[光学数据处理程序](../scripts/assets/eagle-fields.cpp)抑制恒星亮点，从 ESO 广角图和哈勃近景中各提取一组 2,048 × 2,048 的四通道数据。广角数据提供发光区与暗尘带的相对分布，哈勃数据约束正面山脊的明暗、色差和褶皱。侧面与背面的光影由三维密度和入射光计算。画面使用艺术配色，各通道仅表示相对强弱。

光点取自 ESO 广角图的 11,940 个亮峰、韦布近红外图的 11,200 个亮峰和哈勃图的 1,019 个亮峰，另补入 10 个星团亮核。合计 24,169 个渲染光点，其中可能有重复源，不能用来统计恒星数量。沿视线的距离、色温、星风空腔和细部流动均含有模拟成分。

手动重建时将上述四份文件按所列名称放在 `.work/m16/`，在项目根目录按项目的 fnm 设置选好 Node.js 版本后运行 `node scripts/assets/eagle.mjs`。可用 `RAW_DIR` 指定原始资料和中间文件目录，`OUTPUT_DIR` 指定已有输出目录。需要 C++17 编译器和 FFmpeg。`public/media/eagle.bin` 保存两组三维网格、湍流、气流和光点，`public/media/eagle-light.bin` 保存两组光学数据。普通构建直接读取这两个文件，离线播放无需原始资料或网络。

从 65:36 开始，镜头从一颗原恒星向外拉，沿中央柱内的十条尘带逐渐显出[周围的星群](../src/eagleFactory.ts)。程序在三维云柱内部模拟了另外 166 个原恒星系统，按视线穿过的尘埃计算遮挡。每个[吸积盘](../src/shaders/embryos.frag.glsl)都有自己的倾角、转速和尘埃包层。29 个较大的盘可见[气流从尘带卷入](../src/shaders/youngInfall.vert.glsl)，12 个系统有[短喷流](../src/shaders/youngJets.frag.glsl)。这些数量用于画面构图，观测数据的范围见[鹰状星云巡天](./observations.md)。从 65:44 起，玻璃泛音和琴声从左右两侧依次加入。

《Earthlight》第十乐章[《初光》](../scripts/assets/eagle-score.hpp)从第九乐章的尾音接入。四个声部随柱群分开而展开声像，靠近吸积盘时加快节奏，激波处的重音与跟拍的亮结同步。气流与撞击的声音用于叙事。三处恒星诞生景观的布局参考 [NASA 的哈勃与韦布联合可视化说明](https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/)。运镜、气流、吸积盘和配乐由本项目制作。

## WR 104 的星风与尘埃

[双星模型](../src/wr104.ts)用公转周期、质量、星风速度和质量流失率求出两星及激波顶的位置。[流场](../src/wr104Flow.ts)保留每团物质喷出时的方位。激波前端是弯曲的，流向远处的壳壁逐渐张开，渐近半张角取 19°。每帧按喷出时刻计算整片壳壁的位置，正面、侧面和从地球望去的镜头使用同一个立体模型。红外观测、光谱轨道和模型参数的来源见[观测说明](observations.md#wr-104-风车星云)。

[气体与碳粒](../src/wr104Layers.ts)沿薄壳向外运动。[星风](../src/shaders/wrWind.vert.glsl)从两颗星分别吹出，[壳壁](../src/shaders/wrSheet.frag.glsl)在视线与表面相切时变亮。亮度和颜色随物质离开双星的时间变化。接近双星时降低尘带的亮度，让两颗星始终可辨。镜头拉远时逐步增强红外信号，显出较冷的外圈。恒星表面、气团、亮丝、粒子、示意色和曝光由程序生成。播放时不需要额外的图片或网络请求。

[渲染器](../src/wr104Layers.ts)用主画面的分辨率绘制星面、激波、最亮的内圈和跟拍的尘团。较暗的外圈和弥散的微光分别在分辨率较低的缓冲区绘制。各层共用同一台相机和公转时钟，在线性光空间合成后再做色调映射。

《Earthlight》第十一乐章[《一圈的诞生》](../scripts/assets/wr104-score.hpp)从《初光》的尾声接入。低音铜管和玻璃泛音分别跟随两颗星，在星风碰撞处交织。78:52 起，键盘旋律的九个落点覆盖一次公转。[配乐时钟](../scripts/assets/score-clock.mjs)根据双星每转过 45° 的时刻安排这九个音，第一音和最后一音对应相同的轨道方位。

## 拱门星团

[恒星方向表](../src/archesCatalogue.ts)采用 Clark 等人的[表 A.1](https://arxiv.org/pdf/1803.09567#page=17)和[补充表 1](https://arxiv.org/pdf/1812.05436#page=8)。将 108 个信源的 J2000 方向投到哈勃视场中心的切平面，保留合并源，利用可用的 F205W 星等区分亮度。视线深度为模拟值。F2 的两颗星另用[食双星轨道](observations.md#拱门星团与食双星-f2)计算。

[星群模型](../src/archesPopulation.ts)在核心与外围布置 118,700 个恒星采样点，另有模拟亮星和银心方向的背景星群。大质量恒星向中心集中。尚未分辨时，对暗星抽样并补偿亮度，随后按视角逐渐增加可见星点。镜头运动带来的视差、探测器上的光照和星风的出发方向来自同一批三维位置。[哈勃红外观测](https://science.nasa.gov/asset/hubble/arches-cluster/)提供构图和密度参考。画面中的恒星颜色、星面细节、风场、发光气体和尘埃褶皱由程序生成。

弧形亮丝的形态参考[哈勃与 SOFIA 的合成观测](https://irsa.ipac.caltech.edu/data/SOFIA/docs/data/selected-highlights-data-archive/galactic-center/exploring-cmz-arches-cluster/index.html)。[云体模型](../src/shaders/archesMedium.frag.glsl)沿视线累积发射光和尘埃消光，[云缘模型](../src/shaders/archesRims.frag.glsl)单独绘制受照薄层与暗丝。接近和回望时，细丝与星点按主画面分辨率绘制。云体纵深、局部运动与冷暖配色均为艺术模拟。

[《群星汇聚》](../scripts/assets/arches-score.hpp)是《Earthlight》第十二乐章。远景中只有一个声部回应低音，进入核心后旋律从不同方向交织。F2 两次交会附近的和声时刻取自同一套轨道参数。观测读数的短提示音由播放器独立合成。

## 银河系中心

四章都由 WebGL 实时绘制。观测影像提供结构、色彩与尺度参照。云壁、星面、星风、气流、星迹和黑洞影像均由程序生成，离线播放无需下载星图或视频。各区域的读数和文献见[银心观测依据](./observations.md#银河系中心)。

- [中央分子区](../src/shaders/centreCloud.glsl)沿视线积分尘埃的消光与发射。全分辨率的[云缘](../src/shaders/centreFront.frag.glsl)与体积层共用同一组密度起伏。两侧云脊、恒星诞生区的空腔和从缝隙透出的星光随探测器移动而改变。
- [核星团与背景](../src/galacticStars.ts)采用 536,000 个三维恒星样本，轻量模式采用 227,000 个。远处难以分辨的恒星按空间密度沿视线[累积成星光](../src/shaders/centreNucleus.glsl)。较亮的恒星单独成像，随距离显出视差。两道深度不同的尘带遮住后方星光，前方的恒星仍然清晰。星数、亮度和三维位置服务于画面构图。
- 掠过恒星时，可看到[红巨星表面的对流](../src/shaders/centreGiant.frag.glsl)和年轻热星周围的弓形激波。
- [迷你旋臂](../src/galacticPlasma.ts)为北臂、东臂和西弧分别计算发光体积与倾斜的电离前沿。相机绕到侧面时，遮挡顺序随视线改变。气流中另有 12 个模拟星风源，各有两层独立的[弓形激波](../src/shaders/minispiralBow.vert.glsl)。
- [S 星群](../src/galacticOrbits.ts)按同一时刻求解 23 条轨道。短星迹由先前的三维位置重算。进入强引力区后，[光线积分](../src/cygnusGravity.ts)给出捕获、逃逸和绕行的光路。[透镜](../src/shaders/sagittarius.frag.glsl)沿出射方向读取核星团，沿途叠加[热等离子体](../src/shaders/sagittariusFlow.glsl)的辐射。不同半径的气体以不同速度旋转，耀斑随之拉长、变暗。

《Earthlight》第十三乐章[《银河之心》](../scripts/assets/galactic-score.hpp)从云海中的持续低音开始。S2 和 S301 掠过近心点时，乐谱按[轨道角度](../scripts/assets/score-clock.mjs)安排音符，越靠近焦点，音符就越密。耀斑消退后，升空时的四音动机再次出现。

## 从核球到星系全景

镜头飞出核球后，逐渐转到接近俯视的角度，沿金色中央棒的两端可以追踪两条主旋臂。构图参考[斯皮策的银河系示意图](https://science.nasa.gov/photojournal/our-milky-way-gets-a-makeover-artist-concept/)。[盖亚的重构图](https://www.esa.int/media/the-best-milky-way-map-by-gaia)展示了更多、对比度更低的旋臂。片中保留了断续的支臂，主臂的亮度和尘带形状经过艺术处理。

[银河系模型](../src/milkyWay.ts)由程序实时绘制。[旋臂模型](../src/shaders/galaxyDensity.frag.glsl)分别计算老年恒星、年轻星群、尘埃和电离氢区的分布。[星群](../src/galaxyStars.ts)和旋臂一起转动，随观察位置改变视差。[光照模型](../src/shaders/galaxyLight.frag.glsl)沿视线穿过较厚的老年恒星盘，将年轻星群的光集中在较薄的一层，保留星团与尘带交界处的细节。离场时，[仙女星系](../src/shaders/andromeda.frag.glsl)采用独立的倾斜星盘、核球和尘环。

《Earthlight》第十四乐章[《银河之外》](../scripts/assets/outbound-score.hpp)用逐渐紧密的音型伴随俯冲。银河系的两条主旋臂展开时，弦乐与铜管从两侧呼应。尾焰消失后，最后的和弦在星空中消散。
