# Jupiter Arcade · 游戏大厅

双击 [index.html](index.html) 打开大厅。用鼠标或触屏点卡片，也可以用方向键选游戏，按 Enter 开始。

## 单独玩一个游戏

每个游戏文件夹都是独立的。复制整个文件夹，打开里面的 `index.html` 就能玩。无需大厅、联网、安装依赖或启动服务器。调试时可以直接修改这个文件夹里的代码，保存后刷新浏览器。

| 游戏 | 直接打开 | 操作与开发说明 |
| --- | --- | --- |
| 3D 贪吃蛇 | [snake3d/index.html](snake3d/index.html) | [升降、转向和历史版本](snake3d/README.md) |
| 机器人对战 | [Battle Bots/index.html](Battle%20Bots/index.html) | [对战规则和测试](Battle%20Bots/README.md) |
| 泡泡龙 | [Bubble Shooter/index.html](Bubble%20Shooter/index.html) | [珊瑚湾历险和章鱼练习场](Bubble%20Shooter/README.md) |
| 彩珠迷阵 | [Marble Maze/index.html](Marble%20Maze/index.html) | [星轨守卫玩法](Marble%20Maze/README.md) |
| 吃豆小兔 | [Bean Bunny/index.html](Bean%20Bunny/index.html) | [树篱迷宫玩法](Bean%20Bunny/README.md) |
| 爆破小狐 | [Blast Fox/index.html](Blast%20Fox/index.html) | [星矿行动玩法](Blast%20Fox/README.md) |
| 拔萝卜 | [Carrot Patch/index.html](Carrot%20Patch/index.html) | [兔兔菜园玩法](Carrot%20Patch/README.md) |
| 双子湾大亨 | [Twin Bay/index.html](Twin%20Bay/index.html) | [双人地产棋玩法](Twin%20Bay/README.md) |
| 推箱子 | [Box Depot/index.html](Box%20Depot/index.html) | [星港仓库玩法](Box%20Depot/README.md) |
| 月光花园 | [Moon Garden/index.html](Moon%20Garden/index.html) | [守夜行动玩法](Moon%20Garden/README.md) |
| 大鱼吃小鱼 | [Coral Feast/index.html](Coral%20Feast/index.html) | [珊瑚海玩法与鱼类图鉴](Coral%20Feast/README.md) |
| 高山打靶 | [Peak Range/index.html](Peak%20Range/index.html) | [20 发挑战玩法](Peak%20Range/README.md) |
| 小猫钓鱼 | [Sunset Lake/index.html](Sunset%20Lake/index.html) | [落日湖钓鱼玩法](Sunset%20Lake/README.md) |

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
