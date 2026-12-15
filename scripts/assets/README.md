# 素材制作脚本

播放器和常规构建直接使用 `public/` 中的成品资源。这里的工具供修改原始素材时使用。请在项目根目录运行。脚本会更新相应的本地文件，完成后执行 `npm run build` 将改动打包进 `Astra.html`。

## 地形与网格

原始观测文件体积较大，发布版只保留处理后的数据。[素材说明](../../docs/assets.md)列出了对应的 NASA、PDS 和 USGS 产品。需要重算某项时，将对应输入放入 `.work/raw/`。栅格读取器针对下列特定版本和字节布局。

| 运行命令 | 所需输入 | 输出 |
| --- | --- | --- |
| `node scripts/assets/lunar.mjs` | LOLA 64 像素/度 `ldem_64_uint.tif`，本地命名为 `ldem64.tif` | 月面法线和高程，宽 7680 和 3072 像素 |
| `node scripts/assets/terrain.mjs` | MOLA `megt90n000fb.img` 命名为 `mola.img`，MDIS 全球 665 m 第二版 TIFF 命名为 `mdis.tif` | 火星、水星各一张 3840 × 1920 地形图 |
| `node scripts/assets/shapes.mjs` | NASA 模型中的 `vesta.glb`、`arrokoth.glb` | 包含顶点、法线、纹理坐标与索引的两个 `.bin` 网格 |

使用项目的 fnm 环境。前两个脚本还需要 sharp，可将辅助依赖单独装入工作目录。网格转换只使用 Node.js 内置模块。

```sh
eval "$(fnm env)"
if [ -f .node-version ]; then fnm use; else fnm use default; fi
mkdir -p .work/raw
npm install --prefix .work --no-save --package-lock=false sharp@0.35.6
```

## 烟云、声音和字体

- `steam.cpp` 在体素中积分光线，四张烟云粒子图合用一张 640 × 640 的 RGBA 纹理。四个通道分别记录直射、散射、内部发光和不透明度。可用下面的命令重新烘焙。
- `sh scripts/assets/score.sh` 会编译 `score.cpp`，合成《Earthlight》和同步音效，再由 `greetings.mjs` 混入金色唱片的十段原声，将同一条连续的 160 kb/s MP3 写入 `scripts/assets/earthlight/`。`000.bin` 保存开头的 128 KiB（含定位表），后续每块最多 48 MiB。开发、构建和音频测试会按 `index.json` 的字节数与 SHA-256 校验，自动还原为本地的 `public/media/earthlight.mp3`。需要 C++17、上面的 fnm 环境和带 libmp3lame 的 FFmpeg。
- 改动字幕、章节或界面用字后，可以执行 `sh scripts/fonts.sh /path/to/NotoSansSC.ttf`。脚本从项目源码收集字符，使用支持 WOFF2 的 FontTools `pyftsubset` 生成中文字体子集。当前字库使用 [Google Fonts 的 Noto Sans SC](https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/METADATA.pb) [可变字体文件](https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf)，版本为 2.004，原始文件的 SHA-256 为 `a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da`。

```sh
mkdir -p .work
c++ -std=c++17 -O3 -ffast-math -pthread scripts/assets/steam.cpp -o .work/steam
.work/steam > .work/steam.raw
ffmpeg -v error -y -f rawvideo -pix_fmt rgba -s 640x640 -i .work/steam.raw -frames:v 1 public/media/steam.png
```

## 木星云层

在前面配置好的 fnm 环境中运行。除 C++17 和 sharp 外，离线计算相机姿态还需要 Python 3 与 spiceypy。把下列原始文件保存在 `.work/raw/`，常规构建无需这一步。

