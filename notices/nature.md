# 自然声录音与处理

自然声使用以下公开的环境录音和浏览器本地合成的立体声风声。录音根据画面选配，并非在模拟线路上采集。录音作者与本项目无隶属关系。

| 网页音频 | 录音、作者与许可 | 原文件在构建目录中的名称 | 选段 |
| --- | --- | --- | --- |
| [雪岭风](../assets/audio/snow.mp3) | Fabricio Cardenas 的 [Abisko Turiststation at night – Wind and snow](https://commons.wikimedia.org/wiki/File:20221229_-_Abisko_Turiststation_at_night_-_Wind_and_snow.wav)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | abisko.wav | 第 2 至 42 秒 |
| [松涛](../assets/audio/pine.mp3) | W.carter 的 [Wind in Swedish pine forest at 25 mps](https://commons.wikimedia.org/wiki/File:Wind_in_Swedish_pine_forest_at_25_mps.ogg)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | pine.ogg | 第 6 至 49 秒 |
| [云雀](../assets/audio/lark.mp3) | Guido Gerding 的 [XN Alauda arvensis](https://commons.wikimedia.org/wiki/File:XN_Alauda_arvensis.ogg)，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | lark.ogg | 第 3 至 39 秒 |
| [水鸟](../assets/audio/gull.mp3) | Ryan Hodnett 的 [Black-headed Gull (Chroicocephalus ridibundus) – Bærum, Norway 2021-04-03](https://commons.wikimedia.org/wiki/File:Black-headed_Gull_%28Chroicocephalus_ridibundus%29_-_B%C3%A6rum%2C_Norway_2021-04-03.mp3)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | gull.mp3 | 第 1 至 19 秒 |
| [江湖拍岸](../assets/audio/lap.mp3) | Dsw4 的 [Water on Rocks](https://commons.wikimedia.org/wiki/File:Water_on_Rocks.ogg)，安大略湖岸录音，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [lap.ogg](https://upload.wikimedia.org/wikipedia/commons/8/8a/Water_on_Rocks.ogg) | 第 93 至 127 秒 |
| [海浪](../assets/audio/tide.mp3) | Luftrum 的 [Oceanwavescrushing](https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg)，[原作页面](https://freesound.org/people/Luftrum/sounds/48412/)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | [waves.ogg](https://upload.wikimedia.org/wikipedia/commons/f/f1/Oceanwavescrushing.ogg) | 第 10 至 50 秒 |
| [流水](../assets/audio/stream.mp3) | stephan 的 [Welling rivulet in the woods](https://commons.wikimedia.org/wiki/File:Welling_rivulet_in_the_woods.ogg)，PDSounds，作者已将作品放入公有领域 | [river.ogg](https://upload.wikimedia.org/wikipedia/commons/a/a4/Welling_rivulet_in_the_woods.ogg) | 第 0.25 至 10.25 秒 |
| [林间风声与鸟鸣](../assets/audio/grove.mp3) | nille 的 [20090610 0 ambience](https://commons.wikimedia.org/wiki/File:20090610_0_ambience.ogg)，PDSounds，作者已将作品放入公有领域 | [forest.ogg](https://upload.wikimedia.org/wikipedia/commons/0/0a/20090610_0_ambience.ogg) | 第 10 至 42 秒 |
| [蝉鸣](../assets/audio/summer.mp3) | Ngguls 的 [蝉鸣](https://commons.wikimedia.org/wiki/File:蝉鸣.ogg)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | [field.ogg](https://upload.wikimedia.org/wikipedia/commons/9/90/%E8%9D%89%E9%B8%A3.ogg) | 第 8 至 20 秒 |

雪岭风、松涛、云雀和水鸟的改编音轨分别按上表标注的原许可共享。九段音频都经过截取、滤波、动态控制、音量调整、首尾交叉淡化和 MP3 编码。网页按场景改变各轨的音量，略微降低播放速率。海浪录音的原作者注明现场有极远处的船只。再分发湖岸、海浪录音及其改编版本时，请保留作者、原作链接、许可与改动说明。

四个时刻分别调整风、波浪、水流、林鸟、蝉和夜虫的音量。海雾和夜色下，水声、风声分别经过低通滤波。南澳海岸在灯塔、渔港和沙湾附近混入水鸟声，入夜后保留拍岸声。粤东阵雨随行程起伏，漓江烟雨更轻。雷阵雨时暂停鸟鸣和虫鸣，收进密雨、阵风与滚雷。夜虫声、落雪颗粒、阵风和雨雷声由浏览器本地合成。雷声与闪电共用行程计时，列车声模式下听到的雷声较轻。静音、暂停和切换天气会停止余雷。

## 更换与重建

网页直接读取已打包的音频，部署时无需下载原录音。要重新生成，请把表中的原文件按所列名称保存在同一目录，在项目根目录运行以下命令。需要 NumPy 和带 libmp3lame 的 FFmpeg。

```sh
python3 tools/build_ambience.py /path/to/recordings
```

修改 `tools/build_ambience.py` 中的选段后，同步调整 `src/nature.js` 的循环周期。MP3 两端分别预留 0.25 秒连续信号，播放时取中间的完整周期，避开编解码带来的空白。更换素材时请同步更新署名和许可。

大兴安岭冬季沿线用林间风、松涛和风雪声分段混合。列车靠近雾凇河湾的开放水面时才加入溪流声，冰封大弯和雪村保持安静。飘雪时压低风声，风雪时增强阵风。雪林各时刻均关闭夏虫和林鸟声。
