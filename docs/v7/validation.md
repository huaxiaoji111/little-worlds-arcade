# 7.0 本地验收记录

## 已运行并通过

- node preflight.cjs：35 游戏、210 关卡、630 星章、105 藏品；全部元数据、构造器、资源文件存在。
- node test-frontier.cjs：10×6×3 = 180 项真实游戏状态机操作驱动成功通关，失败分数、重复结算、输入及 6.0 迁移检查。对弈允许多种策略重试，不代表首次操作即可获胜。
- node test-render-smoke.cjs：672 个构造、HUD、控制、绘制、更新、输入取消组合，包括旧游戏。
- node qa/frontier-raster.cjs：真实 Canvas 渲染 10 个自由章节选择器、10 个活动画面与全部 60 个关卡，载入新增精灵和背景。不是浏览器测试。
- python package_v7.py --target all --keydir <临时测试签名目录>：17 个回归脚本全部通过，内联 JS 语法检查、73 个 WebP 全部嵌入离线 HTML、APK 111 个 assets 与源码一致、Manifest 包名/版本与权限校验（0 权限）、APK v2 自签名与 SHA256 检查通过。

构建文件名、字节数、SHA256 与临时测试证书指纹见 validation.json；私钥未写入仓库。签名、构建环境不同可能改变二进制哈希。

## 未验证

环境未提供可用 Chromium，浏览器预览受到本地文件访问限制，因此没有宣称真实 Playwright 浏览器冒烟通过；qa/browser-frontier.cjs 可在具备 Playwright/Chromium 的开发机执行。未在实体 Android 设备安装，未测试原证书覆盖安装。原发行私钥不在仓库，自签名 APK 无法直接覆盖原版，必须先导出存档再按设备情况处理安装。建议合并或发布前人工检查桌面/手机 WebView 触控、声音、暂停和备份恢复。
