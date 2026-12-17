# Astra 云端电影导出

适用于任意台 Ubuntu 24.04 x86_64 渲染机，每台 8 张独立 NVIDIA L20 或 A10。程序按 GPU UUID 分配任务，自动识别型号，无需在主机清单里填写显卡信息。第一台兼任协调机，负责调度、保存片段、混音、封装，也用全部 8 张显卡渲染。所有命令在第一台执行，首台直接调用本地 Docker，无需 SSH 登录自己。单机运行时可省略 `--hosts`，多机时第一行始终代表本机（建议写 `local`），从第二行开始每行一个远程 SSH 别名。

例如，两台八卡 L20 共有 16 张显卡参与渲染。调度器也能识别由 L20 和 A10 服务器组成的集群。为了减少不同 GPU 架构和驱动带来的画面与编码差异，建议同一部影片尽量使用相同型号和驱动版本。

第一台建议配备 500 GiB 云盘，其他机器可从 100 GiB 起按实际用量调整。若首台被回收，调度会停止。建议启用 OSS 备份，保留相同工程和工作镜像，换一台八卡机器作为首台恢复。完成封装并转存成片前请保留第一台。

## 只规划，不渲染

在项目根目录使用项目的 fnm 环境。没有 `.node-version` 时使用 fnm 默认版本，项目已在 Node.js 22.19.0 下检查。新检出项目先运行 `npm ci`。

```sh
eval "$(fnm env --shell zsh)"
if test -f .node-version; then fnm use; else fnm use default; fi
npm run cloud -- plan --hosts scripts/cloud/hosts.example --max-gb 16
npm run test:cloud
```

Bash 中把第一行的 `zsh` 改为 `bash`。省略子命令也只显示计划。以上规划和测试不会连接服务器、启动 Chrome、编码或生成电影。

## 画质与分卷

- 按完整航程输出 3840 × 2160、恒定 60 帧/秒。沿用本机电影的极致画质和每帧四次快门采样，合成中文字幕、星图和读数。音频取自全程未压缩配乐，包含问候语和观测音，输出 44.1 kHz 立体声 AAC 320 kb/s。
- 每张显卡运行一个 Chrome 实例，通过 WebGL 2 合成画面，转换为 BT.709 NV12 后经容器内回环接口交给 FFmpeg 的 `hevc_nvenc`。采用 P6、固定 QP 14 高画质有损编码，禁用 B 帧以便逐帧对齐。不设视频码率或总容量上限。
- 唯一的容量参数 `--max-gb` 默认值为 `16`，即每个 MP4 不超过 16,000,000,000 字节。按封装后的实际字节数判断，装得下时只生成 `Astra-4K.mp4`。超限时依次输出 `Astra-4K-001.mp4`、`Astra-4K-002.mp4` 等。封装超限会退到更早的独立关键帧重新封装，画面直接复制。
- 从第二卷开始，开头 10 秒复用上一卷最后 600 帧，音频也从同一时间点开始。每卷的章节和文本字幕从本卷零点重新计时。例如第一卷止于 30:00，第二卷从全片 29:50 开始，卷内 00:10 接上新内容。重复部分计入本卷大小。若上限过小，连重叠加一组新画面都放不下，程序会停止封装并保留已编码的片段。
- 每组关键帧间隔 2 秒。单卷的完整性检查包括画面分辨率、帧数、视频包时间戳、关键帧、音视频时长、章节、字幕轨及字节数。整套文件验证后才发布。输出目录内 `Astra.m3u8` 按顺序列出可独立播放的 MP4，`index.json` 记录全片起止秒数、重叠帧、新内容起点、文件大小和 SHA-256。播放器连续播放时也会播放重叠部分。

## 准备环境

