'use strict';

const assert = require('node:assert/strict');
const {readdirSync} = require('node:fs');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

async function check(browser, url, viewport, offline) {
  const page = await browser.newPage({viewport, hasTouch: viewport.width < 600});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const filter = name => page.locator('#filters [data-filter="' + name + '"]');
  const favorite = key => page.locator('#cards [data-fav="' + key + '"]');
  const launch = key => page.locator('#cards [data-game="' + key + '"]');
  const focusIs = async (selector, message) => {
    assert.equal(await page.locator(selector + ':focus').count(), 1, message);
  };

  try {
    if (offline) await page.route('**/*', route => {
      return /^(file:|data:)/.test(route.request().url()) ? route.continue() : route.abort();
    });
    await page.goto(url);
    const buttons = page.locator('#cards [data-fav]');
    await buttons.first().waitFor();
    const keys = await buttons.evaluateAll(elements => elements.slice(0, 3).map(e => e.dataset.fav));

    for (const key of keys) {
      await favorite(key).press('Space');
      assert.equal(await favorite(key).getAttribute('aria-pressed'), 'true');
      await focusIs('#cards [data-fav="' + key + '"]', 'favorite toggle must keep keyboard focus');
    }

    await filter('favorite').press('Enter');
    assert.equal(await buttons.count(), 3);
    await favorite(keys[1]).press('Space');
    await focusIs('#cards [data-fav="' + keys[2] + '"]', 'removing the middle item must focus its successor');
    await page.keyboard.press('Space');
    await focusIs('#cards [data-fav="' + keys[0] + '"]', 'removing the last-position item must focus its predecessor');
    await page.keyboard.press('Space');
    assert.equal(await buttons.count(), 0);
    await focusIs('#filters [data-filter="favorite"]', 'empty favorites must return focus to the category button');

    await filter('all').press('Enter');
    await launch(keys[1]).press('Enter');
    assert.equal(await page.locator('#overlayButtons button:focus').count(), 1, 'keyboard launch must focus an intro action');
    await page.locator('#back').press('Enter');
    await focusIs('#cards [data-game="' + keys[1] + '"]', 'exit must return focus to its launch card');

    const search = page.locator('#game-search');
    await search.fill('zz-no-result-arcade-42');
    assert.equal(await buttons.count(), 0);
    await focusIs('#game-search', 'live search must keep focus in the field');
    await search.press('ControlOrMeta+a');
    await search.press('Backspace');
    assert.equal(await buttons.count(), 84);
    await focusIs('#game-search', 'clearing live search must keep focus in the field');
    assert.deepEqual(errors, []);
    console.log('PASS', viewport.width, offline ? 'network-blocked offline' : 'source', 'keyboard favorites, game return and search focus');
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
      const dir = resolve('build-output');
      const file = readdirSync(dir).find(name => name.endsWith('网页版.html'));
      assert.ok(file, 'offline build is required');
      await check(browser, pathToFileURL(join(dir, file)).href, {width: 390, height: 844}, true);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
