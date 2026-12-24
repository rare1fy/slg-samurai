# 赤松奉行所

幕府监狱经营 SLG 的竖屏视觉预览。主城、大地图、监狱使用同一套控件位置，提供收监与建造制材所两个新手状态，便于检查入口显隐。当前版本只用于视觉与交互布局评审。

![三屏效果图](art/preview/three-scenes.png)

## 版本

| 标签 | 评审内容 |
| --- | --- |
| v0.4.0 | 幕府配色、朱印横卷、家纹与暖帘，沿用三屏分区 |
| v0.3.0 | 立体图标与简化后的蓝色界面试稿 |
| v0.2.0 | 主城、地图、监狱三屏对照和新手显隐样例 |
| v0.1.0 | 初版人物、建筑与场景风格 |

[新手阶段](art/preview/fte.png) · [主城](art/preview/city.png) · [大地图](art/preview/world.png) · [监狱](art/preview/prison.png)

## 查看

安装 Node.js 后运行 `npm ci` 和 `npm run dev`。也可以执行 `npm run preview:art` 生成离线单文件 `index.html`。点右下角切换主城和世界，点斗笠打开监狱。工具栏可查看新手对照或叠加参考布局。其他图标仅演示位置。行楷、楷体使用系统字体，缺少时回退到内嵌圆体。

## 校验

`npm test` 使用本机 Chrome 重新导出三屏与两个新手状态，并测试切换和覆盖层。运行 `npm run build` 生成 `dist/index.html`。公开版本使用独立的预览状态，不包含业务服务、商业配置或完整剧情。

## 资源

场景与图标仅供本项目使用。预览字库使用资源圆体 Resource Han Rounded CN 子集，授权见 [SIL OFL 1.1](art/preview/OFL.txt)。