1. 协调机安装 Docker（含 Buildx）、OpenSSH 客户端、C++17 编译器、FFmpeg 和 ffprobe，建议 FFmpeg 6.1 或更高版本。为临时目录 `.work/cloud/` 预留空间。若编码后的裸视频总量为 V，按至少 2 × V 加两倍单文件上限、音轨、重叠片段和镜像空间估算。举例，平均 100 Mb/s 的两小时画面约为 90 GB，建议预留至少 220 GB 并留意实际增长。最终体积取决于内容。
2. 阿里云可参考[官方 GPU 实例规格](https://help.aliyun.com/zh/ecs/user-guide/gpu-accelerated-compute-optimized-and-vgpu-accelerated-instance-families-1)中的 `ecs.gn8is-8x.32xlarge`（L20）或 `ecs.gn7i-8x.16xlarge`（A10）。按[驱动安装指引](https://help.aliyun.com/zh/egs/installation-guideline-for-nvidia-drivers)选择支持图形加速的驱动，确保容器可以使用 EGL、OpenGL 和 NVENC。需要 Docker、NVIDIA Container Toolkit，并为 Docker 注册名为 `nvidia` 的 NVIDIA 运行时。每台主机运行 `nvidia-smi --query-gpu=uuid,name --format=csv,noheader` 应列出 8 个不同的 GPU UUID，型号为 `NVIDIA L20` 或 `NVIDIA A10`。无需桌面环境。
3. 在协调机的 `~/.ssh/config` 设置主机别名、地址、账户及私钥，确认主机指纹。账户需要非交互 SSH 和运行 Docker 的权限。把 [hosts.example](../scripts/cloud/hosts.example) 复制到 `.work/hosts`，保留第一行 local，仅为后续机器配置 SSH。SSH 会话的标准输出须保持干净。每台远程主机需要支持至少 8 个并发会话。
4. 提前在协调机执行以下命令，刷新离线网页并构建一份 Linux AMD64 工作镜像。构建会下载 Ubuntu 依赖、Chrome、fnm、当前 Node 版本和锁定的 npm 依赖。镜像内包含项目素材，建议在私有环境保存。

```sh
npm run cloud -- image
```

渲染机就绪后，下面两步分别把同一份镜像通过 SSH 分发到其他主机、逐卡检查镜像和工具。已有相同镜像可跳过分发。抢占式实例可提前把镜像放进自定义系统镜像，减少启动等待。

```sh
npm run cloud -- deploy --hosts .work/hosts
npm run cloud -- check --hosts .work/hosts
```

`check` 会核对镜像 ID 和 GPU UUID，每个容器只能看到分配给它的一张卡。随后在 Chrome 空白页检查普通画布和离屏画布的 WebGL 2 渲染器，要求两者都匹配容器内的显卡型号，拒绝软件渲染。FFmpeg 使用正式导出的参数和空输入检查 HEVC NVENC 初始化。检查成功时逐卡显示 UUID、型号、Chrome 版本和 `WebGL2 hevc_nvenc`。该命令不加载航程，不生成视频，也不测量实际吞吐量。

如果 `nvidia-smi` 正常但 WebGL 检查失败，先检查 Docker 的 `nvidia` 运行时和容器中的 NVIDIA EGL 驱动。如果 NVENC 检查失败，检查视频驱动库和 FFmpeg 的 `hevc_nvenc` 支持。正式渲染时会再次核对场景和色彩转换所用的两个 WebGL 上下文。

## 仅在决定开始时执行

以下命令会启动渲染。两小时共 432,000 帧，协调机按全片帧号动态分发 600 个 12 秒任务。每张显卡独占一个容器。首台的片段直接在本机传递，其他主机的片段压缩后经 SSH 回传，校验 SHA-256 后保存。协调机同时制作一次完整音轨。

容器通过标准输出回传二进制视频。启动时用 `--log-driver=none`，避免 Docker 将视频再写一份到系统盘的 JSON 日志。查看进度和报错请看协调机的命令输出。

```sh
npm run cloud -- render --hosts .work/hosts --max-gb 16
```

如需异地留存，可在上面的命令末尾加 `--oss oss://你的桶名/astra`，用实际的英文桶名替换示例。需提前在协调机配置好 `ossutil`。它把作业清单和新接收的片段及校验文件上传到 `<前缀>/<作业哈希>/`。云端只备份中间片段，成片留在协调机。默认不使用 OSS。

## 中断及续跑

- 作业目录为 `.work/cloud/<作业哈希>/`，运行时会打印完整路径。保留源码、锁文件、`Astra.html` 和原 Docker 镜像。更换服务器数或单文件上限不影响片段复用。
- 渲染机断开时，在途任务会回到队列，剩余机器继续。没有可用 GPU 或同一片段连续失败三次时停止。更新主机清单，向新主机分发原镜像，重新执行同一条 `render` 命令。已完成且校验通过的片段自动跳过。不要在同一作业目录同时运行多个协调进程。若异常断电留下 `coordinator.lock`，先核实其中的进程已经退出再移除。
- 从 OSS 恢复时，将对应作业前缀下的 `job.json` 和 `parts/` 下载到同名作业目录，使用相同的工程文件和镜像。缺失或损坏的片段会在续跑时重做。若复用原协调机，保留本地校验通过的片段即可。
- 收到全部片段后程序会打印 `All GPU parts received`，此时 GPU 任务已完成，可释放除第一台之外的渲染机。协调机会继续封装并写入 `movies-<单文件上限字节数>/`，已有同名结果会受到保护。若封装失败或只想调整单卷上限，以下命令只读取已完成的片段并封装，缺少音轨时重建音轨。无需重新绘制或连接渲染机。

```sh
npm run cloud -- assemble --max-gb 12
```
