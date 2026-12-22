# 11.0 validation matrix
- `node test-promenade.cjs --stress`: 216 campaign configurations, 4320 seeded free runs; real input through action/pointer/key, deterministic solutions, failure/undo/cancel/reward and migration assertions.
- `node qa/promenade-soak.cjs`: 21600 independent seeded combinations, 100 per game/chapter/difficulty.
- `node test-render-smoke.cjs`: 1701 constructor/HUD/control/draw/update/cancel combinations across the complete catalogue.
- `node qa/promenade-raster.cjs`: 240 real art-backed raster renders; stage picker, active gameplay (updated visible state), six chapters in three difficulty modes.
- `node qa/browser-v11.cjs`: real Chromium, three viewports 390×844, 360×640, 1280×900; open 59 expanded games, pointer/cancel, pause/resume, fits, search/filter/favorite, new luminaries campaign via real taps, continuation stage, old nonogram campaign and historical seeded league actual taps, reward isolation, settings and persistence; offline HTML with network blocked. Run by CI; local environment lacks installed Chromium binary.
- `python package_v11.py --target all`: complete legacy and new regression, executable JS syntax, all asset references, standalone offline HTML, binary manifest and DEX verification, APK v1/v2 structural/cryptographic verification.
- Source SHA-256 includes full repository snapshot, except the manifest of hashes itself. APK and release HTML have separate release SHA-256.
- Android real device testing and official signing identity are not part of this preview.
