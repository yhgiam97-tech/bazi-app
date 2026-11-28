# 八字命盘与合婚（bazi-app）

一个装在手机上就能用的八字工具：排盘、看流年流月、两人合婚、联合择时，还有十神和地支关系的练习工具。

- **规则公开：** 每条规则和它的出处都在 [RULES.md](RULES.md)，应用里每个评分旁边都有"依据"链接。
- **数据只在本机：** 档案保存在你的浏览器里（localStorage），不上传任何服务器。换设备时用"导出 / 导入"。
- **离线可用：** 在 iPhone 的 Safari 里打开，点"分享 → 添加到主屏幕"，之后可以像 App 一样打开，没有网络也能用。
- **复制给 Claude：** 个人页和合婚页都有按钮，把排盘数据整理成一段文字，可以贴给 Claude 做更深入的分析。

## 功能

| 页面 | 内容 |
|---|---|
| 档案 | 新建、编辑、删除；公历或农历；时辰未知；出生地经度与当时时区，用于真太阳时 |
| 命盘 | 四柱、十神、藏干、纳音、星运、神煞、空亡；总览（日主象意、事业、财富、感情、今年、好年份、宜的颜色方位行业）；地支盘与流年浏览（运势、事业、财富、感情四项，可拖动选年，12 个流月）；大运；事业与财富；配偶星与夫妻宫；五行、强弱打分明细、用神忌神 |
| 合婚 | 两盘对照连线图；四项评分；五行交换表；联合流年；分阶段的行动月历（宜 / 忌） |
| 学习 | 十神速查、地支关系查询（画在地支盘上）、天干关系查询、术语 |
| 设置 | 有争议的流派各自给出选项，例如子时换日、阴干羊刃、天乙贵人 |

## 重要说明

- **两类规则：** 合冲刑害、十神、神煞等是传统规则，出处见 RULES.md。身强弱、用神、流年评分（含事业、财富）、总览和合婚评分是**本应用的启发式方法**，权重都在 `src/core/config.js`，可以自己调。
- **仅供参考：** 八字合婚只是传统参考，实际相处更重要。

## 开发

不需要构建，纯静态文件。GitHub Pages 直接从 `main` 分支根目录发布。

```
index.html  styles.css  sw.js  manifest.webmanifest  icons/
vendor/lunar.js            6tail/lunar-javascript v1.7.8（MIT），未修改
fonts/                     干支用的 Noto Serif SC Black 子集（SIL OFL 1.1）
src/core/                  排盘与规则引擎（纯函数，不碰 DOM）
src/ui/                    界面
tests/                     单元测试（在浏览器里跑）与界面冒烟测试
RULES.md                   规则与出处
```

本地运行测试（需要 Python、Playwright 和 Chrome）：

```
python3 tests/run.py          # 单元测试
python3 tests/ui/smoke.py     # 界面冒烟测试：手机和桌面宽度，浅色和深色
```

`tests/local/` 用来放个人命盘的对照测试，已被 git 忽略，不会上传。

## 许可

本项目代码的许可证还没有选定。`vendor/lunar.js` 来自 [6tail/lunar-javascript](https://github.com/6tail/lunar-javascript)，MIT 许可，见 `vendor/LICENSE-lunar-javascript.txt`。
