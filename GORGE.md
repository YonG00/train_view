# 山河入窗 · 粤北峰林

这段虚构的粤北高铁线路全长约 8.1 公里。以每秒 47 米行驶，到站约 2 分 52 秒。列车停下后可从头播放。主体验为实时渲染的 Three.js 静态网页，运行时无需安装依赖或使用外部服务。

## 本地运行

在包含 index.html 的目录中运行以下命令。

```sh
python3 -m http.server 8176 --bind 127.0.0.1
```

打开 [靠窗座位](http://127.0.0.1:8176/gorge.html)。需要支持 WebGL 和 ES 模块的浏览器。直接双击 HTML 会受到本地文件读取限制。

- 点击「开始旅程」。用鼠标或手指拖动画面，向上拖可低头。双击回正。右上角窗景按钮切换前排和侧窗。
- 底部按钮控制暂停和继续。右上角可以开启列车行驶声，在支持全屏的浏览器上还有全屏按钮。控件在行驶时自动收起，轻触或移动鼠标唤回。
- 点左上角「粤北峰林」跳至指定位置。选景保留当前播放状态。暂停时仍可转头。
- 在地址尾部加 `?view=floor` 查看脚下，`?view=side` 朝向侧窗，`?t=75&view=side` 从第 75 秒看跨江交会。也可以打开 [18 秒转头预览](http://127.0.0.1:8176/gorge-preview.html)，由 Remotion Player 控制镜头，静音循环。

| 里程时间 | 侧窗可见 |
| --- | --- |
| 00:00 | 峰林晨雾、河湾与小船 |
| 00:15 | 水乡石拱桥 |
| 01:15 | 对岸高架上出现另一列高铁，约 01:18 到达拱顶下方 |
| 02:05 | 河汊、稻田与远村 |

## 部署到 GitHub Pages

解压后将内容放入独立仓库的发布根目录，保留 `.nojekyll`、目录层次和许可证。将文件推送到 main 分支，在仓库 Settings → Pages 中选择 Deploy from a branch，选择 main 和 /(root) 后保存。部署完成后访问该页面给出的网址。相对路径支持项目子目录，无需构建命令。

## 代码和素材替换

| 文件 | 用途 |
| --- | --- |
| gorge.html、src/style.css、src/seat.js、src/lens.js、src/soundscape.js | 控件、视角范围、路线跳转和 Web Audio 合成行驶声。要使用自录音，可将 soundscape.js 的噪声缓冲替换为通过 decodeAudioData 解码的本地录音。 |
| src/ride.js、src/coach.js、src/rounded.js | 相机、轨旁护栏以及有厚度的车厢、窗框、桌板、座椅、支架和地板。室内独立渲染，使用更小的近裁剪距离。 |
| src/gorge.js、src/gorge-shaders.js | 构建分块地形网格，计算坡面、田埂、薄雾、水波，并用镜像相机渲染倒影。 |
| tools/build_valley.py、assets/gorge/*.bin | 离线生成近景和远景高程、直射光与环境遮蔽。文件已随包附带。 |
| src/grove.js、src/river-life.js、src/crossing.js | 树枝与叶簇、村落、石桥、小船和跨江列车。修改河道后应同步检查桥址、船位和尾流。 |
| gorge-preview.html、src/preview.jsx、src/preview.bundle.js | 预览和主体验调用同一个渲染函数。只修改场景时无需重打包预览。 |

要改变山势，修改 tools/build_valley.py 的地形函数，在装有 NumPy 和 SciPy 的 Python 环境运行 `python3 tools/build_valley.py`。替换为自有高程时，每个顶点依次写入小端 int16 高度（分米）、uint8 日照、uint8 天空可见度，X 方向连续。网格尺寸、原点和间距要与 src/gorge.js 中的 readGrid 参数一致。可以用同投影的天空全景替换 assets/lake/light.jpg，太阳方位与光色在 src/gorge-shaders.js 和 src/river-life.js 里调整。

若修改转头预览的时间线，可在项目根目录重新构建播放器。

```sh
npm install --no-save react@19.2.0 react-dom@19.2.0 remotion@4.0.544 @remotion/player@4.0.544 esbuild@0.28.1
npx esbuild src/preview.jsx --bundle --minify --format=esm --external:./ride.js --outfile=src/preview.bundle.js
```

## 来源与边界

山体和河道为程序生成，没有使用卫星图、实拍视频帧或生成式图片。天空沿用 [Poly Haven · Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 的 CC0 天空素材，已做色调映射。地貌、建筑和车厢均为模拟。树木使用程序生成的简化叶簇，近看能看出渲染痕迹。渲染像素数设有上限，低帧率设备上模拟时间可能变慢。

Three.js 许可见 src/THREE-LICENSE。预览播放器及相关依赖的许可放在 notices/。主体验不依赖 Remotion。
