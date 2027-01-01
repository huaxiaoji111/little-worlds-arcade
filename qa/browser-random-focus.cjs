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
    await page.locator('#cards .card').first().waitFor();
    await page.locator('#random-game').focus();
    await page.locator('#random-game').press('Enter');
    const chosen = await page.locator('#play').getAttribute('data-game');
    assert.ok(chosen, 'random game should open a real card');
    await page.locator('#back').click();
    const returned = await page.evaluate(() => ({
      game: document.activeElement?.dataset?.game,
      hidden: document.querySelector('#play').hidden,
      home: !document.querySelector('#home').hidden,
    }));
    assert.deepEqual(returned, {game: chosen, hidden: true, home: true});
    assert.deepEqual(errors, []);
    console.log('PASS', viewport.width, offline ? 'network-blocked offline' : 'source',
      'random launch, return-to-card focus and real catalog state');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({
    headless: true, ...(process.env.CHROMIUM ? {executablePath: process.env.CHROMIUM} : {}),
    args: ['--no-sandbox'],
  });
  try {
    const url = process.env.ARCADE_URL || 'http://127.0.0.1:8765/';
    for (const viewport of [{width: 390, height: 844}, {width: 1280, height: 900}])
      await check(browser, url, viewport, false);
    if (!process.env.SOURCE_ONLY) {
      const file = fs.readdirSync('build-output').find(name => name.endsWith('网页版.html'));
      assert.ok(file);
      await check(browser, pathToFileURL(process.cwd() + '/build-output/' + file).href,
        {width: 390, height: 844}, true);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
