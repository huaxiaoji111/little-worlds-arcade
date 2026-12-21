# 微光游乐场 6.0 · 二十五界奇旅（完整工作工程）

这是 6.0 的完整可编辑网页游戏工程，不是单独的安装包。全部 25 款游戏、150 个远征关卡、450 枚远征星章和 75 件藏品均包含在内；代码基于 HTML / CSS / JavaScript / Canvas，运行时无需联网、无需服务器、无需游戏框架。音效通过 Web Audio 合成；经典游戏作为内置网页加载。

## Git 仓库与发布成品

本仓库保存完整可维护源码、高清美术、构建工具和测试报告。APK、单文件网页版及完整 ZIP 发布成品单独交付，不重复提交进 Git；可按下方步骤本地构建。私有签名密钥不会进入 Git。

## 直接玩
- 手机：安装此前单独交付的 6.0 原签名 APK（安卓，最低 API 24；无需联网）；或按下文自行构建。
- 电脑：运行 `python build.py web`，再用浏览器打开 build-output/ 内生成的单文件 HTML。
- 工程源码运行：在克隆后的工程根目录打开终端，执行 `python -m http.server 8000 --directory dist`，然后访问 http://localhost:8000/ 。建议用本地 HTTP 方式开发，避免 file:// 对 iframe 和本地存储的限制。

## 编辑入口
| 路径 | 内容 |
|---|---|
| dist/index.html、style.css、deluxe.css、ultimate.css、odyssey.css | 大厅、触屏布局、成长和远征界面 |
| dist/app.js | 游戏调度、输入、暂停、存档和结算 |
| dist/catalog.js、progress.js、odyssey.js | 游戏目录、排行榜、成长和关卡定义 |
| dist/core.js、games.js | 水路花园、深海拾光、霓虹快递及公共算法 |
| dist/action-new.js | 浮光守夜、星尘弹球 |
| dist/strategy-new.js | 月兔面包房、幽谷露营记 |
| dist/puzzle-new.js、crystal-rework.js | 落日鼓点与新版幻晶工坊（后加载的重制类覆盖旧版） |
| dist/new-puzzle.js、new-worlds.js | 月影侦探、星穹棋旅、风之跃岛、微缩工厂 |
| dist/nova-ocean.js | 潮汐航旅、云端航管 |
| dist/nova-cards-shop.js | 星灵牌局、雾岛茶社 |
| dist/nova-logic-builder.js | 星轨列车站、梦境拼画 |
| dist/nova-arcade.js | 引力快航、熔火球场 |
| dist/nova-rogue-craft.js | 森语遗迹、林间农场 |
| dist/legacy/starcore、dist/legacy/alchemy | 星核失控、喵术炼金铺（完整独立源码与音频） |
| dist/*.webp、dist/legacy 内 WebP | 实际游戏用的全部美术素材 |
| android_games_build | Android 壳的 DEX 生成器、二进制 Manifest 生成器、组装、签名、校验工具 |
| test-*.cjs、qa/、tests/ | 可重复执行的逻辑与回归测试 |
| build-output/ | 本地构建后生成的发布成品（Git 忽略） |
| artwork-originals/ | 38 张原始高清 PNG，素材索引见 docs/artwork-index.md |
| docs/ | 审计记录、构建验证及素材索引 |

## 自己打包

### 网页（Windows、macOS、Linux）
安装 Python 3.10 或以上，然后在工程根目录：
```
python build.py web
```
生成 build-output/ 下的单文件 HTML；不依赖网络或外部素材。

### 安卓 APK（Linux / Windows WSL）
本项目 APK 采用原创轻量 WebView 容器，直接生成 DEX 和二进制 Manifest，非 Android Studio/Gradle 工程。需要 Python 3.12（已验证版本）和 cryptography；签名脚本使用 POSIX 文件锁，所以 Windows 建议通过 WSL，macOS 未测试。
```
python -m pip install -r requirements-build.txt
python build.py apk
```
也可以执行 `python build.py all`。输出位于 build-output/。首次签名生成自己的私钥于 .local-signing/（也可使用 --keydir 指定已授权且合适的密钥目录）。不要把私钥上传或公开；自行备份。

**签名说明：**本仓库不包含原始发行签名私钥或发布 APK，仅包含构建所需源码与公开签名校验资料。原签名 APK 已单独交付。默认新生成的签名可以构建独立安装包，但不同签名不能覆盖原先签名的 APK。不要先卸载原版（可能丢失本地进度）；若要和原版并存，需要修改 Android 包名并对应更新校验配置。APK 结构与签名已验证，未承诺真实手机设备安装测试。

## 回归测试（Node.js 18 或以上；开发时使用 Node 24）
从根目录执行：
```
node test-progress.cjs
node test-odyssey.cjs
node test-new-puzzles.cjs
node test-new-worlds.cjs
node test-rhythm-audit.cjs
node test-starcore-audit.cjs
node test-strategy-audit.cjs
node qa/audit-actions.cjs all --multi
node tests/crystal-balance.js 20 200
```
最后几项可能运行数十秒或更久；测试是程序模拟，不等同于真人试玩或设备兼容测试。5.0 实施了自由记录与远征分离和显式通关目标；幻晶工坊的旧分转为历史记录。

## 存档与范围
游戏运行时使用浏览器或 Android WebView 的本地存储，工程包不携带玩家个人存档、云端账户凭据、私有签名密钥或临时预览、缓存文件。本包是 6.0 的完整项目快照，而不是全部历史版本工程。请勿把 build-output 或私钥目录移入 dist，否则会被打包到 APK。

严格验证引力快航和熔火球场，请执行：`node test-nova-arcade.cjs --assert`。

## 6.0 发布验收

包含新旧游戏的完整源代码。发布构建通过了 16 个回归测试脚本和集成检查，25 款游戏注册、150 个远征、450 星章、75 藏品以及运行素材完整性均检查通过。详见 docs/ 中的验证结果。

其他新游戏回归命令：
```bash
node test-backup.cjs
node test-cards-shop.cjs
node test-nova-logic-builder.cjs
node test-nova-ocean.cjs
node test-nova-rogue-craft.cjs
node test-render-smoke.cjs
```

大厅支持七套主题、搜索筛选，并提供本地进度备份/恢复。更新前可主动导出存档副本；完整工程包不携带任何用户个人进度。

保持原包名和原发行证书，适用于之前版本的覆盖更新；实际兼容性仍取决于 Android 系统与原安装签名，未测试真实手机。

## 源码完整性

`SHA256SUMS.txt` 记录当前 Git 初始导入快照（除清单自身外）的 SHA-256 值，可在 Linux/WSL 中运行 `sha256sum -c SHA256SUMS.txt` 校验。docs/ 内发布报告保留原始 6.0 验收记录。

高级发布工具 package_v6.py 需要 Node.js 与构建依赖，用于项目的预检、回归、构建和 ZIP 打包。它默认使用发行证书校验，为防止误签名，拒绝使用不同的证书发布。一般自行构建请使用 build.py。
