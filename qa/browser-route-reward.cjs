'use strict';

const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function check(browser, url, viewport, offline) {
  const page = await browser.newPage({viewport, hasTouch: viewport.width < 600});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (offline) {
      await page.route('**/*', route => /^(file:|data:)/.test(route.request().url())
        ? route.continue()
        : route.abort());
    }
    await page.goto(url);
    await page.locator('#cards .card').first().waitFor();
    const routeState = await page.evaluate(() => {
      const first = ArcadeQuickPlay.plan('luminaries', 'normal', {quickClears: {normal: 0}}, 12345);
      const next = ArcadeQuickPlay.next(first, true, (key, stage) => ArcadeOdyssey.scenario(key, stage));
      const failed = ArcadeQuickPlay.next(first, false, (key, stage) => ArcadeOdyssey.scenario(key, stage));
      const terminal = ArcadeQuickPlay.next({...first, stage: 6}, true, (key, stage) => ArcadeOdyssey.scenario(key, stage));
      return {first, next, failed, terminal, rewardNext: ArcadeQuickPlay.reward(next), rewardFirst: ArcadeQuickPlay.reward(first)};
    });
    assert.equal(routeState.first.stage, 3);
    assert.equal(routeState.next.stage, 4);
    assert.equal(routeState.next.streak, 1);
    assert.equal(routeState.next.seed, (12345 + 0x9e3779b9) >>> 0);
    assert.deepEqual(routeState.rewardNext, {xp: 5, coins: 2});
    assert.deepEqual(routeState.rewardFirst, {xp: 0, coins: 0});
    assert.equal(routeState.failed, null);
    assert.equal(routeState.terminal, null);

    const launch = page.locator('#cards [data-game="luminaries"]');
    await launch.press('Enter');
    await page.locator('#overlayButtons button').first().waitFor();
    assert.equal(await page.locator('#overlay').isHidden(), false);
    assert.deepEqual(errors, []);
    console.log('PASS', viewport.width, offline ? 'network-blocked offline' : 'source',
      'deterministic route reward, no-bonus guard and real catalog launch');
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {}),
    args: ['--no-sandbox'],
  });
  try {
    const url = process.env.ARCADE_URL || 'http://127.0.0.1:8765/';
    for (const viewport of [{width: 390, height: 844}, {width: 360, height: 640}, {width: 1280, height: 900}]) {
      await check(browser, url, viewport, false);
    }
    if (!process.env.SOURCE_ONLY) {
      const fs = require('node:fs');
      const path = require('node:path');
      const {pathToFileURL} = require('node:url');
      const file = fs.readdirSync('build-output').find(name => name.endsWith('网页版.html'));
      assert.ok(file, 'offline build is required');
      await check(browser, pathToFileURL(path.resolve('build-output', file)).href,
        {width: 390, height: 844}, true);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
