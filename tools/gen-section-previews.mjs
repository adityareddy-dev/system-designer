// Draw the front page's and the sections' share cards with the site's own type, colours and pictures.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { previewHtml, PREVIEW_FONTS } from './site-preview.mjs';

const puppeteer = (await import(process.env.PUPPETEER_CORE ? pathToFileURL(process.env.PUPPETEER_CORE).href : 'puppeteer-core')).default;
const days = new Map(JSON.parse(fs.readFileSync('content/data/lite.json', 'utf8')).problems.map((p) => [p.id, p]));
const scene = (id) => fs.readFileSync(`assets/scenes/${id}.svg`, 'utf8');
const cards = [
  ['assets/social-preview.png', { kind: 'practice', title: 'What breaks at 3× traffic?', line: 'A free browser game for practising system design.', day: days.get('url-shortener'), go: 'Play it free' }],
  ['assets/share/problems.png', { kind: 'practice', title: 'Practice problems', line: 'Build a system, run its busiest day and see what holds.', day: days.get('concert-ticket-drop'), go: 'Pick a day' }],
  ['assets/share/learn.png', { kind: 'lesson', title: 'Learn system design', line: 'One idea at a time, each with something to run.', track: 1, scene: scene('load-balancing'), go: 'Start learning' }],
  ['assets/share/guides.png', { kind: 'lesson', title: 'System design guides', line: 'Requirements, decisions and experiments, written out.', track: 3, scene: scene('back-of-envelope'), go: 'Read a guide' }],
  ['assets/share/interview.png', { kind: 'practice', title: 'System design interviews', line: 'Practise with a system you can test.', day: days.get('url-shortener'), go: 'Practise one' }],
];
fs.mkdirSync('assets/share', { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  for (const [file, card] of cards) {
    let html = previewHtml(card);
    for (const [key, font] of Object.entries(PREVIEW_FONTS)) html = html.replaceAll(key, 'data:font/woff2;base64,' + fs.readFileSync('assets/fonts/' + font).toString('base64'));
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, type: 'png' });
  }
} finally {
  await browser.close();
}
console.log('Wrote five 1200 by 630 share cards: the front page and four sections.');
