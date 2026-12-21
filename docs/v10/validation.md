# 10.0 验证与复现

- `node preflight.cjs`：72 世界、432 关、1296 星章、216 藏品；全部游戏和专用图像资源检查。
- `node test-dream.cjs --stress`：216 新远征实际输入操作驱动案例；4320 自由随机组合（12×6×3×20）；失败、输入取消、非法操作与生成唯一解。
- `node qa/dream-soak.cjs`：另一独立种子族 21600 组合（12×6×3×100），用于发现稀有生成与动作边界问题。
- `node test-league.cjs`：72 个确定日期的世界/阶段组合实际玩法通关，7 天补赛，随机种子复现、不重复奖励、远征/自由成绩隔离、迁移、备份。
- `node test-render-smoke.cjs`：1449 个全游戏构造、绘制、更新与输入冒烟组合。
- `node qa/dream-raster.cjs`：240 张真实美术画布（216 远征和 24 自由模式画面），需 @napi-rs/canvas。
- `node test-odyssey.cjs` / `test-trails.cjs` / `test-backup.cjs`：全部远征顺序、星路、历史成就、备份与迁移。
- `python package_v10.py --target all`：完整回归、JS 语法、离线单文件内嵌全素材、Android Manifest/DEX/ZIP/签名校验成功后才产生验证记录。
- `qa/browser-v10.cjs`：Playwright + Chromium，3 个视口 47 款 7.0–10.0 新世界，真实鼠标与触摸操作、版本筛选、搜索收藏、远征通关解锁保存、竞技通关奖励与隔离、设置持久性、断网 file://。

模拟可通关不是对玩家成功率的声称，浏览器和 APK 结构验证不代替 Android 真机安装。云端发布测试签名与本地测试签名独立。
