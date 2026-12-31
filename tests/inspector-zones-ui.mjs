import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { serveGame } from './browser-server.js';

const site = await serveGame();
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1511, height: 865 });
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('hotpath.v1.seenIntro', 'true');
    localStorage.setItem('hotpath.v1.settings', JSON.stringify({ soundMuted: true, reducedMotion: 'reduce' }));
  });
  await page.goto(site.base);
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.evaluate(() => window.__game.loadProblem('status-page'));
  const zones = '.pl-inspector [data-knob="zones"] [role="radio"]';
  const place = type => page.evaluate(t => window.__game.placeComponent(t, 300, 200), type);
  await place('kv-store');
  assert.equal(await page.$(zones), null);
  const id = await place('sql-primary');
  assert.deepEqual(await page.$$eval(zones, buttons => buttons.map(b => b.textContent)), ['1', '2', '3']);
  await page.click(zones + ':nth-child(2)');
  await page.click('.pl-inspector [data-knob="replication"] [role="radio"]:last-child');
  const sql = await page.evaluate(id => window.__game.getState().nodes.find(n => n.id === id), id);
  assert.equal(sql.zones, 2);
  assert.equal(sql.units, 1);
  assert.equal(await page.$eval('.pl-inspector [data-knob="replication"] [aria-checked="true"]', b => b.textContent), 'sync');
  await place('regional-lb');
  await page.click(zones + ':nth-child(3)');
  const lb = await page.evaluate(() => window.__game.getState().nodes.find(n => n.type === 'regional-lb'));
  assert.equal(lb.zones, 3);
  assert.equal(lb.units, 3);
} finally {
  await browser.close();
  await site.close();
}
