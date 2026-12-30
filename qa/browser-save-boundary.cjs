'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function check(browser, url, viewport, offline) {
  const page = await browser.newPage({viewport, hasTouch: viewport.width < 600});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (offline) await page.route('**/*', route =>
      /^(file:|data:)/.test(route.request().url()) ? route.continue() : route.abort());
    await page.goto(url);
    const launch = page.locator('#cards [data-game="luminaries"]');
    await launch.click();
    assert.deepEqual(await page.locator('[data-difficulty]').evaluateAll(
      nodes => nodes.map(node => node.dataset.difficulty)), ['casual', 'normal', 'expert']);
    await page.locator('[data-difficulty="normal"]').click();
    await page.locator('#overlayButtons button').first().click();
    await page.locator('#gameSub').waitFor();
    assert.ok((await page.locator('#gameSub').textContent()).includes('标准'));
    await page.locator('#back').click();
    await page.locator('#overlayButtons button').getByText('确认离开').click();
    const state = await page.evaluate(() => {
      const invalid = {quickClears: {casual: 0, normal: 0, expert: 0}};
      const rejected = ArcadeQuickPlay.complete(invalid, {key: 'luminaries', mode: 'glitch', stage: 3}, 999, true, ArcadeOdyssey.scenario);
      const safe = JSON.stringify(invalid.quickClears) === JSON.stringify({casual: 0, normal: 0, expert: 0});
      const key = 'luminaries';
      const stat = {quickClears: {casual: 0, normal: 0, expert: 0}};
      const scenario = ArcadeOdyssey.scenario(key, 3);
      const completed = [];
      for (let stage = 3; stage <= 6; stage++) {
        const p = {key, mode: 'normal', type: 'scenario', stage, seed: 12345};
        completed.push(ArcadeQuickPlay.complete(stat, p, ArcadeOdyssey.scenario(key, stage).goal, true, ArcadeOdyssey.scenario));
      }
      const record = ArcadeProgress.init({}, ArcadeCatalog);
      record.stats[key].quickClears = stat.quickClears;
      localStorage.setItem('little-worlds-v1', JSON.stringify(record));
      return {completed, quickClears: stat.quickClears, next: ArcadeQuickPlay.plan(key, 'normal', stat, 7), rejected, safe};
    });
    assert.deepEqual(state.completed, [true, true, true, true]);
    assert.equal(state.rejected, false);
    assert.equal(state.safe, true);
    assert.deepEqual(state.quickClears, {casual: 0, normal: 4, expert: 0});
    assert.equal(state.next.stage, 4);
    await page.reload();
    const reloaded = await page.evaluate(() => JSON.parse(localStorage.getItem('little-worlds-v1')).stats.luminaries.quickClears);
    assert.deepEqual(reloaded, {casual: 0, normal: 4, expert: 0});
    assert.deepEqual(errors, []);
    console.log('PASS', viewport.width, offline ? 'network-blocked offline' : 'source',
      'real catalog launch, three-mode picker, cross-band progression and reload');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({
    headless: true, ...(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {}),
    args: ['--no-sandbox'],
  });
  try {
    const url = process.env.ARCADE_URL || 'http://127.0.0.1:8765/';
    for (const viewport of [{width: 390, height: 844}, {width: 360, height: 640}, {width: 1280, height: 900}])
      await check(browser, url, viewport, false);
    if (!process.env.SOURCE_ONLY) {
      const file = fs.readdirSync('build-output').find(name => name.endsWith('网页版.html'));
      assert.ok(file);
      await check(browser, pathToFileURL(process.cwd() + '/build-output/' + file).href,
        {width: 390, height: 844}, true);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
