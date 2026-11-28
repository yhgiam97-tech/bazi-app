# 八字命盘（bazi-app）

一个装在手机上就能用的八字工具：排盘、看流年流月、两人合婚、联合择时，还有十神和地支关系的练习工具。

- **规则公开：** 每条规则和它的出处都在 [RULES.md](RULES.md)，应用里每个评分旁边都有"依据"链接。
- **数据只在本机：** 档案保存在你的浏览器里（localStorage），不上传任何服务器。换设备时用"导出 / 导入"。
- **离线可用：** 在 iPhone 的 Safari 里打开，点"分享 → 添加到主屏幕"，之后可以像 App 一样打开，没有网络也能用。
- **复制给 Claude：** 个人页和合婚页都有按钮，把排盘数据整理成一段文字，可以贴给 Claude 做更深入的分析。

## 功能

| 页面 | 内容 |
|---|---|
| 档案 | 新建、编辑、删除；公历或农历；时辰未知；出生地可搜 260 多个城市（中文、英文、拼音），也可以自己填经度与当时时区，用于真太阳时 |
| 命盘 | 四柱、十神、藏干、纳音、星运、神煞、空亡；总览（日主象意、事业、财富、感情、今年、好年份、宜的颜色方位行业）；地支盘与流年浏览（运势、事业、财富、感情四项，可拖动选年，12 个流月）；大运；事业与财富；配偶星与夫妻宫；五行、强弱打分明细、用神忌神 |
| 合婚 | 两盘对照连线图；四项评分；五行交换表；联合流年；分阶段的行动月历（宜 / 忌） |
| 学习 | 十神速查、地支关系查询（画在地支盘上）、天干关系查询、术语 |
| 设置 | 语言（中文 / English）；有争议的流派各自给出选项，例如子时换日、阴干羊刃、天乙贵人 |

## 重要说明

- **两类规则：** 合冲刑害、十神、神煞等是传统规则，出处见 RULES.md。身强弱、用神、流年评分（含事业、财富）、总览和合婚评分是**本应用的启发式方法**，权重都在 `src/core/config.js`，可以自己调。
- **仅供参考：** 八字合婚只是传统参考，实际相处更重要。

## English

在"设置"或登录页右上角可以切换到英文。英文模式下整个应用都是英文，八字术语同时显示中文，例如 Direct Wealth 正财、Clash 冲；干支保留汉字。"复制给 Claude"的文字也会换成英文。RULES.md 仍是中文。

The app can switch to English in Settings or on the landing page. Every screen and reading is in English, with Bazi terms shown alongside their Chinese (Direct Wealth 正财, Clash 冲); stems and branches stay as characters.

## 开发

不需要构建，纯静态文件。GitHub Pages 直接从 `main` 分支根目录发布。

```
index.html  styles.css  sw.js  manifest.webmanifest  icons/
vendor/lunar.js            6tail/lunar-javascript v1.7.8（MIT），未修改
vendor/qrcode.mjs          kazuhikoarase/qrcode-generator（MIT），未修改，用来生成分享二维码
vendor/jsQR.js             cozmo/jsQR（Apache-2.0），未修改，在没有内置扫码功能的浏览器（如 iPhone）里识别二维码
fonts/                     干支用的 Noto Serif SC Black 子集（SIL OFL 1.1）
src/core/                  排盘与规则引擎（纯函数，不碰 DOM）；i18n.js 和 terms.js 负责中英文
src/ui/                    界面
tests/                     单元测试（在浏览器里跑）与界面冒烟测试
RULES.md                   规则与出处
```

本地运行测试（需要 Python、Playwright 和 Chrome）：

```
python3 tests/run.py          # 单元测试
python3 tests/ui/smoke.py     # 界面冒烟测试：手机和桌面宽度，浅色和深色，外观切换
```

`tests/local/` 用来放个人命盘的对照测试，已被 git 忽略，不会上传。

## 在设备之间传档案

档案只存在各自设备的浏览器里，不上传。要带到另一台设备：
- 在"命盘"页点"分享全部到其他设备"，或某份档案的"…"→"分享到其他设备"。
- 在另一台设备上打开八字命盘，点"扫码导入"扫这个二维码。也可以从相册选一张二维码截图，或者粘贴链接（手机上可以直接调出系统分享发链接）。导入前先预览。
- 也可以存一个备份文件，在另一台设备上用"其他导入方式"打开。

**iPhone 加到主屏幕后要注意：**主屏幕上的应用和 Safari 各存一份数据。用系统相机扫码，链接总是在 Safari 里打开，导入的档案只会出现在 Safari 里。要导入到主屏幕应用，请在应用里点"扫码导入"。Android 上装好的应用一般会直接接住链接。

档案数据压缩后放在链接"#"后面，浏览器不会把这一段发给网站。链接里有生日信息，只发给信任的人。

## 访问密码

打开应用会先看到一个说明页，需要输入访问密码。密码由分享者另行告知，不写在仓库里，代码中只存它加盐后的 SHA-256。这是静态网站上的"软门槛"：可以挡住随手点开的访客，但代码是公开的，不能当作真正的保密手段。每台设备输入一次后会记住。

## 许可

本项目代码的许可证还没有选定。`vendor/lunar.js` 来自 [6tail/lunar-javascript](https://github.com/6tail/lunar-javascript)，MIT 许可，见 `vendor/LICENSE-lunar-javascript.txt`。
