// The front page's desk: a small URL shortener, the evening it goes viral, and three designs to send through it.
// Shared by the static page and the live app, so the game takes over the first screen without a change.
import { LAB } from './lab-data.js';
import { daylight, cssHex } from '../../render/daylight.js';

const line = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// The same drawings the parts carry on the canvas.
const GLYPH = {
  clients: line('<rect x="14" y="4" width="20" height="40" rx="4"/><path d="M22 38h4"/>'),
  cdn: line('<path d="M14 36a9 9 0 0 1 0-18 12 12 0 0 1 23 3 7 7 0 0 1 0 15z"/>'),
  lb: line('<path d="M8 24h14M22 24l16-12M22 24l16 12"/><path d="M34 8l4 4-4 4M34 28l4 4-4 4"/>'),
  api: line('<rect x="8" y="6" width="32" height="12" rx="2"/><rect x="8" y="26" width="32" height="12" rx="2"/><path d="M14 12h.1M14 32h.1M22 12h12M22 32h12"/>'),
  cache: line('<path d="M18 6l-4 36M34 6l-4 36M6 18h36M4 30h36"/>'),
  db: line('<path d="M8 24L22 10h18v28H22z"/><circle cx="32" cy="24" r="3"/>'),
  trend: line('<path d="M6 36l12-13 8 7 16-18"/><path d="M31 12h11v11"/>'),
};
const PLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path class="tl-i-play" d="M7 4.5 19 12 7 19.5z"/><path class="tl-i-pause" d="M7 5h3.2v14H7zM13.8 5H17v14h-3.2z"/><path class="tl-i-again" stroke-linecap="round" d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4.2h4.2"/></svg>';

export const STEPS = LAB.designs.baseline.offered.length;     // one reading every LAB.step minutes
export const MINUTES = (STEPS - 1) * LAB.step;
export const clockOf = (minute) => { const m = Math.round(LAB.from + minute); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const short = (n) => n >= 999500 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.round(n));
export const whole = (n) => Math.round(n).toLocaleString('en-US');
export const share = (d) => Math.round((d.dropped / d.asked) * 100);

const TOP = Math.max(...LAB.designs.baseline.offered) * 1.12;
const at = (v, i) => [((i / (STEPS - 1)) * 100).toFixed(2), (100 - (v / TOP) * 100).toFixed(2)];
// The strip's shapes for one design, in percent of its box.
export function stripShapes(id) {
  const d = LAB.designs[id], shape = (of) => 'polygon(0 100%,' + d.offered.map((v, i) => at(of(v, i), i).map((n) => n + '%').join(' ')).join(',') + ',100% 100%)';
  return { came: shape((v) => v), held: shape((v, i) => v - d.failed[i]), line: 'M' + d.offered.map((v, i) => at(v, i).join(' ')).join('L') };
}
export const sky = () => 'linear-gradient(90deg,' + [0, 40, 80, 120, 160].map((m) => cssHex(daylight((LAB.from + m) * 60000).paper) + ' ' + (m / MINUTES) * 100 + '%').join(',') + ')';

export const DESIGNS = [
  { id: 'baseline', label: 'Six servers', units: 6 },
  { id: 'scale', label: 'Twelve servers', units: 12 },
  { id: 'edge', label: 'Six plus a CDN', units: 6 },
];
const NODES = [['clients', 'Clients'], ['cdn', 'CDN'], ['lb', 'Balancer'], ['api', 'Servers'], ['cache', 'Cache'], ['db', 'Store']];
const WIRE_AFTER = { clients: 'in', cdn: 'miss', lb: 'lb', api: 'api', cache: 'cache' };

// What each card says at one reading.
export function readings(id, i) {
  const d = LAB.designs[id], offered = d.offered[i], tried = d.api[i], done = d.cache[i], over = d.busy[i] > 100;
  return {
    clients: [short(offered), 'asking'],
    ...(d.cdn ? { cdn: [short(offered - d.lb[i]), 'answered here'] } : {}),
    lb: [short(d.lb[i]), 'passed on'],
    api: [short(done), over ? `served, ${short(tried - done)} turned away` : `served, ${d.busy[i]}% busy`],
    cache: [short(done - d.db[i]), 'from memory'],
    db: [short(d.db[i]), 'looked up'],
  };
}

