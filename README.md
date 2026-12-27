# 洗毯日记 · Rug Rush

拖动刮吸器，把积水推向毯边。试试在「珊瑚浅湾」快推、急停，再到「落日山谷」逆着高低圈绒慢慢回拉，感受阻力的变化。

A first-person rug cleaning game with 19 rugs, five settings and an endless mode. Runs in the browser with WebGL and a Canvas 2D fallback. The interface is in Chinese.

**[MIT 开源代码](LICENSE) · [美术、角色与音效的使用范围](ASSETS.md)**

![极光雪峰、金羽孔雀和秋日列车的地毯纹样](dist/loom6.png)

## 本地试玩

下载并解压仓库，或运行以下命令。需要 Python 3，无需安装游戏依赖。

```sh
git clone https://github.com/terese1993-lang/rug-rush.git
cd rug-rush
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

用浏览器打开 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)。Windows 上也可以把 `python` 换成 `py`。游戏会读取本地图像像素，请通过 HTTP 运行。

## 怎么玩

| 操作 | 触屏或鼠标 | 键盘 |
| --- | --- | --- |
| 推拉与横移 | 在毯面上拖动 | WASD 或方向键 |
| 定点打泡、刷洗或冲水 | 按住不动 | 按住空格 |
| 切换到下一道工序 | 点亮起的工具 | 空格 |
| 加力或恢复正常力度 | 点右下角工具按钮 | B |
| 查看整张地毯 | 点「全毯」，再点目标位置 | M 打开 |
| 暂停或返回 | 点暂停键或关闭按钮 | P 或 Esc |

点左上角地毯名称或右上角四格图标选关。点左下角小地图可以定位漏洗区域。无尽模式会重新组合图案、污渍、尺寸和清洗步骤，洗完自动换毯。

通关记录、无尽累计张数和偏好保存在当前浏览器的 `localStorage` 中。不同网址和设备之间不共享记录。刷新会重新开始当前地毯。部分触摸设备支持振动，可在暂停菜单中关闭。

## 代码导览

游戏入口是 [dist/index.html](dist/index.html)。所有依赖和素材都在 `dist/` 内，无需构建、后端、账号或 API 密钥。

| 文件 | 用途 |
| --- | --- |
| `game.js`、`overview.js` | 游戏循环、关卡、输入、进度和全毯定位 |
| `loom.js`、`venues.js` | 地毯尺寸、无尽模式拼花、场景地面和光照 |
| `motion.js`、`contact.js` | 刮头惯性、阻力、接触范围和毯面水膜 |
| `water.js`、`liquid.js` | 水花轨迹、落点、二次飞溅与折射 |
| `workshop.js`、`tools.js` | 清洗工序、工具绘制和交互 |
| `surface.js` | 污渍、纤维、透视与渲染 |

增加关卡时，在 `levels`、`jobs`、`widths` 的末尾按相同顺序追加数据，更新场景分组与图集加载逻辑。已有存档按关卡下标保存，请保留原有顺序。

## 授权

源代码和文档采用 [MIT 许可证](LICENSE)。随附的插画、角色设计和音效仅供随本项目试玩，具体范围见 [ASSETS.md](ASSETS.md)。发布自己的版本前，请替换这些素材或单独取得授权。

Code and documentation are MIT licensed. The included art, character designs and sound effects are provided for playtesting this game under [separate terms](ASSETS.md).
