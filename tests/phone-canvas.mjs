// Large paper diagrams keep readable, nonoverlapping headers on entry and resize.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import {serveGame} from './browser-server.js';

const site=await serveGame(),base=site.base;
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const types = ['web-browser', 'dns', 'cdn', 'waf', 'api-gateway', 'mobile-app', 'regional-lb', 'vm-fleet', 'cache', 'sql-primary', 'metrics', 'object-storage', 'queue', 'worker-pool', 'third-party-api'];
const graph = { nodes: types.map((type, i) => ({ id: 'n' + i, type, x: i % 5 * 200, y: Math.floor(i / 5) * 480, units: 1 })),
  edges: [[0,1],[1,2],[2,3],[3,4],[4,6],[5,6],[6,7],[7,8],[8,9],[7,12],[12,13],[13,14]].map(([a,b]) => ({ id: `n${a}>n${b}`, from: 'n' + a, to: 'n' + b, kind: 'flow' })) };

function assertFitted(view, message) {
  const f = view.free;
  assert(view.labelPx>=13,message+': readable names');
  const parts=view.diagram.parts,hit=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
  assert(parts.some(p=>p.x>=f.l&&p.x+p.width<=f.w-f.r&&p.y>=f.t&&p.y+p.height<=f.h-f.b),message+': readable entry is visible');
  assert(!parts.some((a,i)=>parts.slice(i+1).some(b=>hit(a,b))),message+': headers do not overlap');
}

try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(graph => {
    localStorage.setItem('hotpath.v1.seenIntro', 'true');
    localStorage.setItem('hotpath.v1.settings', JSON.stringify({ soundMuted: true }));
    localStorage.setItem('hotpath.v1.draft.sandbox.sandbox', JSON.stringify({ graph }));
  }, graph);
  for (const theme of ['light', 'dark']) {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(base + '#/sandbox');
    await page.waitForFunction(() => window.__game?.getState().nodes.length === 15);
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    await delay(1000);
    let view = await page.evaluate(() => window.__game.getState().view);
    assertFitted(view, `${theme}: readable entry opens without pressing Fit`);
    assert(await page.$('.pl-camera-map svg'),'the overview contains the complete topology');
    assert.equal(view.diagram.labelPanelOverlaps, 0, `${theme}: opening captions clear panels`);
    await page.setViewport({ width: 1366, height: 800, isMobile: true, hasTouch: true });
    await delay(1000);
    await page.click('[aria-label="Fit to screen (F)"]');
    await delay(500);
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await delay(1100);
    view = await page.evaluate(() => window.__game.getState().view);
    assertFitted(view, `${theme}: desktop-to-phone resize fits automatically`);
    assert.equal(view.diagram.labelPanelOverlaps, 0, `${theme}: resized captions clear panels`);
    await page.evaluate(() => { window.__game.startTraffic(); window.__game.pause(); window.__game.step(60000); });
    await delay(500);
    view = await page.evaluate(() => window.__game.getState().view);
    assert.equal(view.diagram.labelPanelOverlaps, 0, `${theme}: live queue and failure facts clear panels`);
    assert(view.labelPx >= 12.99, `${theme}: displayed names remain at least 13 CSS pixels`);
    for (const label of view.diagram.labels.filter(label => label.kind === 'name')) {
      const part = view.diagram.parts.find(part => part.id === label.id);
      const distance = Math.abs(label.x + label.width / 2 - part.x - part.width / 2) + Math.abs(label.y - part.y - part.height - 5);
      assert(distance <= 80, `${theme}: overview names stay near their own parts instead of drawing long leaders`);
    }
  }
  // Undo sits in the phone's top row and Redo in the list beside it
  await page.evaluate(() => { window.__game.reset(); window.__game.placeComponent('cache', 600, 200); });
  const count = () => page.evaluate(() => window.__game.getState().nodes.length);
  const placed = await count();
  await page.tap('[aria-label="Undo (Ctrl+Z)"]');
  assert.equal(await count(), placed - 1, 'Undo takes the new part away');
  await page.tap('.pl-diagram-options summary');
  const redo = await page.evaluateHandle(() => [...document.querySelectorAll('.pl-diagram-options button')].find(b => b.textContent === 'Redo'));
  assert(await redo.evaluate(b => !b.disabled && b.getBoundingClientRect().height >= 44), 'a phone shows Redo');
  await redo.tap();
  assert.equal(await count(), placed, 'Redo brings the part back');
  assert(await redo.evaluate(b => b.disabled), 'Redo rests when there is nothing left to redo');
  console.log('Phone Undo and Redo work by touch.');
  // the status beside Start day opens to stacked lines, each clear of the next
  await page.waitForSelector('.pl-note-more');
  const covered = () => page.evaluate(() => [...document.querySelectorAll('.pl-issues, .pl-inspector')].filter(e => e.checkVisibility()).map(e => e.className));
  const already = await covered();
  await page.evaluate(() => document.querySelector('.pl-note-more').click());
  await page.waitForSelector('.pl-buildnote--open');
  const lines = await page.evaluate(() => {
    const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter(b => b.width && b.height).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })); };
    const chip = document.querySelector('.pl-buildnote--open .pl-chip--main'), box = chip.getBoundingClientRect(), bar = document.querySelector('.pl-hud').getBoundingClientRect();
    return { chip: text(chip.querySelector('.pl-chip-t')), note: text(document.querySelector('.pl-buildnote--open .pl-preview-limits summary')), box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom }, bar: { left: bar.left, right: bar.right } };
  });
  assert(lines.chip.length && lines.note.length, 'the opened status shows its result and its rough check');
  for (const line of lines.chip) assert(line.left >= lines.box.left && line.right <= lines.box.right + 1 && line.bottom <= lines.box.bottom + 1, 'the result stays inside its own card');
  for (const line of lines.note) {
    assert(line.right <= lines.bar.right, 'the rough check stays inside the bar');
    assert(!lines.chip.some(other => line.left < other.right && line.right > other.left && line.top < other.bottom && line.bottom > other.top), 'the opened lines never overlap');
  }
  // opening the status or its rough check is not a tap on the warning, so no list or settings card covers the text
  assert.deepEqual(await covered(), already, 'the chevron opens the status alone');
  await page.evaluate(() => document.querySelector('.pl-buildnote--open .pl-preview-limits summary').click());
  assert.deepEqual(await covered(), already, 'the rough check opens alone');
  console.log('The opened phone status keeps every line clear of the next.');
  // the warning lists what is wrong, and a row opens its part: never both sheets at once
  const showing = () => page.evaluate(() => ['.pl-issues', '.pl-inspector'].filter(s => document.querySelector(s)?.checkVisibility()));
  const tapWarning = () => page.evaluate(() => document.querySelector('.pl-buildnote .pl-chip--main').click());
  await tapWarning();
  assert.deepEqual(await showing(), ['.pl-issues'], 'the warning opens its list alone');
  for (let i = 0, n = await page.$$eval('.pl-issue', rows => rows.length); i < n && (await showing())[0] === '.pl-issues'; i++) await page.evaluate(i => document.querySelectorAll('.pl-issue')[i].click(), i);
  assert.deepEqual(await showing(), ['.pl-inspector'], 'a row opens its part in place of the list');
  await tapWarning();
  assert.deepEqual(await showing(), ['.pl-issues'], 'the warning takes the place of an open settings sheet');
  console.log('A phone shows the warning list or the settings sheet, one at a time.');
  console.log('Large phone diagrams keep readable headers on entry and resize in both themes. Live captions clear panels.');
} finally { await browser.close(); await site.close(); }
