# 山河入窗 · 粤东窗景

[开始旅程](https://yong00.github.io/train_view/) · [整列跟拍](https://yong00.github.io/train_view/?view=train&t=3) · [山脊林海 4×](https://yong00.github.io/train_view/?view=forest&t=41&zoom=4) · [18 秒转头预览](https://yong00.github.io/train_view/preview.html)

从靠窗座位望出去，沿途经过惠东的河湾、汕尾的桥和潮汕的稻田。Three.js 在浏览器里实时绘制车厢、八辆编组的列车和沿线风景。场景使用粤东高程数据，压缩并重新组合了沿途地形。全程约 2 分 52 秒，线路和车型均为模拟。

## 操作

- 点击「开始旅程」，拖动画面转头。右上角的窗景按钮可直接转向侧窗。
- 点击「整列」或按 T 切换到外部跟拍。1 倍下拖动画面看车头、侧面和车尾。返回车内会恢复原来的观察方向和倍率。
- 指向感兴趣的位置，用滚轮或双指放大，最高 4 倍。按 0 还原倍率。
- 从左上角「粤东窗景」跳到指定路段。可以暂停观察，也可以开启声音和全屏。

## 本地运行

克隆后，在项目根目录运行以下命令。

```sh
python3 -m http.server 8176 --bind 127.0.0.1
```

打开 [本机预览](http://127.0.0.1:8176/)。浏览器需要支持 WebGL 和 ES 模块。静态文件自带运行依赖，无需安装 npm 包或申请 API 密钥。

## 项目说明

- [粤东场景、部署与素材来源](EAST.md) 包含文件结构、离线生成方法、地形数据与天空纹理来源。
- [粤北峰林](https://yong00.github.io/train_view/gorge.html) 为保留的早期场景，见 [峰林版说明](GORGE.md)。
- [Three.js 许可](src/THREE-LICENSE) 和 [预览播放器相关许可](notices/) 随项目提供。