- 从 [JunoCam PJ07](https://planetarydata.jpl.nasa.gov/img/data/juno/JNOJNC_0005/DATA/RDR/JUPITER/ORBIT_07/) 取 `JNCR_2017192_07C00059_V01` 至 `JNCR_2017192_07C00062_V01` 四组产品的 IMG 和 LBL 文件。校验值见各自标签中的 MD5_CHECKSUM。
- 从 [NAIF 的 Juno 目录](https://naif.jpl.nasa.gov/pub/naif/JUNO/kernels/) 取 `lsk/naif0012.tls`、`pck/pck00010.tpc`、`sclk/JNO_SCLKSCET.00213.tsc`、`fk/juno_v12.tf`、`ik/juno_junocam_v03.ti`、`spk/spk_rec_170608_170728_170803.bsp` 和 `ck/juno_sc_rec_170710_170711_v01.bc`，按原文件名平铺。
- 如要重建全球底图和西侧尾流，另备[卡西尼号 PIA07782](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/) 和[朱诺号 PIA23606](https://science.nasa.gov/photojournal/the-great-red-spot/) 的完整 TIFF 文件，命名为 `PIA07782.tif` 和 `PIA23606.tif`，去掉最后一条命令的 `--weather-only`。

```sh
python3 scripts/assets/junocam.py
c++ -std=c++17 -O3 -ffast-math scripts/assets/junocam.cpp -o .work/junocam
.work/junocam > .work/atmosphere.raw
c++ -O3 -std=c++17 scripts/assets/jets.cpp -o .work/jets
.work/jets > .work/jets.raw
node scripts/assets/jupiter.mjs --weather-only
```

`junocam.py` 按各帧曝光时间输出相机姿态。`junocam.cpp` 把三色扫描投到扁球面，消除坏点并分别合并不同尺度的云层信号。`pj07.jpg` 的三个通道分别存储红蓝比值、云团结构和细云丝的着色参数。`jets.jpg` 存储三种持续时间不同的云层示踪信号。两者都按线性数据采样。播放器再根据风场和镜头方向求出每一帧的云层位置和光照。再次分发时请保留[素材署名](../../docs/assets.md)。

## 星历和配乐时钟

[航程数据说明](../../docs/navigation.md)列出了 `epoch.py` 依赖的星历来源。太阳系配乐时钟从 `src/voyage.ts` 导出。从飞向南门二到飞向 WR 104 的九段星际飞行，时间映射都在 `src/stellarClock.ts` 中。`sh scripts/assets/score.sh` 会先通过 `score-clock.mjs` 生成本次合成使用的时间参数。改动飞行时长后再重制音乐，正常构建直接打包现有音轨。

## 金色唱片问候录音

`scripts/assets/greetings.flac` 保留了从 NASA 录音剪下、合成单声道的十个片段，采用 44.1 kHz、24 位 FLAC 保存。只修改镜头、语种显示时刻或混响时，可以直接重跑 `sh scripts/assets/score.sh`，不需要网络。混音脚本在合成器输出的浮点采样上工作。请勿把已经混入人声的音轨再送入脚本。

若更换语种、原录音的剪辑点或片段次序，先在 `src/greetings.ts` 修改播放时间、语种名、源文件起点和终点（单位均为秒）。用[归档的原录音](https://commons.wikimedia.org/wiki/File:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3)重新提取。脚本会校验 SHA-256，确认文件与剪辑点对应。下列命令在项目根目录、上述 fnm 环境中执行。

```sh
mkdir -p .work/raw
curl -fL 'https://upload.wikimedia.org/wikipedia/commons/7/7a/Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3' -o .work/raw/greetings.mp3
node scripts/assets/greetings.mjs --extract
sh scripts/assets/score.sh
npm run test:greetings
npm run build
```

## 南门二

在上述 fnm 环境下执行 `sh scripts/assets/proxima.sh` 可重制比邻星 d、b 的两张 4096 × 2048 灰度高度场和两枚选章图标。脚本使用 C++17 编译器和 FFmpeg，按固定种子生成假想的地形。高度场只描述相对起伏，表面材质、云层、阴影和大气在浏览器内实时绘制。恒星表面与日珥无需离线生成。

`scripts/assets/centauri-score.hpp` 是《Earthlight》的第二乐章。重建配乐仍用 `sh scripts/assets/score.sh`。若调整到达时间，同时核对 `src/centauri.ts` 中的航段、`src/centauriView.ts` 中的构图、`src/mission.ts` 中的字幕、配乐提示和 `docs/` 中的中英文时间表。

## 巴纳德星

运行 `sh scripts/assets/barnard.sh` 可重制 d、b、c、e 的四张 4096 × 2048 地形图与选章图标。需要 C++17 编译器和 FFmpeg。生成器和比邻星地形共用 `rocky.hpp` 中的球面噪声与撞击模型。红通道保存高度，绿通道划分地质区域，蓝通道分别标出撞击喷射物、火山裂隙、岩层和地表裂纹。保留 4:4:4 采样，避免窄裂隙受到色度抽样影响。所有地形均为艺术设想。

`barnard-score.hpp` 编写《Earthlight》第三乐章。重制整条音轨仍用 `sh scripts/assets/score.sh`。调整飞行时刻时同步更新 `src/barnard.ts`、`src/centauri.ts`、`src/barnardView.ts`、`src/mission.ts` 和乐谱中的时间点。`npm run build:pages` 会将音轨分段写入发布目录，不改变离线文件中的音频。

## 天狼星

光球、星缘和长焦成像由 `src/shaders/` 下的 `sirius.glsl`、`sirius.frag.glsl`、`blueLimb.frag.glsl` 和 `deflection.frag.glsl` 实时计算。选章图标由 CSS 绘制。两颗星都无需制作贴图。

第四乐章见 `sirius-score.hpp`。`score-clock.mjs` 从 `src/sirius.ts` 读取离场、转向、抵达、双星观测和对齐的播放时刻。重制时执行 `sh scripts/assets/score.sh` 和 `npm run test:greetings`。中文版增加汉字后，运行 `sh scripts/fonts.sh` 更新离线字形。普通构建使用现有的配乐与字体。

第五乐章在 `arcturus-score.hpp` 中。大角星的抵达时刻、飞离时刻及调制周期由 `score-clock.mjs` 读取，周期与光球共用 `src/arcturus.ts` 的时间倍率。用 `sh scripts/assets/score.sh` 重制后运行 `npm run test:greetings`。大角星体积场和风束由浏览器按固定种子生成，无额外贴图。

第六乐章在 `cygnus-score.hpp` 中。以双星、蓝超巨星、星风、吸积盘、光子环、喷流和离场的章节时刻为同步点。天鹅座 X-1 的等势面和光线积分表由浏览器离线生成，无需下载额外贴图。

## 仙后座 A

运行时只读取仓库内的 `public/media/cassiopeia.bin`。如要重制，准备 Node.js 22.19、FFmpeg 和约 120 MB 的临时空间。在项目根目录的 fnm 环境中，按下面的文件名保存[钱德拉 2023 年版模型](https://chandra.si.edu/photo/2025/3dmodels/more.html#model23)和韦布的两幅 2000 像素高的 PNG。原作者和影像处理署名见[素材说明](../../docs/assets.md)。

```sh
mkdir -p .work/raw
curl -fL 'https://chandra.si.edu/photo/2025/3dmodels/3dmodels_testprint_casa_2023.glb' -o .work/raw/cxc-2023.glb
curl -fL 'https://assets.science.nasa.gov/content/dam/science/missions/webb/science/2023/04/STScI-01GWQC2N0MCSM6PX1Z6A8FBYQM.png/jcr:content/renditions/2000x2000.png' -o .work/raw/miri.png
curl -fL 'https://assets.science.nasa.gov/content/dam/science/missions/webb/science/2023/12/STScI-01HGGZBZ1WK06H9NMB5WZTZPXD.png/jcr:content/renditions/1746x2000.png' -o .work/raw/nir.png
node scripts/assets/cassiopeia.mjs
```

脚本使用固定随机种子。每条记录 16 字节，共 178,100 条。可指定 `RAW_DIR` 和 `OUTPUT_DIR` 读写其他已有目录。此版文件的 SHA-256 为 `135865e0ba0eafca784931d458d4d9e03fae86f1ca1fdb976cfc7a90b58fdb58`。光回声、激波、丝网和中子星由浏览器实时绘制。三维场景与时间表见 `src/cassiopeiaScene.ts`、`src/cassiopeiaView.ts` 和 `src/cassiopeia.ts`。

第七乐章见 `cassiopeia-score.hpp`。星缘段的频率比从 `src/cassiopeia.ts` 读取。重制配乐后执行 `npm run test:greetings`、`npm run build` 和 `BROWSER=webkit npm test`，核对离线长音轨跨段播放和后段跳转。

## WR 104

第十乐章见 [wr104-score.hpp](wr104-score.hpp)。[score-clock.mjs](score-clock.mjs) 根据 [wr104Flow.ts](../../src/wr104Flow.ts) 里双星的公转相位反算每八分之一圈的时间。「一圈的诞生」目前用 72 秒展示一个周期。调整章节时长或变速曲线后，执行 `sh scripts/assets/score.sh` 同步重制音轨。星面、激波、尘带和粒子由程序生成，正常构建沿用已混音的音轨与内嵌字库。

## 拱门星团

星表方向和 F2 的模型参数分别在 `src/archesCatalogue.ts` 与 `src/arches.ts`。来源见[素材说明](../../docs/assets.md#拱门星团)和[观测说明](../../docs/observations.md#拱门星团与食双星-f2)。改动公转时间时应核对两次偏食、光变曲线与 `score-clock.mjs` 写入的交会时刻。第十一乐章见 `arches-score.hpp`，重制仍使用 `sh scripts/assets/score.sh`。
