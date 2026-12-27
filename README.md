# Jupiter Arcade · 游戏大厅

双击 [index.html](index.html) 打开大厅。用鼠标或触屏点卡片，也可以用方向键选游戏，按 Enter 开始。

## 单独玩一个游戏

每个游戏文件夹都是独立的。复制整个文件夹，打开里面的 `index.html` 就能玩。无需大厅、联网、安装依赖或启动服务器。调试时可以直接修改这个文件夹里的代码，保存后刷新浏览器。

| 游戏 | 直接打开 | 操作与开发说明 |
| --- | --- | --- |
| 3D 贪吃蛇 | [snake3d/index.html](snake3d/index.html) | [升降、转向和历史版本](snake3d/README.md) |
| 机器人对战 | [Battle Bots/index.html](Battle%20Bots/index.html) | [对战规则和测试](Battle%20Bots/README.md) |
| 泡泡龙 · 开发中 | [Bubble Shooter/index.html](Bubble%20Shooter/index.html) | [章鱼练习场](Bubble%20Shooter/README.md) |

建议用新版 Chrome 或 Safari。贪吃蛇需要浏览器开启 WebGL。最高分和闯关进度保存在浏览器允许的本地存储中，换电脑、浏览器或路径时可能从头开始。Git 只同步项目文件。

## 给家长的换机步骤

第一次由家长在新电脑上用 Git 克隆这个仓库。也可以把完整的游戏文件夹直接复制过去。

```sh
git clone https://github.com/lyjiebox/Jupiter.git
cd Jupiter
open index.html
```

换电脑开发前，先确认本机改动已提交并推送。在另一台电脑的主工作区运行 `git status`，工作区干净时用 `git pull --ff-only` 更新。如果两个设备都有独立修改，先保留两边的工作再处理合并。各台电脑的额外工作树、未提交的修改和打包产物不会通过克隆同步。

## 加一个新游戏

1. 在仓库根目录建一个新文件夹，在里面写 `index.html` 和玩法说明 `README.md`。
2. 把图片、声音、字体、脚本和依赖放在游戏文件夹里。先把该文件夹单独复制到别处，断网打开，确认可以玩。
3. 在根目录 `index.html` 的 `nav` 中加一张卡片，在 `arcade/hall.css` 为它配置封面和颜色。再到本页表格中补上链接。
4. 用鼠标、键盘和触屏检查大厅及独立入口。游戏内用浏览器后退返回大厅。

大厅文件在 `arcade/`，只供大厅使用。大厅与机械擂台各自带有 Fusion Pixel 字体和许可。贪吃蛇的 Three.js 许可在 `snake3d/vendor/`。版本管理和协作约定见 [AGENTS.md](AGENTS.md)。
