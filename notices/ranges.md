# 高程与风景设计

新线路的高程网格取自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，使用 AWS Open Data 的 Terrarium 12 级数据。原始数据的制作方与许可见 [Mapzen 高程数据署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。地图数据署名包括 Mapzen、Mapzen 数据贡献者及 SRTM、USGS 等相应来源。

每个区域用相邻 3 × 2 块瓦片，转换为 768 × 512 个小端有符号 16 位整数，单位为米。文件由 tools/build_ranges.py 生成。运行网页还会读取 assets/ranges/relief.jpg。它由 tools/build_relief.py 使用 NumPy、SciPy 和 Pillow 生成，三个通道分别储存细部起伏、粗尺度高度和局部坡度。开发时可用安装了 NumPy 和 Pillow 的 Python 执行 `python3 tools/build_ranges.py /tmp/train-terrain forest prairie tianshan qinghai badain guilin`，缓存目录不纳入版本控制。

- 桂林漓江选用 x3304–3306、y1754–1755。参考[漓江景区的兴坪黄布倒影介绍](https://www.liriver.com.cn/page/article/zglj.hbdy)与[漓江沿岸景点](https://www.liriver.org.cn/page/article/zjlj.ljjj)。程序调整高程中的低洼河谷，重建江岸与竹筏航迹。
- 大兴安岭选用 x3429–3431、y1362–1363。程序在高程网格上重塑观景山脊、雾凇河湾、冰封河道与雪村缓坡。松枝、落叶松和白桦的深度、积雪与受光材质由 `tools/build_taiga.py` 生成。安装 NumPy、SciPy、Pillow 和 Numba 后可用 `python3 tools/build_taiga.py` 重新生成 `assets/ranges/taiga.webp`。浏览器按地形安放树木，绘制冰缘、倒影、飘雪和极光。冬季河道通过 `src/river-mesh.js` 在水位处切分地形三角形，雪岸和河面使用相同的交点。冰层宽度来自局部水深，流动水纹随时间变化。[冬季雪景视频](https://www.bilibili.com/video/BV1wSyAzkETc/)仅作视觉参考，网站未使用视频中的画面或声音。
- 呼伦贝尔选用 x3408–3410、y1397–1398。草原河道、牧营、羊群和围栏按观景需要编排。
- 新疆天山选用 x3051–3053、y1492–1493。在高程网格上对山脊高度、峰形和谷地做了艺术化调整，并程序化生成冰湖和冰川。雪岭、冰川与山麓林带参考[新疆天山博格达片区](https://czt.xinjiang.gov.cn/xjczt/c115022/202511/f6ade30c0f294188b9449c6d1ef682d0.shtml)。
- 青海湖选用 x3179–3181、y1591–1592。花田和湖岸取景参考[青海人大环湖西路文章](https://www.qhrd.gov.cn/zyfb/qhrd/lnqhrd/2024n/202503/P020250313480031625533.pdf#page=60)。
- 巴丹吉林选用 x3212–3214、y1553–1554。沙脊和丘间湖泊参考[世界遗产中心对巴丹吉林沙漠的介绍](https://whc.unesco.org/zh/list/1638/)。

浏览器会对高程剖面平移、缩放和拼接，并在铁路两侧重建近景。景点名称用于分段观景。线路、车次、河流走向、季节与行驶时间均为模拟。
