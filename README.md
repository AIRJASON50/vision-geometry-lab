# 视觉几何实验室

[打开交互教程](https://airjason50.github.io/vision-geometry-lab/) · [双目测深](https://airjason50.github.io/vision-geometry-lab/#4) · [三角测量](https://airjason50.github.io/vision-geometry-lab/#tri) · [多帧联合优化](https://airjason50.github.io/vision-geometry-lab/#9)

29 个可旋转的三维实验。先预测改变一个量会发生什么，播放动画，再切到反例。按住时间轴可以反复看前后两步。手机上单指旋转、双指缩放。

## 先试三个实验

| 在哪里 | 动哪一个量 | 用什么推翻最初的判断 |
| --- | --- | --- |
| 双目深度 | 把视差加 1 px | 在 500 mm 和 860 mm 比较距离偏差 |
| 六路三角测量 | 给一台腕机加 4° 旋转误差 | 加入它后，留出机位的重投影是否变好 |
| 多帧校正 BA | 撤去基线，再沿射线移点 | 同样的像素误差能否对应两个深度 |

全部传感器、观测与三维物体均为教学仿真。通用双目示例采用水平校正、500 px 焦距和 60 mm 基线。每个专题可独立设置参数。研究进展链接到论文和评测协议，页面不会运行这些模型。

## 本地运行

可以直接用浏览器打开 [docs/index.html](docs/index.html)。用 Pixi 从源码构建和预览时运行以下命令。

```sh
pixi run build
pixi run preview
```

浏览器访问 http://127.0.0.1:8000/ 。入口为 `src/main.js`，交互播放器在 `src/player.js`，分步实验在 `src/movie-*.js`，研究卡片在 `src/atlas.js`。修改后重新构建并一起提交静态文件。GitHub Pages 从 main 分支的 docs 目录发布。

Three.js 与 OrbitControls 的许可保留在 [src/vendor/LICENSE](src/vendor/LICENSE) 和生成页面中。教学场景用程序绘制，无远程脚本和统计服务。

## 学习与复查

- [手机试学与改版前后截图](study/README.md)记录了三批独立模拟学生、四轮改动和公开教程对照。

- [按问题选路径](https://airjason50.github.io/vision-geometry-lab/?demo=map)支持课程名、现象和术语搜索。页面中的「下一节」依照完整课程顺序。快速路线会跳过部分专题。
- [闭卷自测](https://airjason50.github.io/vision-geometry-lab/?demo=review)每组 5 题。先在脑中作答，再显示推导。口诀是本教程为检索知识编写的短句，和实验的成立条件一起看。进度仅保存在当前浏览器。
- [怎样检查教程质量](BENCHMARKS.md)记录了参考教程、五轮修改、数值反例和未验证项。研究卡标出年份、数据范围和来源，榜单只代表注明日期的快照。
- 先安装 Chromium 或 Chrome。运行 `pixi run test` 会重新构建，使用临时浏览器配置加载本站并自动检查几何结果。若无法自动定位浏览器，用环境变量 `CHROME` 指定可执行文件。
