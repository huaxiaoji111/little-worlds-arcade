# 9.0 验证范围和复现方式

- `node preflight.cjs`：60 世界、360 关、1080 星章、180 藏品及全游戏元数据。
- `node test-horizon.cjs --stress`：234 个远征操作驱动案例、4680 个自由随机组合（13 游戏 × 6 关 × 3 难度 × 20 种子）。标准模式为 468 个自由随机组合。模拟成功不意味着所有玩家一次通关。
- `node test-trails.cjs`：6 星路、30 项目标、星章判断、一次性领取、防重复、8.0 迁移与备份恢复。
- `node test-render-smoke.cjs`：1197 个构造/绘制/更新/输入冒烟组合。
- `node qa/horizon-raster.cjs`：真实图像 Canvas 260 次渲染（234 个远征和 26 个自由模式画面）。
- `node test-odyssey.cjs` 和 `node test-backup.cjs`：远征解锁、藏品、成就、主题和存档跨版本兼容。
- `python package_v9.py --target all`：完整测试套件、JS 语法、独立 HTML 内嵌素材、APK 二进制 Manifest/DEX/签名与 SHA256 校验。
- `qa/browser-v9.cjs`：需要 Playwright/Chromium，验证 3 个视口、35 个新增世界（7/8/9.0）、版本筛选、搜索/收藏、星路入口、真正的鼠标/触摸通关与解锁、刷新保存、暂停、无横向溢出及断网离线包。由 GitHub Actions 执行并按实际通过状态写入 release 验证记录。

本地无 Android 真机，未验证设备安装性能和不同系统 WebView 行为。流水线用独立生成的测试签名证书，不是原发行证书。
