# 车内声音与人物素材

## G80 次列车录音

以下两项原始录音由 [N509FZ](https://commons.wikimedia.org/wiki/User:N509FZ) 制作并发布于 Wikimedia Commons。原作及本项目中由它们改编的两份音频均按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可共享。再使用这些音频时请保留署名、来源和许可链接，注明改动，改编音频按相同许可共享。

- [Arrival announcement of G80 at Beijingxi Railway Station](https://commons.wikimedia.org/wiki/File:Arrival_announcement_of_G80_at_Beijingxi_Railway_Station.ogg) 取自 4.470 至 6.040 秒的车内提示铃。经截取、滤波、音量调整、边缘淡化和重采样，输出为 [g80-bell.wav](../assets/audio/g80-bell.wav)，单声道 24 kHz。
- [Train announcement of G80 after leaving Hong Kong West Kowloon Station](https://commons.wikimedia.org/wiki/File:Train_announcement_of_G80_after_leaving_Hong_Kong_West_Kowloon_Station.ogg) 取自 181 至 238 秒。保留低频行车起伏，用录音的背景频谱重建中高频噪声以抑制原有广播，均衡、交叉淡化和压缩后输出为 [g80-ride.mp3](../assets/audio/g80-ride.mp3)，立体声 24 kHz，约 55 秒。

本项目与铁路运营方无隶属关系。乘车提醒为项目自拟文案，中英文由用户设备朗读。录音作者和铁路运营方均未为本项目背书。

## 人物头部网格

[head.bin](../assets/coach/head.bin) 取自 [MakeHuman hm08 基础网格](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)。截取头部，按米换算，烘焙顶点颜色，合并相近顶点并导出近、远两套三角网格。原网格 Copyright © 2020 Data Collection AB、Joel Palmius、Jonas Hauquier。依据 [MakeHuman 素材许可](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md#c-the-license-for-the-bundled-assets)，该网格采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，本项目对该网格的改编也按 CC0 提供。衣服、姿态、发型、行李及座椅由网页实时构造。