export function heroHtml() {
  const first = readings('baseline', 0), light = daylight(LAB.from * 60000), shapes = stripShapes('baseline');
  const card = ([id, label]) => {
    const [rate, note] = first[id] || ['0', 'answered here'], hidden = id === 'cdn' ? ' hidden' : '';
    const rack = id === 'api' ? `<div class="tl-rack" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i${i > 5 ? ' hidden' : ''}></i>`).join('')}</div>` : '';
    const wire = WIRE_AFTER[id] ? `<i class="tl-wire" data-wire="${WIRE_AFTER[id]}" aria-hidden="true"${hidden}></i>` : '';
    return `<div class="tl-card" data-node="${id}"${hidden}><div class="tl-name">${GLYPH[id]}<b>${label}</b></div><div class="tl-body">${rack}<p><strong>${rate}<small>/s</small></strong><span>${note}</span></p></div></div>${wire}`;
  };
  return `<section class="tl-hero" aria-labelledby="tl-title" style="--tl-paper:${cssHex(light.paper)};--sun-x:${(light.x / 6).toFixed(2)};--sun-y:${(light.y / 4).toFixed(2)}">
    <div class="tl-intro">
      <h1 id="tl-title">What breaks at 3× traffic?</h1>
      <p class="tl-lede">A short link goes viral at 19:30 and requests triple in ten minutes. Watch six servers take it, then send the same evening through a better design.</p>
      <div class="tl-go"><a class="tl-primary" href="#/practice/url-shortener">Play the URL shortener</a><a class="tl-second" href="#/sandbox">Open the sandbox</a><p>Free to play, no account needed</p></div>
    </div>
    <div class="tl-stage" role="group" aria-label="Path of a request">
      <canvas class="tl-air" aria-hidden="true"></canvas>
      ${NODES.map(card).join('')}
      <p class="tl-heap" hidden><b>0</b> <span>requests dropped</span></p>
      <p class="tl-key" aria-hidden="true"><span><i class="tl-dot"></i>500K requests</span><span><i class="tl-dot tl-dot--again"></i>trying again</span><span><i class="tl-ball"></i>1M dropped</span></p>
    </div>
    <div class="tl-bar" role="group" aria-label="The evening">
      <div class="tl-ctl"><button type="button" class="tl-play" data-state="play" disabled>${PLAY}<span>Play</span></button><time class="tl-clock">${clockOf(0)}</time></div>
      <div class="tl-day">
        <div class="tl-strip" style="--at:0;--sky:${sky()}">
          <svg class="tl-ahead" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${shapes.line}"/></svg>
          <div class="tl-past" aria-hidden="true"><i class="tl-came" style="clip-path:${shapes.came}"></i><i class="tl-held" style="clip-path:${shapes.held}"></i><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${shapes.line}"/></svg></div>
          <span class="tl-flag" style="left:${((LAB.spikeAt - LAB.from) / MINUTES) * 100}%" aria-hidden="true">${GLYPH.trend}</span>
          <span class="tl-now" aria-hidden="true"><i></i></span>
          <input class="tl-scrub" type="range" min="0" max="${MINUTES}" step="1" value="0" aria-label="Time of the evening" aria-valuetext="${clockOf(0)}" disabled>
        </div>
        <div class="tl-hours" aria-hidden="true"><span style="left:0">19:20</span><span style="left:25%">20:00</span><span style="left:62.5%">21:00</span><span style="right:0">22:00</span></div>
        <p class="tl-say">${short(LAB.designs.baseline.offered[0])} requests a second arriving, every one of them answered.</p>
        <p class="tl-told" role="status"></p>
      </div>
      <div class="tl-picks" role="group" aria-label="Designs">
        ${DESIGNS.map(({ id, label }, i) => `<button type="button" class="tl-pick" data-design="${id}" aria-pressed="${i === 0}" disabled><i class="tl-mark" aria-hidden="true"></i><b>${label}</b><span class="tl-cost">$${whole(LAB.designs[id].cost)} a month</span><span class="tl-end">not run yet</span></button>`).join('')}
      </div>
    </div>
  </section>`;
}
