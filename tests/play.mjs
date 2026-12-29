import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { course } from '../src/rules.js';

const gates = course(JSON.parse(readFileSync('assets/course.json')));
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
});
async function play(touch) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const p = await browser.newPage({ viewport, hasTouch: touch, reducedMotion: 'reduce' });
  const faults = [];
  p.on('pageerror', (e) => faults.push(e.message));
  p.setDefaultTimeout(15000);
  const press = (selector) => (touch ? p.locator(selector).tap() : p.locator(selector).click());
  const open = (kind) => p.goto(pathToFileURL(resolve('dist', kind + '.html')).href);
  await open('guide');
  await p.locator('.gl-loading').waitFor({ state: 'hidden' });
  await press('#tab-code');
  await press('.gl-walk nav button:nth-child(4)');
  assert.match(await p.locator('.gl-walk pre').textContent(), /y \/ 100/);
  await press('#tab-assets');
  await press('.gl-studio .gl-choice button:nth-child(2)');
  assert.match(await p.locator('.gl-studio pre').first().textContent(), /#44d9ea/);
  await press('.gl-studio .gl-tools button');
  await p.locator('.gl-loading').waitFor({ state: 'hidden' });
  assert.ok(await p.locator('.gl-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth));
  await press('.gl-studio article button.gl-main');
  await press('#launch');
  await press('.gl-instruments>button');
  await press('#launch');
  let last = -1;
  const deadline = Date.now() + Math.max(120000, -gates.at(-1).z * 500);
  while (await p.locator('.gl-target').count()) {
    if (Date.now() > deadline) throw Error('Run stalled');
    const text = await p
      .locator('.gl-target strong')
      .textContent({ timeout: 3000 })
      .catch(() => null);
    if (!text) break;
    const lane = text.includes('Left') ? 0 : text.includes('Center') ? 1 : 2;
    if (lane !== last) {
      if (touch) await press('[data-lane="' + (lane - 1) + '"]');
      else await p.keyboard.press(['ArrowLeft', 'ArrowUp', 'ArrowRight'][lane]);
      last = lane;
    }
    await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => done())));
  }
  const finish = await p.locator('.gl-overlay h2').textContent();
  assert.equal(finish, gates.length + ' of ' + gates.length + ' gates');
  await press('#launch');
  assert.equal(await p.locator('.gl-meter b').textContent(), '0 / ' + gates.length);
  await press('.gl-instruments button:first-child');
  await p.locator('.gl-studio').waitFor();
  await press('#tab-build');
  await press('.gl-choice button:nth-child(2)');
  assert.ok((await p.locator('.gl-step').nth(2).textContent()).includes('stage -- game'));
  await press('#tab-assets');
  await press('.gl-import summary');
  await p.getByLabel('Route JSON').fill('{"lanes":[0,8,0]}');
  await press('.gl-import .gl-outline');
  assert.match(await p.locator('.gl-coach [role=status]').textContent(), /Expected/);
  await press('.gl-import .gl-link');
  await press('.gl-import .gl-outline');
  await press('.gl-coach .gl-main');
  await press('#launch');
  await p
    .locator('.gl-target strong')
    .filter({ hasText: gates[1].lane === 1 ? 'Left' : 'Right' })
    .waitFor();
  await open('game');
  await press('#launch');
  await p.locator('.gl-lanes').waitFor();
  assert.equal(await p.locator('.gl-tabs').count(), 0);
  assert.deepEqual(faults, []);
  console.log(viewport.width + 'px · ' + finish + ' · ' + (touch ? 'touch' : 'keyboard') + ' · pass');
  await p.close();
}
try {
  await Promise.all([play(false), play(true)]);
} finally {
  await browser.close();
}
