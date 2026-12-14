# 高程与风景设计

新线路的高程网格取自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，使用 AWS Open Data 的 Terrarium 12 级数据。原始数据的制作方与许可见 [Mapzen 高程数据署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。地图数据署名包括 Mapzen、Mapzen 数据贡献者及 SRTM、USGS 等相应来源。

每个区域用相邻 3 × 2 块瓦片，转换为 768 × 512 个小端有符号 16 位整数，单位为米。文件由 tools/build_ranges.py 生成。运行网页只需要 assets/ranges/ 下的二进制文件。开发时可用安装了 NumPy 和 Pillow 的 Python 执行 `python3 tools/build_ranges.py /tmp/train-terrain forest prairie`，缓存目录不纳入版本控制。

- 大兴安岭选用 x3429–3431、y1362–1363。秋林和溪谷参考[大兴安岭地区行政公署的五花山介绍](https://www.dxal.gov.cn/dxal/c100145/202410/c13_294584.shtml)。
- 呼伦贝尔选用 x3408–3410、y1397–1398。草原河道、牧营、羊群和围栏按观景需要编排。

浏览器会对高程剖面平移、缩放和拼接，并在铁路两侧重建近景。景点名称用于分段观景。线路、车次、河流走向、季节与行驶时间均为模拟。
