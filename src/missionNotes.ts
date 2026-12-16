import {referenceDate} from './epoch'

const zh=`
      <p>Astra 号是一艘虚构的深空探测器。它从地球启程，穿越太阳系，飞往南门二、巴纳德星、天狼星和大角星，掠过参宿四的星面，再飞往天鹅座 X-1。随后探访仙后座 A 和蟹状星云中的两颗中子星，穿过鹰状星云的创生之柱，追随人马座 WR 104 的尘埃螺旋，从拱门星团深入银河系中心。整个航程由浏览器实时渲染。</p>
      <h3>如何看观测数据</h3>
      <p>抵达天体时，短促的提示音响起，右下角逐项显示观测结果。暂停可阅读完整数据。按 D 切换观测数据、提示音、爬升高度和航程星图，按 C 单独切换左侧字幕。</p>
      <p>在太阳系内，「质量」旁的小字表示相当于多少个地球的质量。阿罗科斯的质量尚未直接测定，画面采用模型估算。</p>
      <p>相对远处的恒星，地球自转一周约需 23.93 小时。公转周期以地球日表示，卫星的读数为绕主星一周的时间。太阳一项采用赤道自转周期和绕银河系中心的公转周期。</p>
      <p>读数取自 NASA、JPL 等机构公布的资料。回传过程为模拟演示，爬升高度为剧情设定。质量以千克表示，平均直径取平均半径的两倍。太阳使用标称直径，阿罗科斯标注长、宽和厚度。资料来源可在下方保存。</p>
      <h3>如何看航程数据</h3>
      <p>太阳系星图采用 NASA / JPL 的 ${referenceDate} 星历快照。金色光点是 Astra 号在模拟航线上的位置。远距离航段以太阳为中心，探访卫星时切换到行星附近。1 AU 约为 1.496 亿公里。</p>
      <p>「相距」是两个航点之间的三维直线距离，通常从天体中心算起。「距目标」随飞行变化，抵达时仍留有飞掠距离。「光行时」是光走完这段直线所需的时间。</p>
      <p>飞行时间已压缩。镜头、光照、碎屑和行星近景经过艺术编排，航线没有模拟真实任务的引力和轨道转移。日球层顶用约 120 AU 处的彩色光带示意。</p>
      <p>「回望太阳系」沿用星图中的行星方位。为了让各个天体在同一画面中更容易辨认，镜头压缩了轨道距离，放大了行星和卫星。自转和云带运动为延时模拟。</p>
      <h3>南门二的三颗恒星</h3>
      <p>离太阳约 4.24 光年的比邻星也叫南门二 C。它离 A、B 双星约 12,200 AU。双星间距随轨道位置改变，按本片星历日期估算约为 18 AU。星际航段依次使用光年、天文单位和公里显示剩余距离。</p>
      <p>恒星质量用千克（kg）、半径用公里（km）、光度用瓦特（W）表示。质量和半径旁的小字分别与太阳的质量和半径作比较。行星的最小质量用千克表示，旁边的小字与地球质量作比较。</p>
      <p>恒星表面的对流、黑子、日珥与耀斑由程序模拟。三星全景采用延时摄影的节奏，分别压缩双星轨道和比邻星的距离，放大星体以呈现这套引力系统。</p>
      <p>比邻星 d 和 b 的公转周期、轨道半长轴和最小质量来自 NIRPS 等仪器的视向速度观测。读数中的速度半振幅表示行星引力使主恒星沿视线方向摆动的幅度。行星间距按圆轨道和假定方位估算。两颗行星的半径、大气和地表尚未确定，近景中的地貌、云层和冰原均为艺术想象。</p>
      <h3>巴纳德星与四颗行星</h3>
      <p>巴纳德星是离太阳第二近的恒星系统，也是最近的单星，距太阳约 5.96 光年。从南门二双星质心飞往这里，距离约 6.47 光年。恒星的质量和半径来自光谱与其他观测的综合估算。</p>
      <p>从内向外依次是 d、b、c、e。读数来自 MAROON-X 与 ESPRESSO 的联合分析。最小质量是行星真实质量的下限。四颗行星都在估算的宜居带内缘以内。它们的半径、地貌和大气仍然未知。</p>
      <p>星图使用观测得到的轨道半长轴，假设轨道共面且为圆形。行星方位和彼此间距为示意。全景放大星体，按各自的公转周期加速演示四条轨道。盆地、火山、尘云和极光均为艺术想象。</p>
      <h3>天狼星的两种星光</h3>
      <p>天狼星距太阳约 8.61 光年。从巴纳德星启程，直线航程约 14.42 光年。按本片星历日期，天狼星 A 和 B 相距约 29.52 AU。航段星图从轨道面上方俯视，十字标出两颗星的共同质心。</p>
      <p>蓝白色的 A 靠核心的氢聚变发光。B 已成为白矮星，表面比 A 更热，半径却只有 A 的约 1/212。表面流动、色彩和曝光经过艺术处理。回望镜头模拟从双星连线附近用长焦望远镜观测的情形，并计算白矮星引力对光路的影响。从地球看不到这种排列。</p>
      <h3>大角星的光与风</h3>
      <p>大角星距太阳约 36.72 光年，距天狼星约 41.25 光年。星图把三颗星绘在它们共同的平面上，每一格代表 5 光年。航程压缩了旅行时间。</p>
      <p>亮区和暗沟表现气体的上涌与回落。测光观测发现了周期约 3.3 天的振荡。镜头采用延时模拟，增强了光球起伏和亮度变化。星缘以外的微光表现稀薄气体和向外流动的星风，颜色与可见度经过艺术处理。</p>
      <h3>参宿四与大变暗</h3>
      <p>参宿四的测距仍有分歧。航线取距太阳约 700 光年，距大角星约 719 光年。按 2019 年 1 月近红外角直径 42.61 毫角秒换算，半径约为太阳的 983 倍。质量取演化模型估计，光度按半径和有效温度估算。</p>
      <p>哈勃在 2019 年观测到南半球上空紫外辐射增强。欧洲南方天文台的甚大望远镜随后拍到南部明显变暗。这里用延时模拟重现一种解释。星面局部冷却，喷出的气体凝结出尘埃，挡住了部分星光。喷发的位置、形态和星面起伏是艺术重现。大变暗时镜头朝向与地球视角一致，北方在上。</p>
      <h3>天鹅座 X-1 的光与引力</h3>
      <p>1964 年，探空火箭在天鹅座方向发现了这个明亮的 X 射线源。蓝超巨星的光谱线交替出现红移和蓝移，表明它时而靠近地球，时而远离地球。天文学家利用这种周期性运动估算出看不见的伴星有多重。这颗暗伴星成为首个被广泛认可的黑洞。</p>
      <p>这段航线采用距太阳 6,432 光年的设定，据此算得距参宿四约 6,889 光年。Miller-Jones 等人 2021 年发表的射电测距为 2.22 千秒差距，约 7,240 光年。片中双星的质量和伴星半径采用这项研究的结果。</p>
      <p>两颗天体约 5.6 天绕行一周。镜头先加速公转，再放慢内盘的运动。蓝超巨星的轮廓由双星引力和自转共同决定，表面斑纹、星风和吸积盘的细节是模拟。探测器的飞行轨迹为虚构。</p>
      <p>近景以无自旋的史瓦西模型追踪光线。光子环围住的是黑洞的阴影，事件视界在更深处。这里没有直接拍摄的黑洞影像。盘面和日冕的颜色代表不同能量的辐射，星光与高能辐射分开曝光。</p>
      <p>2026 年《自然·天文学》发表的研究分析了 18 年的射电观测。片中采用偏轴模型的估计值，喷流速度约为光速的 68%。星风使喷流偏转，公转可能使它呈螺旋形。画面增强了喷流的亮度和弯曲程度。</p>
      <h3>仙后座 A 的两种尺度</h3>
      <p>仙后座 A 距地球约 11,000 光年。天文学家从爆炸的光抵达地球算起，给这片遗迹估出了约 350 年的年龄。沿用前一站的距离，天鹅座 X-1 与这颗中子星相距约 7,425 光年。</p>
      <p>明亮的抛射物散布在约 13 光年宽的破碎壳层上，最外侧的冲击波还要更远。不同波段看到的边界并不一致。这里采用钱德拉团队的三维模型和韦伯望远镜的两组红外观测，模拟气团深度、运动、颜色和亮度。远处的光回声来自遗迹后方约 170 光年的尘埃。镜头用长焦放大它，再回到前方的冲击波。</p>
      <p>钱德拉在 1999 年发现了 X 射线点源 CXOU J232327.9+584842。这颗年轻的中子星称作中央致密天体（CCO），自转周期至今未确定。镜头围绕它运动，星面热纹是艺术模拟。最后一段星图从内腔一处假设的富氧丝网算起。</p>
      <p>碳大气光谱拟合的一组参数给出约 1.65 个太阳的质量和 12.9 公里的半径。按这组参数计算，远处的观测者能同时看见约 79% 的星面。光线追踪采用无自旋的史瓦西模型。光度为表面局部辐射功率，表观半径、引力红移和可见比例均按远处观测计算。星面近掠是虚构情节。</p>
      <h3>蟹状星云里的脉冲</h3>
      <p>公元 1054 年，北宋天文学家在天关星附近发现一颗客星，白天也能看到，持续约 23 天。到 2026 年，距离那次观测约 972 年。超新星留下的蟹状星云 M1 位于金牛座，距太阳系约 6,500 光年，距仙后座 A 约 11,000 光年。</p>
      <p>中心的脉冲星 PSR B0531+21 约每 33.65 毫秒转一圈。原速近景中，亮斑和辐射束在身后留下弧形拖影。慢镜头里能看清倾斜的磁轴转过视线。模型采用 10 公里半径和约 1.4 个太阳的质量。星面纹理、磁轴倾角和辐射束形状均为示意。</p>
      <p>用 1× 速度播放「听见脉冲」，可以听到实测射电轮廓按原周期重复的声音。这是焦德雷尔班克天文台 1,400 MHz 射电数据的声化。两条曲线分别来自射电观测和费米卫星的伽马射线观测，横向各代表一次自转，高度各自归一化。慢镜中配合光束响起的短音由乐器合成。</p>
      <p>喷流沿自转轴伸展，赤道附近有一层层向外传播的亮纹。部分亮纹速度接近光速的一半。环与喷流参考钱德拉的 X 射线观测，外层亮丝取自哈勃和韦布影像。气团深度、运动和颜色含有模拟成分。</p>
      <h3>创生之柱里的恒星诞生</h3>
      <p>鹰状星云（M16）位于巨蛇座。航线采用约 6,500 光年的地球距离，从蟹状星云脉冲星到创生之柱约 12,900 光年。星云没有清晰的外边界。为保留由远及近的全景，星图把距柱群中心 35 光年的近侧观测点作为航段终点。剩余距离和 50 AU 跳播起点都以它为准。</p>
      <p>正面看像三座山峰，侧面能看到四片独立的云。左柱较高的 1A 位于后方，1B 离我们更近。四片云的相对位置来自 NASA 与太空望远镜科学研究所（STScI）发布的三维模型。这里把最高的云柱定为约 4 光年长。</p>
      <p>中央柱顶那些指状突起的尖端藏着致密气团。它们遮住紫外光，身后的气体得以留存。近景里的七个气团按哈勃观测到的形态和尺度模拟，位置和轮廓由动画设计。</p>
      <p>蓝白色的年轻星团 NGC 6611 照亮了山脊。可见光下挡住星光的尘埃，在近红外里能透过更多光。留意中央柱顶的红光、左柱指尖的年轻恒星和更高处的斜向喷流。它们来自不同的天体。喷流源本身仍藏在云里。</p>
      <p>气流经过加速。云核内部视角、吸积盘、落向星面的气流与弓形激波是依据物理机制所作的艺术推演。有盘比例来自鹰状星云的年轻星样本，M16ES-2 是柱顶附近的观测参考源。片中没有直接拍摄到这颗星的表面。</p>
      <h3>WR 104 的风车为什么会转</h3>
      <p>从创生之柱到人马座的 WR 104，航线长约 2,350 光年。这里采用红外观测推得的 2.58 千秒差距，约合距地球 8,400 光年。星图和剩余距离都以核心双星质心为准。跳播从距质心 2 光年处开始，保留 38 秒的接近过程。</p>
      <p>两颗星每 241.5 天绕行一周。金色标出沃尔夫–拉叶星富碳的星风，蓝色标出 OB 星富氢的星风。按模型中的星风动量，激波顶更靠近 OB 星。在小颗粒模型中，冷却的物质要流到约 25 至 30 AU 外，碳尘才能形成。</p>
      <p>每团尘埃继续向外飞，新尘埃的出发方向却在改变。若按每秒 1,220 公里膨胀，一周走过约 170 AU，正好对应相邻两圈的间距。「一圈的诞生」把这段时间压缩成 72 秒，读数会跟着同一团尘埃变化。</p>
      <p>近红外图像可分辨内侧约五圈。中红外的覆盖范围相当于约三十圈，记录了近二十年的星风。第三颗星 B 与双星的投影间距约 2,500 AU，它在视线方向上的位置尚不明确。</p>
      <p>尘带看似接近正面，凯克光谱和后续测光却指向倾斜的轨道。画面采用 40° 倾角，展示弯曲薄壳的一种可能投影。轨道朝向、星面、激波、尘粒和红外配色均为模拟。恒星参数采用模型值。未来是否会伴随伽马射线暴仍未知。</p>
      <h3>飞进拱门星团</h3>
      <p>从 WR 104 向银心附近再飞约 16,700 光年，远处的一团微光逐渐分解成密密的星点。航线采用哈勃给出的地球距离约 25,000 光年。星图把星团近侧、距中心约 10 光年的位置设为观测起点。跳播从距这处标记 50 AU 开始。</p>
      <p>哈勃用太阳到比邻星的距离打了个比方。以这段距离为半径，按拱门星团的密度，球内可以容纳十多万颗恒星。这个数字描述恒星有多密。模型依据 Clark 等人的星表布置 108 个亮星方向，沿视线的深度和暗星分布由模拟补足。</p>
      <p>星团西侧的 F2 是一对食双星。Lohr 等人的模型给出约 82 和 60 个太阳质量。72 秒内，两颗星走完约 10.48 天的轨道。右下方的曲线按两片均匀星盘互相遮挡的面积估计亮度变化，可以对照两次偏食。</p>
      <p>蓝色标出钱德拉在星团周围探测到的高温气体，温度可达约六千万度。退得更远，能看到被紫外光照亮的分子云边缘。星面、星风碰撞、气体的流动以及红外和 X 射线配色均为艺术模拟。</p>
      <h3>从云海到银河之心</h3>
      <p>拱门星团就在中央分子区内。两地沿视线方向的间隔还不确定。模型按它们在天空中的夹角估算横向距离，假设它们与地球等距。从回望拱门星团的位置出发，沿航线飞行约 61 光年，来到距银心约 66 光年的第一道云隙。经典航程和跳播都从距这道云隙 30 光年处开始。</p>
      <p>云脊与暗带参考 ALMA 的 ACES 巡天。核星团的尺度参考红外观测，星点的分布和近处掠过的红巨星为模拟。迷你旋臂的三股气流沿不同方向倾斜，空间形态参考 Zhao 等人的轨道拟合。镜头绕到侧面时，可以看出北臂和东臂的前后关系。云层与气流用示意色区分不同波段的结构。</p>
      <details><summary>银心轨道与最后一次点火（含剧情）</summary>
      <p>镜头在 23 颗绕银心运行的恒星中跟随 S2，用 64 秒走完约 16 年的轨道。曲线显示速度，短暂的星迹显示此前的位置。S2、S29、S38 和 S55 采用 GRAVITY 的四星联合拟合，叠加一阶史瓦西进动。S29 的观测面板引用 ESO 在 2021 年发布的近似值。S301 采用 2026 年 GRAVITY+ 研究的第二组轨道解，末次近心掠过是对 2031 年的推演。读数中的引力红移只计光从恒星所在位置传至无穷远时由中心质量引起的部分。</p>
      <p>人马座 A* 距地球约 27,000 光年。模型按无自旋黑洞计算光路，实际自旋尚未确定。暗区的边缘是黑洞的阴影，事件视界更小。亮环读数来自事件视界望远镜的毫米波观测。吸积流、耀斑的形态与颜色是艺术重构，时间经过压缩。耀斑暗下去时，配乐重现了从地球出发时的旋律。</p>
      <p>引力弹弓采用虚构的动力飞掠。黑洞引力让 Astra 号转弯，发动机在最近点附近沿飞行方向点火，增加离开时的轨道能量。画面大幅压缩了飞出银盘所需的时间。</p>
      <p>银河系的恒星盘横跨约十万光年。我们身在其中，无法从这个视角给它拍照。镜头里的中央棒、旋臂、尘带和恒星分布是根据观测重构的。最后出现的斜长光斑是仙女星系，距地球约 250 万光年。Astra 号刚刚启程。</p>
      </details>
      <details id="encounter-notes"><summary>日球层外的镜头（含剧情）</summary>
      <p>旅行者 1 号于 2012 年 8 月 25 日进入星际空间。Astra 号与它的交会是虚构情节。飞行位置与速度取自同一时刻的 JPL 轨迹预报，临近时镜头从两艘探测器之间穿过。</p>
      <p>实物的磁强计伸展臂长约 13 米，两根等离子体波天线各长约 10 米。为让两艘探测器在同一画面里更容易辨认，模型将这三根长杆缩短了 40%，碟形天线保留 3.7 米的直径。</p>
      <p>金色唱片《地球之声》装在机身侧面。镜头先展示保护盖上的播放说明和脉冲星图，再以透视方式显示盖内的唱片。保护盖在飞行中保持密封。机身结构、盖面和唱片影像参考 NASA、JPL 与 NASA VTAD 的资料。</p>
      <p>特写中能听到 1977 年金色唱片里 10 种语言的问候。录音来自 NASA / JPL，远近变化为本片混音效果。</p>
      </details>
      <h3>播放操作</h3>
      <p>在「播放设置」中开启「后台播放」后，切到后台时配乐和航程会按当前倍速继续，返回时画面自动同步。手机锁屏时，系统可能会暂停播放。</p>
      <p>右上角的「跨越光年级航行」初次打开时默认关闭，浏览器允许时会记住上次选择。开启后，超过 1 光年的航段默认从距目标 50 AU 处起播。仙后座 A、蟹状星云脉冲星和 WR 104 分别从 120 光年、100 光年和 2 光年外起播。飞往银心时，从距第一道云隙 30 光年处起播。单次跳过和片头的经典航程也使用这些起点。</p>
      <p>飞往下一个目标需要超过 10 秒时，右侧会显示距离抵达还剩多少视频时间。选「是」跳到接近目标时，选「否」只收起这次提示。不操作会继续播放。自动跨越的航段不重复提示。升空时，00:15 可直接跳到 01:16 释放探测器。</p>
      <p>手机上点齿轮旁的横屏按钮即可锁定横屏，手机的竖屏锁可以保持开启。换一边看时，在播放设置的「屏幕方向」里选「反向横屏」。再点横屏按钮可恢复自动方向。</p>
      <p>空格键播放或暂停，方向键 ← / → 快退或快进 5 秒，按 [ / ] 切换章节。M 切换声音，C 切换字幕，D 切换航程与观测数据，L 打开航程总览，F 切换全屏。播放时可在右上角锁定操作区以免误触，点同一位置解锁。</p>
      <h3>影像与数据</h3>
      <p>地球、太阳、部分行星和土星环采用 Solar System Scope 的纹理，依据 CC BY 4.0 授权进行转码、着色和光照处理。</p>
      <p>月球彩色地图与高程来自 NASA SVS 的 CGI Moon Kit，银河与恒星来自 Deep Star Maps 2020。火星地形来自 MOLA 激光测高，水星地形来自 USGS 的 MESSENGER 全球高程模型。小天体、冥王星及卫星采用 NASA Science 3D 模型资料。</p>
      <p>木星全球云图来自卡西尼号 PIA07782（NASA/JPL/Space Science Institute）。大红斑的云层依据朱诺号第七次近木飞行的四组 JunoCam 观测重建。云带和风暴的运动为延时模拟。西侧尾流参考朱诺号 PIA23606（NASA/JPL-Caltech/SwRI/MSSS，Kevin M. Gill 处理，CC BY）。影像经过球面配准、调色和动态光照，细云丝由程序模拟。回望镜头采用卡西尼号和朱诺号的资料，缩略图保留哈勃 OPAL 影像。</p>
      <p>发射场的海岸远景使用 OpenAI 图像生成工具制作。配乐《Earthlight》与飞行音效为本片原创，太空段的声音用于叙事。三维渲染使用 Three.js，字体采用 Manrope、IBM Plex Mono 和 Noto Sans SC。</p>
`
const en=`
      <p>Astra is a fictional deep space probe. Fly from Earth through the Solar System to Alpha Centauri, Barnard’s Star, Sirius and Arcturus. Skim the surface of Betelgeuse on the way to Cygnus X-1. Then visit the neutron stars in Cassiopeia A and the Crab Nebula before flying through the Pillars of Creation, past the pinwheel around WR 104 and through the Arches Cluster to the heart of the Milky Way. Your browser renders the journey in real time.</p>
      <h3>Observations</h3>
      <p>A short tone signals each new observation. Pause to see all the readings at once. Press D to toggle observations, tones, altitude and flight charts. Press C to toggle captions independently.</p>
      <p>In the Solar System, the small number beside Mass compares each object with Earth. Arrokoth’s mass comes from a model. No spacecraft has measured it directly.</p>
      <p>Rotation measures one turn relative to distant stars. Earth takes about 23.93 hours. Orbit gives the time in Earth days to circle the Sun or, for a moon, its host planet. For the Sun we show the rotation at the equator and the orbit around the center of the Milky Way.</p>
      <p>The readings come from NASA, JPL and other published sources. The data transmission and ascent altitude are simulated. Mass is in kilograms. Mean diameter is twice the mean radius. We use the nominal diameter for the Sun and three dimensions for Arrokoth. You can save the sources below.</p>
      <h3>Reading the flight chart</h3>
      <p>The Solar System chart uses NASA and JPL positions for ${referenceDate}. The gold dot tracks Astra along its simulated route. The view centers on the Sun for long journeys and on the planet for visits to its moons. One astronomical unit (AU) is about 149.6 million km.</p>
      <p>Each leg lists the straight-line distance between waypoints, usually the centers of the two bodies. Light time is how long light takes to cross that distance. Range measures the remaining distance to the target’s center, so it stays above zero during a flyby.</p>
      <p>Time is compressed. The camera, lighting, debris and close views are staged for the journey. The path omits the gravitational forces and orbital transfers of a real mission. The band of color at roughly 120 AU represents the heliopause.</p>
      <p>In the look back at the Solar System, the planets lie in the same directions as on the chart. We bring the orbits closer together and enlarge the planets and moons to help you see them. Rotation and cloud motion appear in time-lapse.</p>
      <h3>The three stars of Alpha Centauri</h3>
      <p>Proxima Centauri, also called Alpha Centauri C, is about 4.24 light-years away from the Sun. Roughly 12,200 AU separate it from A and B. The pair’s separation varies along its orbit and is about 18 AU at the chart date. Interstellar ranges switch from light-years to AU to kilometers as Astra approaches.</p>
      <p>Stellar readings give mass in kilograms (kg), radius in kilometers (km) and luminosity in watts (W). The small figures beside mass and radius compare each with the Sun. Planetary minimum masses appear in kilograms, with a comparison to Earth’s mass beside the label.</p>
      <p>Convection, starspots, prominences and flares are simulated. The wide shot shows the system in time-lapse, enlarging the stars and compressing the binary and outer distances separately.</p>
      <p>The periods, semimajor axes and minimum masses of Proxima d and b come from radial velocity measurements with NIRPS and other instruments. RV semi-amplitude describes the host star’s motion along our line of sight due to each planet. The chart estimates their separation using circular orbits and illustrative positions. Their radii, atmospheres and surfaces are unknown. The landscape, clouds and ice are artistic interpretations.</p>
      <h3>Barnard’s Star and its four planets</h3>
      <p>The next stellar system after Alpha Centauri is the closest single star to the Sun. Barnard’s Star is about 5.96 light-years from the Sun and 6.47 light-years from the center of mass of Alpha Centauri A and B.</p>
      <p>The order from the star outward is d, b, c, e. The measurements come from the combined MAROON-X and ESPRESSO analysis. Each minimum mass is a lower bound. All four planets orbit inside the inner edge of the estimated habitable zone.</p>
      <p>The chart uses measured semimajor axes with circular orbits in one plane. Positions and interplanetary distances are illustrative. The wide shot enlarges the bodies and speeds up the orbits in proportion to their measured periods. Radii and atmospheres are unknown. The basins, volcanoes, dust clouds and aurora are artistic interpretations.</p>
      <h3>The two stars of Sirius</h3>
      <p>Sirius is about 8.61 light-years from the Sun. From Barnard’s Star the journey spans 14.42 light-years. The two stars are about 29.52 AU apart at the chart epoch. The inset looks down on their orbital plane, with a cross at their common center of mass.</p>
      <p>Blue-white Sirius A still fuses hydrogen in its core. Sirius B is a white dwarf. Its surface is hotter, yet its radius is only about 1/212 that of A. Surface motion, color and exposure are artistic interpretations. For the telescopic view back, Astra follows a fictional path close to the line through both stars. The simulation traces light bent by the foreground star. This alignment cannot be seen from Earth.</p>
      <h3>The light and wind of Arcturus</h3>
      <p>Arcturus is about 36.72 light-years from the Sun and 41.25 from Sirius. The chart shows all three stars in their common plane with a mark every five light-years. The journey compresses travel time.</p>
      <p>Bright cells and dark lanes trace rising and sinking gas. Photometry shows an oscillation with a period of about 3.3 days. The time-lapse model exaggerates the relief and changes in brightness. The faint glow outside the limb represents the extended atmosphere and wind, with color and visibility enhanced.</p>
      <h3>Betelgeuse and the Great Dimming</h3>
      <p>Distance estimates vary. The route places Betelgeuse about 700 light-years from the Sun and 719 from Arcturus. The January 2019 infrared diameter of 42.61 milliarcseconds then implies a radius of about 983 Suns. The mass comes from evolutionary models. The luminosity follows from the adopted radius and effective temperature.</p>
      <p>Hubble saw enhanced ultraviolet emission above the southern hemisphere in 2019. ESO’s Very Large Telescope later imaged the darkening of the south. This time-lapse reconstruction illustrates one explanation. A patch cooled and grains condensed in ejected gas, blocking some starlight. The shapes of the cells, relief and plume are illustrative. At minimum light the view faces the star from Earth’s direction, north up.</p>
      <h3>Light and gravity in Cygnus X-1</h3>
      <p>A sounding rocket detected this bright X-ray source in 1964. Alternating redshifts and blueshifts in the blue supergiant’s spectrum show it moving toward and away from Earth. Astronomers used this periodic motion to estimate the mass of its unseen companion. It became the first widely accepted black hole.</p>
      <p>This route places the binary 6,432 light-years from the Sun, about 6,889 from Betelgeuse. Radio parallax gives a different estimate of 2.22 kiloparsecs, about 7,240 light-years. The masses and the radius of the supergiant come from that study by Miller-Jones and colleagues (2021).</p>
      <p>The opening view speeds up a 5.6-day orbit. The close pass slows the inner disk down. Gravity and rotation shape the blue supergiant. The surface patterns, stellar wind and accretion flow are simulated. Astra follows a fictional trajectory.</p>
      <p>The camera traces light in a nonrotating Schwarzschild model. The photon ring outlines the shadow. The event horizon lies deeper in. This system’s shadow has yet to be imaged directly. The film uses false color for the disk and corona, exposing starlight and high-energy emission separately.</p>
      <p>A 2026 study in <i>Nature Astronomy</i> analyzed 18 years of radio observations. We use its tilted jet fit, with a speed of about 68% of light speed. The wind bends the jets, and orbital motion may give them a helical shape. The film enhances the jets’ brightness and curvature.</p>
      <h3>Two scales in Cassiopeia A</h3>
      <p>Cassiopeia A lies about 11,000 light-years from Earth. The supernova light reached us roughly 350 years ago. With the adopted distance to Cygnus X-1, the two objects are about 7,425 light-years apart.</p>
      <p>The model spans about 13 light-years across the bright ejecta. The forward shock lies farther out. Different wavelengths trace different edges. The Chandra team’s 3D model and two Webb infrared mosaics guide the reconstruction. Depths, motions and false colors are illustrative. A long lens follows a thermal light echo in dust some 170 light-years behind the remnant.</p>
      <p>Chandra detected the X-ray point source CXOU J232327.9+584842 in 1999. This young neutron star is a central compact object (CCO). Its spin period remains unknown. The camera orbits the star. The surface pattern and the final route from the oxygen web are illustrative.</p>
      <p>One carbon-atmosphere fit gives a mass of 1.65 Suns and a radius of 12.9 km. A distant observer would see about 79% of the surface at once. The model traces rays in a nonrotating Schwarzschild spacetime. Luminosity is local to the surface. Apparent radius, redshift and visible fraction refer to a distant observer. The close pass is fictional.</p>
      <h3>Hearing the Crab Pulsar</h3>
      <p>In 1054 astronomers in Song China recorded a guest star near Tianguan. It shone in daylight for about 23 days. By 2026 about 972 years had passed since that sighting. The supernova left the Crab Nebula, M1, in Taurus. It lies about 6,500 light-years from the Sun and about 11,000 light-years from Cassiopeia A.</p>
      <p>The central pulsar, PSR B0531+21, turns once in about 33.65 milliseconds. In real-time close-ups the hot spots and beams leave curved trails. Slow motion reveals the tilted magnetic axis sweeping past the camera. The model assumes a radius of 10 km and a mass of 1.4 Suns. Surface patterns, magnetic tilt and beam shapes are illustrative.</p>
      <p>Play “Listening to the pulses” at 1× to hear the measured radio profile repeat at the pulsar’s own rate. The sound comes from 1,400 MHz observations at Jodrell Bank. The two curves show radio and Fermi gamma-ray measurements. Each spans one turn, with brightness scaled to its own peak. A musical accent marks each close beam passage in slow motion.</p>
      <p>Jets extend along the spin axis. Wisps move outward near the equator, some at almost half the speed of light. Chandra X-ray data guide the rings and jets. Hubble and Webb images supply the outer filaments. Depth, motion and color are partly simulated.</p>
      <h3>Stars forming in the Pillars of Creation</h3>
      <p>We place the Eagle Nebula (M16) in Serpens about 6,500 light-years from Earth. The Pillars are roughly 12,900 light-years from the Crab Pulsar. The nebula has no sharp boundary. To take in the whole region, Astra first aims at a survey point 35 light-years short of the Pillars. Both the range and the 50 AU entry refer to that point.</p>
      <p>Three peaks from Earth become four separate clouds in profile. The upper half of the left column, 1A, stands behind 1B. Their relative positions follow the 3D model released by NASA and the Space Telescope Science Institute (STScI). We scale the tallest cloud to about four light-years.</p>
      <p>Dense globules at the tips of the fingers shield gas behind them from ultraviolet light. The seven globules in the close pass above the central pillar draw on shapes and sizes seen by Hubble. Their individual positions and outlines are illustrative.</p>
      <p>Young stars in NGC 6611 light the ridges. Near-infrared light penetrates more of the dust. Look for the red glow in the central pillar, a star at the tip of a finger on the left, and a diagonal jet higher up. These are three different objects. The jet’s source remains hidden.</p>
      <p>Gas motions are accelerated. The view inside the cloud, the disk, streams striking the star and the bow shock are artistic models. Disk statistics describe a sample of young stars across M16. M16ES-2 provides reference measurements near the tip. Its surface remains unresolved.</p>
      <h3>How WR 104 makes a pinwheel</h3>
      <p>The flight from the Pillars to WR 104 in Sagittarius spans about 2,350 light-years. We adopt an expansion distance of 2.58 kiloparsecs, about 8,400 light-years from Earth. The chart and range refer to the close pair’s center of mass. Skipping takes you to 2 light-years from that point, leaving 38 seconds of the approach.</p>
      <p>The stars orbit in 241.5 days. Gold traces the carbon-rich Wolf–Rayet wind and blue traces the hydrogen-rich OB wind. The stronger momentum flux of the first wind pushes the shock toward the OB star. In a model with small grains, carbon dust begins to form about 25 to 30 AU downstream as the gas cools.</p>
      <p>Each parcel keeps moving outward as the launch direction changes. At an assumed 1,220 km/s, it travels about 170 AU per orbit, matching the observed coil spacing. “One complete turn” follows the same dust clump for an entire orbit in 72 seconds. The readouts show its elapsed time and outward travel.</p>
      <p>Near-infrared images resolve about five inner turns. The mid-infrared emission extends over the scale of thirty turns, or nearly twenty years of outflow. Star B lies about 2,500 AU from the pair in projection. Its depth is unknown.</p>
      <p>The dust appears almost face-on, yet Keck spectra and later photometry point to a tilted orbit. A 40° inclination illustrates one possible projection of the curved shells. The orientation, stellar surfaces, shocks, grains and infrared colors are illustrative. Stellar parameters are model values. Whether this star will ever produce a gamma-ray burst remains unknown.</p>
      <h3>Inside the Arches Cluster</h3>
      <p>Some 16,700 light-years from WR 104, a patch of light breaks into individual stars near the Galactic center. The route adopts Hubble’s distance of about 25,000 light-years from Earth. Observations begin on the near side, about 10 light-years from the center of the cluster. Skipping brings you to 50 AU from that marker.</p>
      <p>Imagine a sphere with the Sun’s nearest neighbor on its surface. At the density Hubble describes, that sphere could hold over 100,000 stars. The model places bright stars along 108 sightlines from the catalogs of Clark and colleagues. Their depths and the distribution of fainter stars are simulated.</p>
      <p>Look west for F2, an eclipsing binary. In the model by Lohr and colleagues, the stars have about 82 and 60 solar masses. One orbit of about 10.48 days takes 72 seconds here. Watch the two partial eclipses alongside the light curve. It estimates the lost light from the overlap of two uniformly bright disks.</p>
      <p>Blue traces the hot gas detected by Chandra, which reaches some sixty million degrees. Farther out, ultraviolet radiation lights the edges of molecular clouds. The stellar surfaces, colliding winds, gas motions and infrared and X-ray colors are artistic simulations.</p>
      <h3>From the clouds to the Galactic center</h3>
      <p>The Arches Cluster is already inside the Central Molecular Zone. Its depth relative to the nucleus is uncertain. We use their angular separation on the sky and assume equal distances from Earth for this local model. From the last view of the Arches, Astra travels about 61 light-years to a gap in the clouds 66 light-years from the center. The shortcut and the skip control both start 30 light-years from that gap.</p>
      <p>The cloud ridges draw on ALMA’s ACES survey. Infrared observations set the scale of the nuclear cluster. Its individual stars and the red giant are simulated. The three streams of the Minispiral follow orbital fits by Zhao and colleagues. Watch the Northern and Eastern Arms separate as the camera moves sideways. The colors distinguish structures seen at different wavelengths.</p>
      <details><summary>Orbits and the final burn (spoilers)</summary>
      <p>Among 23 stars orbiting the center, follow S2 through a sixteen-year orbit in 64 seconds. The curve tracks its speed and short trails mark past positions. S2, S29, S38 and S55 use a joint GRAVITY fit with first-order Schwarzschild precession. S29’s panel quotes ESO’s 2021 estimates. S301 follows the second of two GRAVITY+ fits published in 2026. Its last close passage projects the orbit to 2031. The gravitational redshift reading isolates the effect of the central mass on light travelling from the star’s position to infinity.</p>
      <p>Sagittarius A* is about 27,000 light-years from Earth. The model traces rays around a nonrotating black hole. The actual spin remains uncertain. The shadow is larger than the event horizon. The ring measurement comes from millimeter observations by the Event Horizon Telescope. The plasma and flares are artistic reconstructions in compressed time. The melody from liftoff returns as the flare fades.</p>
      <p>In this fictional powered slingshot, gravity bends Astra’s path. A forward burn near closest approach adds orbital energy. The flight out of the disk is shown in compressed time.</p>
      <p>Our stellar disk spans roughly 100,000 light-years. From inside it we cannot photograph this view. The bar, spiral arms, dust lanes and star fields are reconstructions based on observations. The last sliver of light is the Andromeda galaxy, about 2.5 million light-years from Earth. Astra has just set out for it.</p>
      </details>
      <details id="encounter-notes"><summary>Beyond the heliopause (spoilers)</summary>
      <p>Voyager 1 entered interstellar space on August 25, 2012. Its meeting with Astra is fictional. Voyager’s position and speed come from the JPL trajectory forecast for the same instant as the chart. As the probes approach, the camera passes between them.</p>
      <p>The real magnetometer boom is about 13 m long. Each plasma wave antenna is about 10 m long. We shortened these three components by 40% so both probes could fit in the frame. The dish retains its 3.7 m diameter.</p>
      <p>The Golden Record, <i>The Sounds of Earth</i>, sits on the side of the spacecraft. The camera shows the playback instructions and pulsar map, then looks through the cover to reveal the record. The real cover stays sealed. The spacecraft, cover and record draw on material from NASA, JPL and NASA VTAD.</p>
      <p>The close-up features greetings in ten languages from the 1977 Golden Record. NASA and JPL supplied the recordings. The changing sense of distance comes from the sound mix.</p>
      </details>
      <h3>Playback controls</h3>
      <p>Turn on Background playback in Playback settings to keep the soundtrack and flight running at your chosen speed while you switch apps or tabs. The picture catches up when you return. Locking your phone may pause playback.</p>
      <p>Skip long crossings is off by default. The browser remembers your choice when storage is available. With it on, legs longer than one light-year normally begin 50 AU from the target. The exceptions are 120 light-years from Cassiopeia A, 100 light-years from the Crab Pulsar, 2 light-years from WR 104 and 30 light-years from the first cloud gap on the way to the Galactic center. Single skips and classic flights use the same starting points.</p>
      <p>Flights to a new target that take more than 10 seconds show a countdown on the right. Choose Yes to jump to the final approach or No to dismiss the prompt for this leg. Playback continues if you do nothing. Automatic jumps bypass the prompt. At 00:15 you can jump straight to deployment at 01:16.</p>
      <p>On a phone, tap the landscape button next to the settings gear to keep the player wide, even with portrait lock on. Under Screen orientation, choose Reverse to flip the view. Tap the landscape button again for Auto.</p>
      <p>Space plays or pauses. The left and right arrows skip five seconds. Use [ and ] to change chapters, M for sound, C for captions, D for flight data, L for the flight plan and F for full screen. Lock the controls at the top right to prevent accidental taps. Select the same button to unlock.</p>
      <h3>Images and data</h3>
      <p>Solar System Scope supplied textures for Earth, the Sun, several planets and Saturn’s rings under CC BY 4.0. We converted, shaded and relit the textures.</p>
      <p>Lunar color and elevation come from NASA SVS’s CGI Moon Kit. Deep Star Maps 2020 supplies the stars and the Milky Way. MOLA laser altimetry provides terrain for Mars and the USGS MESSENGER global elevation model provides Mercury’s. Small bodies, Pluto and moons use NASA Science 3D model data.</p>
      <p>Jupiter’s global cloud map comes from Cassini PIA07782 (NASA/JPL/Space Science Institute). Four JunoCam observations from Juno’s seventh close pass provide the Great Red Spot. The bands and storm move in simulated time-lapse. The western wake uses Juno PIA23606 (NASA/JPL-Caltech/SwRI/MSSS, processed by Kevin M. Gill, CC BY). We mapped the images to the planet, adjusted color and lighting, and simulated fine cloud filaments. The look back uses Cassini and Juno data. The thumbnail uses Hubble OPAL imagery.</p>
      <p>OpenAI’s image generation tool created the distant launch coast. The score <i>Earthlight</i> and the flight effects are original. Sounds in space serve the story. Three.js renders the scene. The typefaces are Manrope, IBM Plex Mono and Noto Sans SC.</p>
`
export const missionNotes={zh,en}
