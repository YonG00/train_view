# 旅行 · 和谐号观景之旅

[粤东水乡](https://railview.yonglab.site/) · [南澳海岸](https://railview.yonglab.site/?scene=coast) · [新疆天山](https://railview.yonglab.site/?scene=tianshan) · [大兴安岭](https://railview.yonglab.site/?scene=forest) · [四大景观自动切换](https://railview.yonglab.site/?scene=east&mode=auto&light=sunrise)

左上角的景观卡片来自本项目的实时渲染画面。下方四条线路标为「待完善」，仍可手动选择或通过分享链接打开。[桂林漓江](https://railview.yonglab.site/?scene=guilin&t=104&sound=nature) · [呼伦贝尔](https://railview.yonglab.site/?scene=prairie&view=side&t=41) · [青海湖](https://railview.yonglab.site/?scene=qinghai&view=nose) · [巴丹吉林](https://railview.yonglab.site/?scene=badain&t=104&view=side)

Three.js 在浏览器里实时绘制车厢、八辆编组的列车和沿线风景。默认乘坐单线高架列车，接触网立柱在远离观景窗的一侧。原速每程约 2 分 52 秒，线路和车型均为模拟。每次进入场景都会重新组合云层。海上日出从地平线以下开始，约 96 秒后整个日轮离开海平线。山岬仍会挡住阳光。对比[渔港山坳](https://railview.yonglab.site/?scene=coast&light=sunrise&t=116)和[沙湾晨光](https://railview.yonglab.site/?scene=coast&light=sunrise&t=149)，只有能照到太阳的水面才会出现直射光的亮斑。

点左下角的「模式」可依次切换高架列车、地面列车和自由穿行。在左上角菜单的「模式」页也能直接选择。高架列车可以俯瞰沿途风景。[地面列车](https://railview.yonglab.site/?scene=tianshan&ride=ground&view=nose&speed=0.5&t=35.45)沿低路基行驶，遇到水域通过堤道。[自由穿行](https://railview.yonglab.site/?scene=coast&ride=free&speed=0.5)沿地表和水面前进，隐藏列车与轨道，默认播放自然声，已静音则保持静音。可拖动环顾或点左下角切换方向。

车内视角固定在 02 车 10A。蓝色二等座采用 3+2 布局，坐着的旅客会翻书、滑动手机、打瞌睡或吃零食。点 [看向车厢前方](https://railview.yonglab.site/?view=front&zoom=2) 可查看车端门与旅客信息屏。

想看局部细节，可以从[灯塔与礁岸](https://railview.yonglab.site/?scene=coast&view=side&t=5)、[渔港](https://railview.yonglab.site/?scene=coast&view=side&t=111&zoom=2)或[石桥](https://railview.yonglab.site/?view=side&t=15)开始。

试试[海边日出](https://railview.yonglab.site/?scene=coast&light=sunrise&sound=nature)、[灯塔黄昏](https://railview.yonglab.site/?scene=coast&light=sunset)、[月下跨海桥](https://railview.yonglab.site/?scene=coast&view=train&angle=side&t=77&light=night)或[雨中石桥](https://railview.yonglab.site/?view=side&t=14&weather=rain&sound=nature)。

[车厢内环顾](https://railview.yonglab.site/?view=aisle) · [整列跟拍](https://railview.yonglab.site/?view=train&t=3) · [南澳内陆一侧](https://railview.yonglab.site/?scene=coast&view=train&angle=inland&t=111) · [山脊林海 4×](https://railview.yonglab.site/?view=forest&t=41&zoom=4) · [18 秒转头预览](https://railview.yonglab.site/preview.html)

## 分享和使用指南

前台播放时会自动申请屏幕常亮，静音或隐藏控件也有效。暂停或离开页面时释放，返回前台继续播放时重新申请。可在右上角「？」的「屏幕常亮」查看状态。浏览器不支持或系统省电策略限制时，仍可正常观景，屏幕可能按系统设置休眠。

点上方的分享图标复制一句邀请语和 https://railview.yonglab.site/ 。朋友可以从首页添加到主屏幕。复制受限时可手动复制。旧的带参数链接仍可打开。

声音或画面异常时，点左上角景观名 →「刷新」，再点播放。刷新沿用当前版本，保留进度、景观、天气、时刻、视角、速度和声音选择。「更新」才会安装新版本。

浏览器也会保留上次使用的版本。如果旧版按钮重叠，点不到菜单里的「更新」，可用同一浏览器联网打开[独立更新页](https://railview.yonglab.site/update.html)，点「更新并打开旅行」。它会保留离线景观，更新后回到首页。

托管平台在底部显示提示条时，播放控件会相应上移，关闭提示后恢复。

顶栏的「？」随时可以打开操作、安装和离线说明。手机轻点画面空白处隐藏全部控件，再点一次恢复。拖动、双击和捏合不会切换控件。电脑端移动鼠标可唤回自动淡出的工具栏。

## 安装到手机和离线观景

用 HTTPS 打开[旅行](https://railview.yonglab.site/)，在左上角的景观菜单选择「添加到主屏幕」。Android Chrome 可以通过安装提示或浏览器菜单安装。iPhone 和 iPad 使用 Safari 分享菜单中的「添加到主屏幕」，如果有「作为网页 App 打开」选项，请开启。

从主屏幕打开后，联网点一次「离线保存」，等到显示「已离线保存」再断网。离线包约 18 MB，包含八条景观、车厢和音频。系统清理网站数据后需要重新保存。安装和离线功能需要浏览器支持 Service Worker，开发时可在 localhost 测试。

**手动更新**　打开应用会沿用上次安装的版本。联网启动、回到前台、恢复连接及前台每隔 30 分钟只检查版本清单。检测到新版时，画面会短暂显示「发现新版本」。手动关闭后，同一版本不再弹出，景观名旁保留小圆点。要同步线上版本，请联网点左上角景观名 →「更新」。下载和校验成功后会重新打开当前旅程，保留进度、速度、视角、声音和已离线保存的景观，点播放继续。更新失败时可以继续使用原版本。此前安装的自动更新版会先按旧方式接收本次改动，之后才有「更新」按钮。

## 沿途近景

[石桥行人](https://railview.yonglab.site/?scene=east&view=trail&t=14.6) · [沙滩散步](https://railview.yonglab.site/?scene=coast&view=trail&t=4.12) · [天山冬牧场](https://railview.yonglab.site/?scene=tianshan&view=trail&t=35.45) · [雪林鹿群](https://railview.yonglab.site/?scene=forest&view=trail&t=61.1)

这些近景链接预先对准路边的行人或动物，点「开始旅程」后列车会继续前进，指尖捏合或滚轮可以调整倍率。行走、摆尾和低头等动作跟随旅程时钟，暂停和拖动进度时保持同步。低能见度的风雪和雷阵雨中减少户外活动，夜间牧群和鹿群隐去。

## 南澳海岸与新疆天山

南澳沿线从灯塔礁岸到风车山岬、[跨海长桥](https://railview.yonglab.site/?scene=coast&t=73&view=side)、渔港浮排和[青澳沙湾](https://railview.yonglab.site/?scene=coast&t=152&view=side&light=sunset)。外海长涌和渔船使用同一组波形。近岸的浪峰随岸线弯曲，破碎的泡沫随浪推进、消退。风雨改变浪幅、反光和海水的颜色。

天山全程为冬景，先经过[雪岭冰湖](https://railview.yonglab.site/?scene=tianshan&t=6)，穿过毡房、马群和起伏的云杉林，随后可以看到[黄昏雪峰](https://railview.yonglab.site/?scene=tianshan&t=85&view=side&light=sunset&sound=nature)和[冰川山口](https://railview.yonglab.site/?scene=tianshan&t=144&view=side)。积雪、裸岩和冰川随地形变化。冰湖与陆地共用岸线，水面根据水深呈现不同的冰层与倒影。

## 大兴安岭冬景

[日出 · 云海松岭](https://railview.yonglab.site/?scene=forest&view=side&light=sunrise&t=8&sound=nature) · [白天 · 雾凇河湾](https://railview.yonglab.site/?scene=forest&view=side&t=32&sound=nature) · [车头 · 落雪松林](https://railview.yonglab.site/?scene=forest&view=nose&weather=snow&t=83&sound=nature) · [夜晚 · 北山雪村](https://railview.yonglab.site/?scene=forest&view=side&light=night&t=142&sound=nature)

列车先从高处俯瞰林岛和半封冻的河道，翻过山口，再沿上游的雾凇河湾、白桦林、冰封大弯驶向雪村。开场的河谷和远处山脊经过艺术化调整，方便从座位看清不同距离的景物。

在「时刻」中选日出，晴天能看见晨光沿山脊照进林间。随着行车位置变化，山脊会挡住低角度的光束。选夜晚且天气晴朗时，时刻面板下方会出现「极光」开关，默认开启。雾、云层和降雪会遮住极光，恢复晴天时沿用之前的开关状态。分享链接可加 `&aurora=off` 关闭极光。极光是模拟的观景效果。

## 操作

- 点右上角「速度」展开滑轨，范围为 0.25× 到 2×，每格 0.05×。播放或暂停时均可调整。沿途动画与行程同步，环境声以原速播放。链接中用 `speed` 控制倍速，`ride` 可选 `high`、`ground` 或 `free`。
- 顶栏「天气」按当前线路的天气列表轮换。「景观」会在四条主线中随机选另一条，左上角的景观名可打开完整列表。

- 「景观」面板的「自动切换」默认关闭。开启后按粤东水乡 → 南澳海岸 → 新疆天山 → 大兴安岭循环，每程切换时刻，重游时更换天气。如果正看一条待完善的线路，下一程从粤东水乡开始。新地区的高程取样和设计说明见[地形资料](notices/ranges.md)。
- 固定景观每趟结束会回到同一线路的起点继续播放，时刻按「日出 → 白天 → 黄昏 → 夜晚 → 日出」轮换。天气、视角、倍率和声音模式保持不变。点暂停可以停在当前画面。
- 晴天日出时，太阳从海平面升起。海水颜色和反光随天气变化，雨天能看到车窗上滑落的水滴，也能在海面、河面和鱼塘看到落雨波纹。试试[海上日出](https://railview.yonglab.site/?scene=coast&light=sunrise&t=6)、[风车岬](https://railview.yonglab.site/?scene=coast&view=side&t=37)、[雨中青澳湾](https://railview.yonglab.site/?scene=coast&weather=rain&t=154&view=side&sound=nature)。

- 点左上角的旅程名，分别在「时刻」和「天气」里选择。更换天气会保留时刻，切换时刻也会保留天气。暂停时也能调节。点击画面收起菜单，复制地址即可分享。
- 每条线路有自己的天气菜单。大兴安岭和新疆天山可选晴、阴、雾、飘雪和风雪。巴丹吉林有风沙、沙尘暴，南澳海岸有海雾，桂林漓江有烟雨，粤东水乡有阵雨，呼伦贝尔有流云，青海湖有湖烟。手动重访时保留本次页面里该线路上次的天气。

- 点右下角的声音按钮，可选「列车声」「铁轨声」「自然声」或「静音」。浏览器会记住选择。点「开始旅程」后才播放声音。
- [听老式火车的铁轨声](https://railview.yonglab.site/?sound=rail)。「铁轨声」用 Web Audio 合成老式客车里听到的轮轨声。两对低沉的轮响过后，能听到较远的轮对和车厢回声。默认速度下每组约 1.23 秒，节奏随车速变化，无需下载额外的音频。自由穿行时只提供自然声和静音。
- 「自然声」随景观、时刻和天气变化。南澳清晨可以听到水鸟，夜间留下较柔和的潮声。飘雪有细微的落雪声，风雪会加强远处的阵风。漓江清晨有水声和林鸟，入夜以后鸟鸣渐隐，虫鸣出现。雷阵雨会先闪电再打雷，列车声模式下雷声会减弱。系统选择减少动态效果时，闪电会放缓并降低亮度。自然声模式关闭行车声、提示铃和语音。可以直接试听[粤东溪水与林风](https://railview.yonglab.site/?sound=nature)或[南澳海浪](https://railview.yonglab.site/?scene=coast&sound=nature)。
- 「列车声」包含行车底声、轮轨声和气流声。沿途景名只在车内屏幕上更新。
- 座位固定。拖动画面可水平转一圈，抬头看行李架，低头看桌板和脚下。点左下角「车头」进入车头视角，左右拖动能转一整圈，点「窗景」返回座位。顶部居中的「时刻」前进一档。
- 手机双击画面直接放大到 4 倍，再次双击返回原先的角度和倍率。也支持双指捏合、鼠标滚轮，按 0 恢复 1 倍。
- 乘车时点击顶部「全景」或按 T 俯瞰整列和谐号，再次切换可返回原先的窗景或车头机位。也可在左上角菜单 →「模式」里选机位。可选择[车头前望](https://railview.yonglab.site/?scene=coast&view=nose&t=105)、左右两侧、俯瞰、车尾。按 N 在车头和窗景间切换。1 倍时左右拖动可绕车一周，经过车头或车尾就能看到另一侧。上下拖动可调整高度。返回车内会恢复原来的角度和倍率。
- 点右上角「进度」展开滑轨，拖动时显示当前景点名。再次点同一按钮即可收起。时间按原速行程标注，松手后保留播放或暂停状态、视角和倍率。

## 本地运行

克隆后，在项目根目录运行以下命令。

```sh
python3 -m http.server 8176 --bind 127.0.0.1
```

打开 [本机预览](http://127.0.0.1:8176/)。浏览器需要支持 WebGL 和 ES 模块。静态文件自带运行依赖，无需安装 npm 包或申请 API 密钥。

开发时修改 `src/seat.js` 和各场景模块。首次构建运行 `npm ci`，之后每次发布前运行 `npm run build` 和 `npm test`。构建脚本使用 esbuild 将观景代码合并到 `src/journey.min.js`，更新 `index.html` 版本号和 `pwa-files.js` 离线清单。请将这些生成文件和改动的源码一起提交。浏览器会先加载正在观看的景观，第一帧绘制后再准备离线缓存。

## 项目说明

- [六条新线路的高程和设计参考](notices/ranges.md)。修改 `src/atlas.js` 的高度函数可调整山脉、沙丘与河湖。植被和牧营在 `src/groves.js`，通用地表材质在 `src/biomes.js`。
- 天山的地形和光照分别在 `src/alpine-valley.js` 和 `src/alpine-light.js`。南澳海浪的运动和着色分别在 `src/swell.js` 和 `src/coastal-water.js`。
- `src/stations.js` 中的 `featured` 决定主景观及轮换顺序，其余线路自动列入待完善。菜单缩略图在 `assets/scenes/`，仅用于选择面板。
- [粤东场景、部署与素材来源](EAST.md) 包含文件结构、离线生成方法、地形数据与天空纹理来源。
- [粤北峰林](https://railview.yonglab.site/gorge.html) 为保留的早期场景，见 [峰林版说明](GORGE.md)。
- [G80 车内实录与人物网格](notices/coach-assets.md) 和[自然声录音来源、改动和许可](notices/nature.md)。
- [Three.js 许可](src/THREE-LICENSE) 和 [预览播放器相关许可](notices/) 随项目提供。
