# 山河入窗 · 粤东窗景与南澳海岸

场景选取深圳北出发、经惠州和汕尾到潮汕的旅行方向。山脊使用粤东高程切片，近处河道、村镇、桥梁、田地和列车由程序构造。把多个地区的地形过渡压缩在 8.1 公里之内，全长约 2 分 52 秒。没有逐公里对齐铁路，也没有使用沿线视频、卫星彩图或生成式图片。

这里介绍粤东与南澳的设计。新线路的高程范围、生成工具和来源见[五条新线路](notices/ranges.md)。

## 运行

在包含 index.html 的目录执行以下命令。

```sh
python3 -m http.server 8176 --bind 127.0.0.1
```

访问 [实时车厢](http://127.0.0.1:8176/)。需要 WebGL 和 ES 模块。直接双击 HTML 可能会阻止本地模块和地形加载。运行不需要安装前端依赖或申请密钥。

## 看整列车和山坡

点击右上角「整列」或按 T 切换到和谐号的外部跟拍，点击「车内」或再次按 T 返回。点「车头」或按 N 可以向前看。车内和外部视角共用同一行驶时钟。来回切换时分别记住观察方向与倍率。外景为 8 辆编组的概念模型，两端为流线型驾驶室，沿高架双线行驶。它没有对应特定量产车型或实际车次。

在外景 1 倍下，左右拖动可以绕车一周，从车头或车尾转到另一侧，上下拖动调整观察高度。点倍率按钮放大近端车头，滚轮或双指可以指向局部放大。放大后拖动平移视线。按 0 回到 1 倍，1 倍时用鼠标双击恢复车头斜前方的取景。

## 时刻与天气

在首页点左上角的旅程名，展开时刻和天气选项。选择立即生效，切换线路会保留时刻、天气和播放状态。手机竖屏打开海岸时，默认朝海面多转一点，便于同时看到灯塔和海平线。已经手动转头或放大时会保留原取景。

| 链接参数 | 可用选项 | 默认 |
| --- | --- | --- |
| `scene` | `east`、`forest`、`prairie`、`tianshan`、`qinghai`、`badain`、`coast` | `east` |
| `mode` | `fixed` 固定观景、`infinite` 无限穿越 | `fixed` |
| `light` | `sunrise` 日出、`day` 白天、`sunset` 黄昏、`night` 夜晚 | `day` |
| `weather` | `clear` 晴天、`cloud` 阴天、`fog` 雾天、`rain` 雨天、`storm` 暴雨 | `clear` |

所有线路均支持四种时刻与五种天气自由组合。开始时可任选时刻，固定观景模式每趟结束后自动按日出、白天、黄昏、夜晚的顺序进入下一时刻。线路、天气、声音、视角和倍率保持不变，双语提醒继续按本次打开页面后的累计播放时间计时。晴天日出的太阳从海平面升起，使用经过压缩的模拟时间。天气会改变云层、能见度、近岸与深水的底色、海面反光和浪高。雨天在车窗视角显示滑落和折射的水滴，外景跟拍只保留雨丝。夜间可看到村落窗灯、桥灯和列车灯光。

可以直接打开[海边黄昏](https://yong00.github.io/train_view/?scene=coast&light=sunset)、[夜间跨海](https://yong00.github.io/train_view/?scene=coast&t=77&light=night&view=train&angle=side)和[雨中石桥](https://yong00.github.io/train_view/?view=side&t=14&weather=rain&sound=nature)。

## 选景与声音

左上角可选七条旅程。无限穿越按菜单顺序轮换线路，每程进入下一个时刻，重游时根据该线路上次的天气轮换晴、阴、雨、雾、暴雨。展开菜单后，可拖动「旅程进度」回看，当前视角与缩放保持不变。回看只调整行驶位置，双语提醒仍按累计播放时间触发。每程为连续的 8.1 公里，约 2 分 52 秒。切换时从新路线起点开始，保留视角、缩放、声音及起停状态。下一处景点采用「下一站」字样，只在车内液晶屏和车端 LED 更新，经过或切换时不插播语音，也不弹出提示。

| 旅程 | 车窗外的变化 |
| --- | --- |
| [粤东窗景](https://yong00.github.io/train_view/) | 山前水乡、河畔石桥、山脊林海、跨江交会、稻田村落、鱼塘镇街 |
| [大兴安岭](https://yong00.github.io/train_view/?scene=forest) | 白桦、落叶松、秋色河谷 |
| [呼伦贝尔](https://yong00.github.io/train_view/?scene=prairie) | 曲水、牧营、羊群 |
| [新疆天山](https://yong00.github.io/train_view/?scene=tianshan) | 草甸、云杉、雪岭 |
| [青海湖](https://yong00.github.io/train_view/?scene=qinghai) | 油菜花、湖岸浅滩、水鸟 |
| [巴丹吉林](https://yong00.github.io/train_view/?scene=badain) | 沙丘、沙脊、海子 |
| [南澳海岸](https://yong00.github.io/train_view/?scene=coast) | 红灯塔和礁岸、风车山、跨海长桥、渔港浮排、浅水沙湾 |

南澳海岸参考[汕头市文旅部门滨海游指引](https://english.shantou.gov.cn/english/livingtourism/touristresorts/guide/content/post_1728927.html) 中的南澳大桥、启航广场灯塔、风电场及青澳湾。风车岬和渔港的山脊分别取自南澳岛高程网格的不同区域，沿山坡布置植被，在水线附近布置礁石。内陆侧用另一个方向的高程剖面衔接林带、村落和田地。近岛、沙滩与沿海高架由程序生成，视距与比例经过调整，景点顺序和高铁线路均为虚构。可直达 [灯塔](https://yong00.github.io/train_view/?scene=coast&view=side&t=5)、[风车山](https://yong00.github.io/train_view/?scene=coast&view=side&t=39)、[跨海桥](https://yong00.github.io/train_view/?scene=coast&view=side&t=77) 和 [沙湾](https://yong00.github.io/train_view/?scene=coast&view=side&t=152)。

右下角可选「列车声」「自然声」「静音」。首次默认列车声。浏览器允许时会保存手动选择。链接参数 `sound=nature`、`sound=train` 或 `sound=mute` 可以指定打开时的声音模式。开始播放需用户点击。

自然声模式下关闭列车声、提示铃和双语提醒。粤东河畔以流水为主，进入山林后树叶和鸟声渐强，田野里加入轻微的蝉鸣。海岸沿线用海风、碎浪和港湾水声过渡。相邻景点在切换时间前后各 5 秒内平滑过渡。拖动进度条或换线路会跳转到对应的声音组合。各段录音按线路加载，下载前先播放轻风。雨天和暴雨会在浏览器里合成立体声雨声，减少虫鸣和鸟声，转晴后雨声渐隐。

列车声模式下混合播放行车底声、轮轨声和气流声。左上角菜单可单独关闭双语乘车提醒。按实际播放时间计算，第 18 秒欢迎乘车，第 108 秒提醒手机静音。切换线路不会重播欢迎词。暂停、退到后台或关闭提醒会取消正在播的提示。重新开始完整旅程后再计时。

行车底声和提示铃使用 G80 车内实录改编。中英文由设备语音引擎分段朗读，缺少对应语音时跳过该语言。若看到「重试声音」，请轻触该按钮。18 秒独立预览保持静音。详见[车内声音与人物素材](notices/coach-assets.md)。

## 车内布置

[铁路 12306 座号图](https://www.12306.cn/index/images/seatmap/seat01.jpg) 用于参考 02 车的 18 排 90 席。以蓝色二等座照片为外观参考，组合了白色头巾、暖色灯带、开放式行李架、车端隔断和悬挂屏。人物为三维演示模型。保持过道空闲，近处旅客会翻书、滑动手机、打盹或抬手吃零食。坐姿固定在 10A，只有自己面前的桌板处于打开状态。

## 坐在窗边看风景

- 鼠标或单指水平拖动可连续转动 360°，上下拖动可看顶灯和脚下。点左下角「车厢」看过道、行李架和对侧窗，点「回正」回到初始朝向。观察点始终在同一靠窗座位。对侧窗和整列视角使用相同的内陆地形与位置，切换视角时列车沿同一个方向行进。右上角窗景按钮把视线转向侧窗或回到默认坐姿。左上角可切换旅程。
- 电脑上把指针放到想细看的景物上，向前滚动放大，反向缩小。手机上用两根手指张开或捏合。相机设置为 1 到 4 倍，室内外和水面倒影使用同一镜头倍率。
- 点右上角倍数循环切换 1、2、3、4 倍。也可按 +、− 逐步调整，按 0 恢复 1 倍。手机双击画面直接放大到 4 倍，再次双击恢复原先角度和倍率。双指捏合可连续缩放。电脑鼠标双击优先还原倍率，在 1 倍时双击回到默认朝向。转到俯仰极限时缩放中心会受坐姿限制。
- 可以先暂停，再放大看远处的景物。列车运行时，近物在高倍视角中扫过得更快。鼠标移动或轻触会唤回自动收起的控件。右下角调节声音，右上角开启全屏。浏览器不支持全屏时该按钮隐藏。
- [18 秒转头预览](http://127.0.0.1:8176/preview.html) 用本地 Remotion Player 播放同一套实时场景，使用固定镜头时间线和静音预览。自由交互在首页。

| 试看片段 | 本机入口 |
| --- | --- |
| 车头到车尾 | [整列跟拍](http://127.0.0.1:8176/?view=train&t=3) |
| 另一侧的村落与山坡 | [南澳内陆](http://127.0.0.1:8176/?scene=coast&view=train&angle=inland&t=111) · [粤东内陆](http://127.0.0.1:8176/?view=train&angle=inland&t=83) |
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
| src/stations.js、src/announcer.js | 七条旅程的景名、车内显示和双语提醒。修改 journeys 中的 points 即可调整景名与对应时间。 |
| src/lens.js、src/taps.js、src/ride.js | 镜头角度、滚轮和双指手势、焦距、近景护栏与渲染顺序 |
| src/train.js、src/framing.js | 八节编组、流线型车头截面、车身材质、转向架、高架桥和外景镜头取景 |
| src/forest.js、assets/wood/canopy.bin、tools/canopy.py | 林冠实例、光照数据和离线生成脚本 |
| src/coach.js、src/saloon.js、src/rounded.js | 弧形车窗、玻璃反光、座椅、桌板、连续地板和车内显示屏 |
| src/travellers.js、assets/coach/head.bin | 三维乘客及动作，远处使用精简网格。 |
| src/climate.js、src/sky.js、src/weather.js | 太阳、月光、云层、大气雾化、雨丝及玻璃上的雨滴折射 |
| src/ripples.js | 世界坐标下的落雨水花、扩散波纹、反射扰动，海面和内陆水面共用。 |
| src/vehicles.js | 跨海桥上两股车流的几何、行驶路径及批量绘制。 |
| src/swell.js | 五组方向波驱动三维水面，船体和尾流共享波浪参数。近岸叠加向岸涌动的碎浪。 |
| src/horizon.js | 日出和黄昏时，按太阳方位把三维地面高度投影到水面，预计算各点的遮挡仰角。只在方位改变时更新。屋顶、树梢和桥梁等小物体不计入该网格。 |
| src/itinerary.js | 固定观景与无限穿越的轮换顺序 |
| src/inland.js、src/headlands.js | 两条线路的内陆地形、田地和村落，南澳渔港与风车岬的高程取样、山体遮光与植被定位 |
| src/coast.js、src/fishing.js | 南澳山体、海水反射、碎浪、灯塔、风机、渔船与尾流、跨海桥和沙湾 |
| tools/build_coast.py、assets/coast/nanao.bin | 海岛远山高程与坡面日照 |
| src/landscape-data.js、tools/pack_landscapes.py | 共享天空与地形读取、打包压缩资源 |
| src/gorge.js、src/gorge-shaders.js | 分块地形、空气透视、稻田、水波与反射相机 |
| src/grove.js、src/town.js、src/countryside.js | 树木和投影、村镇建筑、乡间道路、电杆和飞鸟 |
| src/river-life.js、src/crossing.js | 小船、拱桥与跨江列车 |
| src/soundscape.js | Web Audio 声音模式、行车声、立体声气流、交会起伏和提示铃。 |
| src/nature.js、tools/build_ambience.py | 自然声混音、录音循环和音量渐变。更改景点数量或顺序时同步调整 mixes。详见[自然声录音与处理](notices/nature.md)。 |
| tools/build_east.py、tools/build_valley.py、tools/dem/ | 离线地形生成工具与原始高程切片。网页直接使用 assets/east/ 内已构建的文件。 |
| preview.html、src/preview.jsx、src/preview.bundle.js | Remotion 镜头预览，主体验不加载播放器 |

调整山脊或水网时修改 tools/build_east.py，在具备 NumPy、SciPy 和 Pillow 的环境中运行 `python3 tools/build_east.py`。每格存小端 int16 高度（分米）、uint8 日照、uint8 环境遮蔽。地表网格以 5 米和 20 米间距插值，原始高程采样间距约 35 米。修改网格规格要同步更新 src/gorge.js。河道改动还需要检查桥位、船位、村镇和鸟群。树木为按空间位置排列的程序化叶簇，放大时仍会呈现简化痕迹。

粤东山坡的植被按实际地表高程、坡向、日照和空间分布生成。林冠的曲面网格沿坡面重叠，大尺度明暗与林冠内部透光分开计算。运行时读取 assets/wood/canopy.bin 中的天空可见度、太阳透射、叶色变化和覆盖率 4 个通道，每个通道为 uint8。离线重建时在装有 NumPy、SciPy 和 Numba 的环境运行 `python3 tools/canopy.py`。重建不是部署步骤。山林使用简化的簇状几何，田边近树仍有面片，放大时不具备每根枝条的独立几何细节。

重建海岸远山时，在安装 NumPy、Pillow 和 SciPy 的环境运行 `python3 tools/build_coast.py /tmp/nanao-dem`。脚本将下载或复用该目录中的 9 张高程切片，裁出岛体，去除低于水位的数据，计算日照。输出 768 × 337 个采样点，每点两个字节，依次为以 2.25 米为单位的高度与光照强度。绘制时横纵网格间距为 16.4 米和 8 米，风车岬的高度采样值乘以 0.68 后向两端逐渐降到海平面以下。调整这些比例时需要同步调整山体采样、树冠和风机位置。

**改动高程或树冠文件后执行 `python3 tools/pack_landscapes.py`。** 运行时优先请求同名 `.bin.gz`，旧浏览器和加载失败时回退到原始 `.bin`。发布时保留两份，并用 `node --test tests/*.mjs` 核对解压数据和桥位。

只调整三维场景无需重新构建播放器。修改预览时间线后可运行以下命令。

```sh
npm install --no-save react@19.2.0 react-dom@19.2.0 remotion@4.0.544 @remotion/player@4.0.544 esbuild@0.28.1
npx esbuild src/preview.jsx --bundle --minify --format=esm --external:./ride.js --outfile=src/preview.bundle.js
```

## 地形取样、参考和许可

- [广东地理概况](https://www.gdhmo.gov.cn/gaikuang/content/post_70421.html) 和 [汕尾自然地理](https://www.shanwei.gov.cn/shanwei/swsq/swfm/zrdl/content/post_1246481.html) 说明区域内山地、丘陵和冲积平原共存。参考方向见 [广汕高铁途经地区](https://www.gdhmo.gov.cn/xwzx/hzjl/shfz/content/mpost_75579.html) 和 [厦深铁路粤东段沿线地区](https://www.progressingeography.com/EN/abstract/article/1007-6301/36591)。
- [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 于 2026-12-13 从 AWS Open Data 读取。采用 Terrarium z12 的 10 个切片。惠东一带 x3353–3354 / y1779–1780，汕尾一带 x3360 / y1780–1781，潮汕一带 x3374–3375 / y1771–1772。局部横向压缩、平滑、拼接，重建近处平原与水网，补充小尺度地形。坐标不作导航用途。
- 2026-12-14 从同一 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 数据集读取南澳岛及周边 Terrarium z12 瓦片，范围为 x3378–3380、y1772–1774，保留南澳岛南侧观景方向的山脊。
- Mapzen 全球 GMTED2010 和 SRTM 数据来自美国地质调查局，全球 ETOPO1 数据来自美国国家海洋和大气管理局。见 [完整来源及许可](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。
- 天空使用已做色调映射的 [Poly Haven · Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，CC0。可用同投影的自有天空纹理替换 assets/lake/light.jpg。
- Three.js 许可在 src/THREE-LICENSE，Remotion Player 和其他播放器依赖许可在 notices/。
