# 3D 贪吃蛇

直接打开本目录的 [index.html](index.html)。按 Enter 或点画面开始，吃小蛋糕让蛇长大，避开边界、自己和橙色障碍。每吃掉两个小蛋糕，场地里就会增加一段障碍。

| 操作 | 按键 |
| --- | --- |
| 按蛇头朝向转弯 | ↑ 抬头，↓ 低头，← 左转，→ 右转 |
| 切换视角 | 空格或点「视角」，按全景 → 尾随 → 第一人称循环切换 |
| 暂停或继续 | P |
| 全景旋转和缩放 | 鼠标拖动、滚轮，或触屏单指拖动、双指缩放 |

从全景按一次空格就能试试尾随视角。镜头跟在蛇头后上方，转弯时自动跟着转，能同时看见蛇身和前面的路。

蛇会自动前进，每按一次方向键转 90 度。切换视角或拖动镜头都不会改变转向规则。试试连续点两次 ↑，蛇会先抬头，再转向原来的后方。触屏可用左下角的四个转向按钮。

## 调试

`index.html` 是当前开发入口，初始内容基于 v1.4。历史版本 `index1.0.html` 到 `index1.4.html` 保留各自玩法，都可离线打开。改动后先试开始、转向、暂停和切换视角。复制整个目录时保留 `vendor/`。需要支持 WebGL 的浏览器。

## 本地图形库

`vendor/graphics.js` 是 Three.js 0.160.0 和配套效果的浏览器脚本，许可见 [THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)。只有更新图形库时才需要重新打包。家长可以在本目录运行以下命令，安装过程需要联网。

```sh
npm install --prefix . --no-save --no-package-lock three@0.160.0 esbuild@0.25.12
./node_modules/.bin/esbuild vendor/entry.js --bundle --minify --global-name=SnakeGraphics --format=iife --outfile=vendor/graphics.js
```
