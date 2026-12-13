# 山河入窗 · 粤东窗景

场景选取深圳北出发、经惠州和汕尾到潮汕的旅行方向。山脊使用粤东高程切片，近处河道、村镇、桥梁、田地和列车由程序构造。把多个地区的地形过渡压缩在 8.1 公里之内，全长约 2 分 52 秒。没有逐公里对齐铁路，也没有使用沿线视频、卫星彩图或生成式图片。

## 运行

在包含 index.html 的目录执行以下命令。

```sh
python3 -m http.server 8176 --bind 127.0.0.1
```

访问 [实时车厢](http://127.0.0.1:8176/)。需要 WebGL 和 ES 模块。直接双击 HTML 可能会阻止本地模块和地形加载。运行不需要安装前端依赖或申请密钥。

## 看整列车和山坡

点击右上角「整列」或按 T 切换到本车的外部跟拍，点击「车内」或再次按 T 返回。车内和外部视角共用同一行驶时钟。来回切换时分别记住观察方向与倍率。外景为 8 辆编组的概念模型，两端为流线型驾驶室，沿高架双线行驶。它没有对应特定量产车型或实际车次。

在外景 1 倍下，左右拖动可在车头、侧面和车尾之间转动，上下拖动调整观察高度。点倍率按钮放大近端车头，滚轮或双指可以指向局部放大。放大后拖动平移视线。按 0 回到 1 倍，1 倍时双击恢复车头斜前方的取景。

## 选站与声音

站名顺序参考[厦深铁路沿线站点](https://www.gaotie.com.cn/tielu/xiashen.html)。为便于在短程演示中看到多种景观，时间、停站和景色按体验重新编排。中途只播报到站，不模拟刹车、上下客或真实站台。到终点停止行驶。

| 演示时间 | 车站 | 窗外景观 |
| --- | --- | --- |
| 00:00 | 深圳北 | 山前水乡 |
| 00:15 | 惠阳 | 河畔石桥 |
| 00:41 | 惠东南 | 山脊林海 |
| 01:15 | 汕尾 | 跨江交会 |
| 02:05 | 普宁 | 稻田村落 |
| 02:26 | 潮阳 | 鱼塘与镇街 |
| 02:52 | 潮汕 | 平原远山 |

点「开始旅程」开启行车声。右下角可预先静音，播放中控件淡出时可轻触唤回。手动选站和自动经过站点都会显示文字提示并更新车内电子站牌。手动选站在暂停时也会单独提示，重新播放时不重复报站。

声音开启时有两声提示和浏览器中文朗读，语音效果取决于设备及浏览器提供的中文语音。没有可用语音时仍可看字幕和听提示音。若看到「重试声音」，请轻触该按钮。18 秒独立预览保持静音。

## 坐在窗边看风景

- 鼠标或单指水平拖动可连续转动 360°，上下拖动可看顶灯和脚下。点左下角「车厢」看过道、行李架和对侧窗，点「回正」回到初始朝向。观察点始终在同一靠窗座位。对侧窗用反向行驶的同一套三维地形单独渲染，和实际两侧的地理位置没有一一对应关系。右上角窗景按钮把视线转向侧窗或回到默认坐姿。左上角「粤东窗景」可跳到七个车站，除终点外保留原先的播放状态。「山脊林海」面向山腰，使用 3 倍，其余位置自动切到侧窗和 1 倍视角。
- 电脑上把指针放到想细看的景物上，向前滚动放大，反向缩小。手机上用两根手指张开或捏合。相机设置为 1 到 4 倍，室内外和水面倒影使用同一镜头倍率。
- 点右上角倍数循环切换 1、2、3、4 倍。也可按 +、− 逐步调整，按 0 恢复 1 倍。手机双击画面从 1 倍到 2 倍，快速连点三下到 4 倍，再次双击或三击恢复原先取景。电脑鼠标双击优先还原倍率，在 1 倍时双击回到默认朝向。转到俯仰极限时缩放中心会受坐姿限制。
- 可以先暂停，再放大看远处的景物。列车运行时，近物在高倍视角中扫过得更快。鼠标移动或轻触会唤回自动收起的控件。右下角调节声音，右上角开启全屏。浏览器不支持全屏时该按钮隐藏。
- [18 秒转头预览](http://127.0.0.1:8176/preview.html) 用本地 Remotion Player 播放同一套实时场景，使用固定镜头时间线和静音预览。自由交互在首页。

| 试看片段 | 本机入口 |
| --- | --- |
| 车头到车尾 | [整列跟拍](http://127.0.0.1:8176/?view=train&t=3) |
| 高架与山林 | [正侧面](http://127.0.0.1:8176/?view=train&angle=side&t=37) |
| 山坡细节 | [第 41 秒，4 倍](http://127.0.0.1:8176/?view=forest&t=41&zoom=4) |
| 侧窗河湾与渡船 | [第 3 秒，2 倍](http://127.0.0.1:8176/?t=3&view=side&zoom=2) |
| 对岸村屋 | [起点，4 倍](http://127.0.0.1:8176/?view=village&zoom=4) |
| 跨江交会 | [第 77.9 秒，2 倍](http://127.0.0.1:8176/?t=77.9&view=side&zoom=2) |
| 鱼塘与镇街 | [第 146 秒](http://127.0.0.1:8176/?t=146&view=side) |
| 看向过道 | [车内环顾](http://127.0.0.1:8176/?view=aisle) |
| 车厢地板 | [向下看](http://127.0.0.1:8176/?view=floor) |

## 部署到 GitHub Pages

把解压后的文件按原目录结构放到单独的 GitHub 仓库，保留 .nojekyll、资源和许可文件。推送到 main 后，进入 Settings → Pages，选择 Deploy from a branch、main 和 /(root)，保存并打开生成的网址。网页支持部署到项目子路径。压缩包内也保留了 [旧版峰林场景](gorge.html)。只部署粤东版时可以不上传 tools、gorge.html、gorge-preview.html 和 assets/gorge。

## 项目组成与修改

| 文件 | 内容 |
| --- | --- |
| index.html、src/style.css、src/cabin-ui.css、src/seat.js | 界面、行驶时钟、起停与全屏 |
| src/stations.js、src/announcer.js | 车站及景观时间表、字幕、中文语音。可修改 stops 数组编排模拟停站。 |
| src/lens.js、src/taps.js、src/ride.js | 镜头角度、滚轮和双指手势、焦距、近景护栏与渲染顺序 |
| src/train.js、src/framing.js | 八节编组、流线型车头截面、车身材质、转向架、高架桥和外景镜头取景 |
| src/forest.js、assets/wood/canopy.bin、tools/canopy.py | 林冠实例、光照数据和离线生成脚本 |
| src/coach.js、src/saloon.js、src/rounded.js | 弧形车窗、玻璃反光、座椅、桌板、连续地板和车内显示屏 |
| src/gorge.js、src/gorge-shaders.js | 分块地形、空气透视、稻田、水波与反射相机 |
| src/grove.js、src/town.js、src/countryside.js | 树木和投影、村镇建筑、乡间道路、电杆和飞鸟 |
| src/river-life.js、src/crossing.js | 小船、拱桥与跨江列车 |
| src/soundscape.js | Web Audio 低频车体声、立体声气流和经过接触网支柱的微弱起伏。改为录音时可在此使用 decodeAudioData 并复用主增益。 |
| tools/build_east.py、tools/build_valley.py、tools/dem/ | 离线地形生成工具与原始高程切片。网页直接使用 assets/east/ 内已构建的文件。 |
| preview.html、src/preview.jsx、src/preview.bundle.js | Remotion 镜头预览，主体验不加载播放器 |

调整山脊或水网时修改 tools/build_east.py，在具备 NumPy、SciPy 和 Pillow 的环境中运行 `python3 tools/build_east.py`。每格存小端 int16 高度（分米）、uint8 日照、uint8 环境遮蔽。地表网格以 5 米和 20 米间距插值，原始高程采样间距约 35 米。修改网格规格要同步更新 src/gorge.js。河道改动还需要检查桥位、船位、村镇和鸟群。树木为按空间位置排列的程序化叶簇，放大时仍会呈现简化痕迹。

粤东山坡的植被按实际地表高程、坡向、日照和空间分布生成。林冠的曲面网格沿坡面重叠，大尺度明暗与林冠内部透光分开计算。运行时读取 assets/wood/canopy.bin 中的天空可见度、太阳透射、叶色变化和覆盖率 4 个通道，每个通道为 uint8。离线重建时在装有 NumPy、SciPy 和 Numba 的环境运行 `python3 tools/canopy.py`。重建不是部署步骤。山林使用简化的簇状几何，田边近树仍有面片，放大时不具备每根枝条的独立几何细节。

只调整三维场景无需重新构建播放器。修改预览时间线后可运行以下命令。

```sh
npm install --no-save react@19.2.0 react-dom@19.2.0 remotion@4.0.544 @remotion/player@4.0.544 esbuild@0.28.1
npx esbuild src/preview.jsx --bundle --minify --format=esm --external:./ride.js --outfile=src/preview.bundle.js
```

## 地形取样、参考和许可

- [广东地理概况](https://www.gdhmo.gov.cn/gaikuang/content/post_70421.html) 和 [汕尾自然地理](https://www.shanwei.gov.cn/shanwei/swsq/swfm/zrdl/content/post_1246481.html) 说明区域内山地、丘陵和冲积平原共存。参考方向见 [广汕高铁途经地区](https://www.gdhmo.gov.cn/xwzx/hzjl/shfz/content/mpost_75579.html) 和 [厦深铁路粤东段沿线地区](https://www.progressingeography.com/EN/abstract/article/1007-6301/36591)。
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 于 2026-12-13 从 AWS Open Data 读取。采用 Terrarium z12 的 10 个切片。惠东一带 x3353–3354 / y1779–1780，汕尾一带 x3360 / y1780–1781，潮汕一带 x3374–3375 / y1771–1772。局部横向压缩、平滑、拼接，重建近处平原与水网，补充小尺度地形。坐标不作导航用途。
- Mapzen 全球 GMTED2010 和 SRTM 数据来自美国地质调查局，全球 ETOPO1 数据来自美国国家海洋和大气管理局。见 [完整来源及许可](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 天空使用已做色调映射的 [Poly Haven · Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，CC0。可用同投影的自有天空纹理替换 assets/lake/light.jpg。
- Three.js 许可在 src/THREE-LICENSE，Remotion Player 和其他播放器依赖许可在 notices/。
