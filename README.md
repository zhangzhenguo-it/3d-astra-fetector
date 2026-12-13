# Astra 号 · 飞越太阳系

双击本地构建的 **`Astra.html`**，选择「开始旅程」进入中英双语实时三维版。全程 13 分 30 秒，含 27 个章节和 20 段飞行。点火、分离与飞行画面跟随原创立体声配乐《Earthlight》展开。

**English**　After `npm ci` and `npm run build`, open `Astra.html` and select **Start journey**. Use the gear in the upper right to choose **中文** or **English**. During playback, select the padlock to hide the controls and prevent accidental taps. Select the same button or press Esc to unlock. See [images and sound](./docs/assets.en.md), [flight data](./docs/navigation.en.md) and [observations](./docs/observations.en.md).

## 从源码开始

仓库包含网页源码、构建工具及所需的模型、纹理、字体和配乐。使用 Node.js 22.19.0 或满足 Wrangler 要求的更高版本。在项目根目录执行以下命令。

```sh
eval "$(fnm env)"
if [ -f .node-version ]; then fnm use; else fnm use default; fi
npm ci
npm run dev
```

本地预览使用终端显示的地址。运行 `npm run build` 可制作单文件离线版。手动发布网站见 [Cloudflare Pages](#发布到-cloudflare-pages)。首次克隆不会包含本地备份、视频、离线 HTML、部署目录或上传 ZIP。

## 电影版

- `Astra-4K.mp4` 可单独复制和离线播放。画面为 3840 × 2160、恒定 60 帧/秒，共 48,600 帧。采用 HEVC（H.265）和 AAC 立体声，约 4.89 GB。Mac 上可用 QuickTime Player 打开。
- 章节标题、中文字幕、航程星图和天体数据已绘入画面。视频没有网页播放控件。支持章节的播放器可直接选章。另附的内嵌中文文本轨默认关闭，若播放器自动叠加第二行字幕，可关闭其字幕选项。
- 想在观看时隐藏文字或数据，可打开实时三维版。下文的快捷键和交互操作适用于网页版。

## 实时三维版

**切换语言**　首次打开时，浏览器首选语言为中文（包括简体、繁体中文地区）就显示简体中文，其他语言均显示英文。右上角齿轮中的「语言」只有「中文」和「English」两个选项。手动切换会立即更新界面、字幕、星图、读数和来源说明，保留当前进度、配乐与各项设置。金色唱片的十段原声不变。浏览器允许本地存储时会记住选择，离线文件与网站分别保存偏好。

**锁定操作区**　播放时点右上角的锁形按钮。移动鼠标或轻触屏幕，只会看到解锁按钮。点击画面不会暂停，拖动原进度条区域不会跳转，播放快捷键也会暂停响应。字幕和观测数据保持原来的显示状态。点同一位置或按 Esc 解锁，到片尾自动解锁。

**Cloudflare Pages**　支持用 Wrangler 发版或手动上传 ZIP。访问者在网页内实时观看和选章，无需下载 4K 电影。详见[发布步骤](#发布到-cloudflare-pages)。

**回望太阳系**　按 L 选「回望太阳系」（12:43）。12:51 至 12:54，留意左侧的木星云带和大红斑、右下方的土星环影，以及海卫一落在海王星上的影子。13:00 左右，八条行星轨道完整入画。建议横屏以 1× 播放，按 C 可隐藏字幕。

**木星与大红斑**　按 L 选「木星」（05:48）。先看木卫一和它的影子横过云带。05:57 起镜头跟随大红斑，06:00 前后能看到逆时针运动的浅色云丝，外圈比中心转得更快。按 D 隐藏数据，按 C 隐藏字幕。近景采用朱诺号四组观测，风场和云层高度为延时模拟。

**日球层外**　按 L 选「日球层边界」（11:28），从穿越边界开始看。星图收起后，左下角只保留日球层顶距太阳约 120 AU 的读数。留意远处逐渐变亮的光点，建议打开声音，以 1× 播放。也可从「日球层外」（11:56）直接进入下一章。

<details>
<summary>展开查看日球层外的镜头和声音（含剧情）</summary>

11:56，Astra 号追上旅行者 1 号。此时选章菜单会显示它的名字。交会是模拟情节，位置取自 JPL 的 2026 年 12 月 13 日轨迹预报，距太阳约 172.63 AU。光从那里传到地球约需一天。为突出机身和天线，模型的磁强计桁架和两根细天线各缩短 40%，白色碟面保留实物直径。

12:09.50 至 12:34.63，镜头贴近金色唱片《地球之声》，再缓缓后退。[原唱片的问候](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/)由远及近，又渐渐远去。十种语言依次为韩语、德语、印地语、西班牙语、法语、普通话、英语、日语、俄语和葡萄牙语。12:19.35，保护盖渐隐，普通话响起。12:24.62，能听见用英语问候的孩子。12:43 转入「回望太阳系」。

右下角会随声音标出语种。按 D 可关闭数据和观测提示音，保留问候和配乐。按 C 单独切换左下角字幕。

</details>

## 观看提示

- 从片头开始，留意离塔后逐渐退远的海岸、上下两层云和逐渐变暗的蓝天。字幕上方的 ALT 表示模拟高度。00:46 起能看到助推器分离，01:29 开始环绕地球。
- 按 L 打开「航程总览」，选择「飞行航段」中的「火星 → 灶神星」（04:14）。约 04:24 可见远处的岩块，04:40 前后抵达小行星带，之后从近处掠过的岩块越来越多。
- 从「章节」选择「木星」（05:48）。提示音响起时，右下角逐项显示观测数据。「质量」旁的小字显示「约 318 个地球」，下方保留千克读数。第二行列出自转周期（小时）与公转周期（天）。卫星的公转周期旁会标明绕行的天体。暂停即可看完整读数。
- 从「飞行航段」选择「土卫六 → 土卫二」（07:50），留意土星左上方的冷白光点。约 07:58 起，光点逐渐展开成明亮的冰面，接着可以看到南极的喷流。
- 冥王星一章还会切换到卡戎，柯伊伯带一章观测阿罗科斯。阿罗科斯的质量采用模型估算。20 个天体的[数据口径与来源](./docs/observations.md)和[航程数据](./docs/navigation.md)也收录在离线网页的许可说明中。
- 按 D 切换高度、星图和天体数据，按 C 独立切换字幕。左下角的高度、航程读数和章节字幕都使用全透明背景。配乐和机械声保留，持续气流声和掠过声进一步降低。

## 离线观看

- **实时三维版**只需要 `Astra.html` 这一个文件，约 115.8 MiB。可以单独复制到另一台电脑，断网后从本地磁盘打开。模型、地形、纹理、字体、配乐及许可说明都已内嵌。无需安装 Node.js、开启服务或下载其他素材。
- 推荐在支持 WebGL 2 且已开启硬件加速的桌面浏览器里横屏观看。首次打开需要解码纹理。若系统把文件当作文字或预览打开，请在浏览器中用 `⌘O` 或 `Ctrl+O` 选择该文件。源码目录的 `index.html` 是开发入口。
- 原版 `original/Astra.html` 只在本机保留，方便对照。`docs/` 下的旧图仍对应 8 分 44 秒的原版。

## 播放与选章

第一次观看建议从片头开始，保留 1× 速度。镜头会自动跟随探测器，从一个目标飞向下一个。播放时停止操作约 3.5 秒，控制条自动收起。移动鼠标或轻触画面即可唤回。

连续播放时，每章标题只出现一次。换句时只更新下方的说明，控制条的收起和唤回不改变文字位置。小行星带位于飞往灶神星的途中，标题和航程读数会同时显示。

| 操作 | 按键或入口 |
| --- | --- |
| 播放、暂停、片尾重播 | 空格或 `K` |
| 后退或前进 5 秒 | `←` / `→` |
| 上一章、下一章 | `[` / `]` |
| 航程总览 | 按 `L`，在「章节」和「飞行航段」中选择。点片头下方的天体可直达近掠章节 |
| 界面与字幕语言 | 右上角的「播放设置 → 语言」 |
| 锁定、解锁 | 播放时点右上角锁形按钮，也可按 `Esc` 解锁 |
| 爬升高度、航程与观测数据、观测提示音 | 按 `D`，或在右上角播放设置中切换 |
| 切换章节字幕、静音、全屏 | 依次为 `C`、`M`、`F` |
| 回到起点、跳到片尾 | `Home` / `End` |
| 关闭菜单或章节列表 | `Esc` |
| 速度 | 播放条内选择 0.5× 至 8×，高倍速下部分浏览器会自动静音 |
| 画质与音量 | 右上角设置。默认使用自动画质，流畅度不足可选「均衡」，高性能设备可选「极致」 |

切到其他标签页时会暂停。原生全屏受浏览器和系统控制，若全屏按钮不可用，仍可使用浏览器自身的全屏菜单。

## 航程

前 1 分 29 秒呈现从海滨发射场升空到入轨的全过程。主发动机和两侧助推器依次点火，固定臂释放。约 00:20 开始穿云，地平线逐渐弯曲。约 00:46 助推器脱离，芯一级关机，上面级接力点火，整流罩打开。Astra 号离开适配器，展开太阳翼和磁强计探杆，沿地球轨道飞行一周。

| 片内时间 | 经过的目标 | 可留意的细节 |
| --- | --- | --- |
| 00:00 – 01:29 | 发射、级间分离、释放探测器 | 清晨塔架的照明、喷流、分离后的姿态变化 |
| 01:29 – 02:35 | 地球 → 月球 | 晨昏线与城市灯光、月面撞击坑、远处的地球 |
| 02:35 – 04:40 | 太阳 → 水星 → 金星 → 火星 | 日珥、环形山、浓密的高层云和火星地形 |
| 04:40 – 05:48 | 小行星带 → 灶神星 → 谷神星 | 近处碎石的视差、灶神星不规则的外形 |
| 05:48 – 07:07 | 木星 → 木卫一 → 木卫二 | 大红斑、火山喷发与冰壳裂隙 |
| 07:07 – 08:34 | 土星 → 土卫六 → 土卫二 | 低角度掠过环面、泰坦的橙色霾和冰粒喷流 |
| 08:34 – 10:07 | 海王星 → 海卫一 → 天王星 | 冰原、遥远的蓝色行星和倾斜的光环 |
| 10:07 – 11:28 | 冥王星和卡戎 → 柯伊伯带 | 氮冰平原、双叶形的阿罗科斯 |
| 11:28 – 11:56 | 日球层边界 | 穿过日球层顶，远处出现一个光点 |
| 11:56 – 12:43 | 日球层外 | 留意光点的形状，还有从远处传来的声音 |
| 12:43 – 13:05 | 回望太阳系 | 木星云带、地月系统、两组行星环、主带和外侧的冰质碎屑 |
| 13:05 – 13:30 | 星际空间 | 逐渐缩成光点的太阳、远去的探测器 |

星图基于 2026 年 12 月 13 日 00:00 TDB 的星历快照。航段间距按三维位置计算，探测器的位置由模拟航线给出。影片压缩飞行时间，保留近景构图与艺术光照。回望镜头保留天体方位，分别调整轨道间距、卫星距离和天体大小，行星自转也经过加速。阴影按画面中的相对位置计算。日球层顶取约 120 AU 并采用伪彩色表现。天体影像与测高数据的出处、海岸远景的生成提示词和声音制作方法见[素材说明](./docs/assets.md)。离线时也可在网页的「设置 → 关于任务与影像来源」中保存完整来源及许可文本。

## 发布到 Cloudflare Pages

项目采用 Pages 直接上传，手动发布。推送 Git 提交不会运行发布命令。项目本地安装了 Wrangler，版本由 `package-lock.json` 固定。

### 用 Wrangler 发布

[wrangler.jsonc](./wrangler.jsonc) 使用项目名 `3d-astra-fetector`，发布目录为 `dist-pages/`。使用已有 Pages 项目时，请先核对其名称与生产分支。名称不同时修改配置里的 `name`。登录凭据由 Wrangler 在本机管理，不要写入代码或提交到 Git。

1. 首次使用先完成上面的 `npm ci`。在项目根目录运行 `npx wrangler login`，用浏览器授权。已登录可直接运行 `npx wrangler whoami` 核对账号。
2. 如果账号中还没有这个 Pages 项目，运行 `npx wrangler pages project create 3d-astra-fetector --production-branch main` 创建一次。已有同名项目可跳过此步。
3. 在 `main` 分支运行 `npm run deploy`。它先构建并校验站点，成功后才调用 `wrangler pages deploy`。发布完成后，终端会显示访问地址。

本地检查可执行 `npm run build:pages`。用 `npm run pages:dev` 可在本机启动 Pages 预览。这两条命令都不会发布。静态文件使用内容指纹，配乐约 16 MB，会在首次播放前载入以便直接跳到任意章节。`_headers` 和 `404.html` 随站点发布。详见 [Pages 的 Wrangler 配置](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)和[直接上传说明](https://developers.cloudflare.com/pages/get-started/direct-upload/)。

### 手动上传 ZIP

执行 `npm run build:cloudflare` 生成 `Astra-Cloudflare-Pages.zip`。在 Cloudflare 控制台的 **Workers & Pages** 中选择 Pages 直接上传项目，创建部署并上传该 ZIP。压缩包根目录已有 `index.html`，无需解压。ZIP、影片及单文件离线版均不会进入 `dist-pages/`。发布后可用「航程总览」跳到「回望太阳系」，检查画面与配乐同步。

## 修改与重新构建

以下步骤仅供开发使用。项目采用 Three.js、TypeScript、GLSL 和 Vite。网页版所用素材都在 `public/` 中，重新打包无需获取原始测绘文件。

本机验证使用 fnm 默认的 Node.js 22.19.0。测试和视频脚本需要能直接加载 TypeScript 的 Node.js 版本。新环境首次安装依赖需要已有的 npm 缓存或网络连接。

构建时在项目根目录执行 `npm run build`。此命令更新 `dist/`、许可汇总及单文件 `Astra.html`。运行和传递离线网页版只需保留该 HTML 文件。

| 命令 | 用途 |
| --- | --- |
| `npm run build:pages` | 更新供 Wrangler 发布的 `dist-pages/`，无需安装 ZIP 工具 |
| `npm run build:cloudflare` | 生成 `dist-pages/` 和 Pages ZIP，校验入口、文件数量、大小与压缩包完整性。需要系统的 `zip` 和 `unzip`，不会改写离线 HTML、电影或 `dist/` |
| `npm run test:cloudflare` | 在临时目录解压并用本机 HTTP 服务测试全部章节，模拟 Pages 返回完整音轨的行为。可用 `RATE=8 npm run test:cloudflare -- --flight` 连播全片 |
| `npm run test:navigation` | 核对 20 段飞行的距离、投影、转场、交会构图、木星风场与全片时钟，在 12 种屏幕尺寸下检查回望时的行星、环系与轨道取景 |
| `npm run test:language` | 从离线版检查首选语言、手动切换、偏好保存、存储受限、锁定与解锁、双语下载和英文字幕、星图、读数及问候提示。加 `-- --cloudflare` 检查上传包，也可指定 `MOBILE=1 BROWSER=webkit` |
| `npm run test:greetings` | 使用 FFmpeg 解码混音和十段原声，核对每一句的时间、波形相关性和远近电平 |
| `npm test` | 复制单文件到独立临时目录，断网检查 160 个时刻、20 组天体读数、固定镜头下的云纹运动、旅行者 1 号和唱片的特写、回望时的海卫一投影和土星环，以及字幕、透明面板、声音、选章、拖动与重播 |
| `MOBILE=1 BROWSER=webkit npm test` | 以触控竖屏检查 WebKit。另可选 `BROWSER=firefox` 或默认 Chrome |
| `npm run test:flight` | 从开场播到片尾，逐帧检查 27 个标题的出现次数和位置、69 句说明、观测提示音和问候语顺序，记录帧率。可加 `RATE=8` 加快测试，`LANGUAGE=en` 测试英文版 |

浏览器测试使用 Playwright，优先调用已安装的 Chrome。其他引擎需要对应的 Playwright 浏览器。以上命令不导出视频和预览图。需要重制网页配乐时，可使用 C++17 编译器和带有 libmp3lame 的 FFmpeg 执行 `sh scripts/assets/score.sh`，再重新构建。

### 导出和检查电影

日常修改只更新网页和发布包。仅在明确要求导出视频时才运行下方的电影制作命令。已有电影使用固定中文字幕，网页版的语言和锁定设置只影响实时播放。

先确保 `Astra.html` 与当前源码一致。使用上文的 fnm 环境，准备支持 WebGL 2 和 WebCodecs 硬件 HEVC 编码的 Chrome、C++17 编译器、FFmpeg 和 ffprobe。完整导出需预留约 20 GB 工作空间。

```sh
npm run render
npm run test:video -- --current --layers --decode
```

导出器逐帧驱动三维场景，每帧在 1/120 秒内取样四次，再合成文字和图表。配乐从未压缩的合成音轨生成，混入问候语和观测提示音。封装完成后替换同名 MP4，保留网页版。渲染中断后，保持网页、源码和参数不变，可用 `RESUME=1 npm run render` 从最近的完整片段继续。

视频测试核对画面与声音的时间戳、章节和字幕、十段问候语的波形。`--layers` 从成片抽取 122 个时刻，对照原始字形检查标题、字幕、航程、天体数据和语种。`--decode` 解码整条音轨和每一帧画面，检查黑帧与相邻重复帧。

### 源码索引

语言识别和手动偏好在 `src/language.ts`。界面文案、任务说明、天体描述分别在 `src/messages.ts`、`src/missionNotes.ts` 和 `src/observations.en.ts`。两种字幕共用 `src/mission.ts` 的时间点。锁定状态和输入处理见 `src/main.ts`。来源与许可文本由 `scripts/notices.mjs` 汇总两种语言的素材说明、航程和观测文档，保留相同的许可原文。

修改章节和字幕从 `src/mission.ts` 入手。爬升高度、镜头和云层见 `src/ascent.ts`、`src/clouds.ts` 与 `src/shaders/climb.frag.glsl`。发射场与分离过程见 `src/launch.ts`，探测器见 `src/probe.ts`，自动运镜与近景构图见 `src/choreography.ts`、`src/orbits.ts`。星历坐标和航线时钟见 `src/epoch.ts`、`src/voyage.ts`。远近变化、星图和读数见 `src/cruise.ts`、`src/charts.ts`、`src/navigation.ts`。主带岩块的空间分布见 `src/belt.ts`、`src/debris.ts`。天体读数见 `src/observations.ts`。木星近掠镜头见 `src/jovianPass.ts`。风场、云团输送和多层光照分别见 `src/jovianWind.ts`、`src/jovianWeather.ts` 和 `src/shaders/jovian.glsl`。表面和大气由 `src/shaders/` 中的着色器绘制，电影调色和辉光在 `src/cinema.ts` 中完成。

旅行者 1 号的实体部件在 `src/voyagerModel.ts` 中组装。`src/encounter.ts` 和 `src/voyager.ts` 控制伴飞、跟拍和离场。`src/goldenRecord.ts` 和 `src/shaders/record.frag.glsl` 分别处理唱片组件和金属反光。问候语的剪辑点和显示时刻共用 `src/greetings.ts`，立体声混音见 `scripts/assets/greetings.mjs`。

回望镜头的天体位置、相机和取景范围见 `src/lookback.ts`。太阳的光球、日冕与日珥在 `src/solar.ts` 中绘制。各颗行星、卫星和小天体由 `src/systemBodies.ts` 组装，表面、环系与投影见 `src/shaders/system.frag.glsl` 和 `src/shaders/systemRings.frag.glsl`。轨道、岩块和尘埃分布见 `src/systemDust.ts`，黄道光的积分见 `src/shaders/zodiac.frag.glsl`。

若要从测绘栅格重新生成地形、压缩不规则天体网格或扩充内置中文字库，可参阅[素材制作脚本说明](./scripts/assets/README.md)。
