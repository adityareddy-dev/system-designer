// The day at a glance: 24 hours from left to right. The ordinary traffic is a dotted line until the hour arrives, then the
// requests that came in fill the strip, served ones in mint and turned-away ones in striped tomato. The sun (or the moon) is
// the playhead, and an event plants a flag at the minute it hit.
import { h, iconEl, clamp, clockLabel, fmtNum } from './util.js';
import { daylight, isNight, cssHex, DAY_MS } from '../../render/daylight.js';

const MINUTES = 1440;
const SKY = 15;       // px kept free above the traffic for the sun, the moon and the flags
const HOURS = 13;     // px for the hour labels
const pct = (ms) => clamp(ms / DAY_MS, 0, 1) * 100;

export function createDayStrip({ onReduced = () => false } = {}) {
  const cv = h('canvas', { class: 'pl-day-cv', 'aria-hidden': 'true' });
  const head = h('div', { class: 'pl-day-head', 'aria-hidden': 'true', hidden: '' }, h('i', { class: 'pl-day-sun' }));
  const flags = h('div', { class: 'pl-day-flags' });
  const note = h('span', { class: 'pl-day-note' });
  const el = h('div', { class: 'pl-day', role: 'img', 'aria-label': 'Traffic across the day' }, cv, flags, head, note);
  let ink = null, top = 0, curve = null, key = '', stripes = null, W = 0, H = 0, again = null;
  const shown = new Map();   // event key → its flag
  const watch = globalThis.ResizeObserver ? new ResizeObserver(() => again?.()) : null;
  watch?.observe(cv);

  function colors() {
    const cs = getComputedStyle(document.documentElement), get = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return { ink: get('--ink', '#141414'), card: get('--card', '#FFFCF4'), mint: get('--mint', '#7FD9A8'), tomato: get('--tomato', '#FF5B3A'), quiet: get('--text-3', '#55514A') };
  }
  function size() {
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1) * (el.currentCSSZoom || 1);
    const w = cv.clientWidth, hh = cv.clientHeight;
    if (!w || !hh) return false;
    const pw = Math.round(w * dpr), ph = Math.round(hh * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; stripes = null; key = ''; }
    W = w; H = hh;
    const g = cv.getContext('2d');
    g.setTransform(pw / w, 0, 0, ph / hh, 0, 0);
    return g;
  }
  function striped(g) {
    if (stripes) return stripes;
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const s = c.getContext('2d');
    s.fillStyle = ink.tomato; s.fillRect(0, 0, 12, 12);
    s.strokeStyle = ink.ink; s.lineWidth = 2.4; s.beginPath();
    for (const o of [-12, 0, 12]) { s.moveTo(o - 2, 14); s.lineTo(o + 14, -2); }
    s.stroke();
    stripes = g.createPattern(c, 'repeat');
    stripes.setTransform?.(new DOMMatrix().scale(.5));
    return stripes;
  }

  function draw(now, forecast, minutes, running) {
    const g = size();
    if (!g) return;
    ink ||= colors();
    const base = H - HOURS, room = base - SKY, x = (m) => (m / MINUTES) * W, upto = Math.min(MINUTES, now / 60000);
    const usual = (m) => forecast.peakRps * forecast.curve[Math.min(MINUTES - 1, m)];
    const came = (m) => minutes ? minutes.offered[m] / 60 : 0, held = (m) => minutes ? minutes.served[m] / 60 : 0;
    let want = 0;
    for (let m = 0; m < MINUTES; m += 5) want = Math.max(want, usual(m));
    const full = Math.floor(upto);
    for (let m = 0; m < full; m++) if (came(m) > want) want = came(m);
    want = want * 1.06 || 1;
    // the strip makes room for a spike over a few frames instead of snapping
    top = !top || !running || onReduced() ? want : top + (want - top) * .4;
    const y = (v) => base - clamp(v / top, 0, 1) * room;
    g.clearRect(0, 0, W, H);

    // the hours already played keep the colour of their light
    for (let hour = 0; hour < Math.min(24, now / 3600000); hour++) {
      g.fillStyle = cssHex(daylight((hour + .5) * 3600000).paper);
      g.fillRect(x(hour * 60), 0, Math.min(x(60), x(upto) - x(hour * 60)) + .5, base);
    }
    if (full > 0) {
      const line = (of) => { g.lineTo(0, y(of(0))); for (let m = 0; m < full; m += 2) g.lineTo(x(m + 1), y(of(m))); g.lineTo(x(full), y(of(full - 1))); };
      const area = (of) => { g.beginPath(); g.moveTo(0, base); line(of); g.lineTo(x(full), base); g.closePath(); };
      area(came); g.fillStyle = striped(g); g.fill();
      area(held); g.fillStyle = ink.mint; g.fill();
      g.beginPath(); line(came); g.strokeStyle = ink.ink; g.lineWidth = 1.75; g.lineJoin = 'round'; g.stroke();
    }
    // still to come: the ordinary day
    g.fillStyle = ink.quiet;
    for (let px = Math.ceil((x(upto) + 5) / 6) * 6; px < W - 2; px += 6) { g.beginPath(); g.arc(px, y(usual(Math.round((px / W) * MINUTES))), 1.1, 0, 7); g.fill(); }
    // ruler
    g.fillStyle = ink.ink; g.fillRect(0, base, W, 1.5);
    g.font = '700 10px "Space Mono", monospace'; g.textBaseline = 'alphabetic';
    const step = W < 420 ? 6 : 3;
    for (let hour = 0; hour <= 24; hour += 1) {
      const at = Math.min(W - 1.5, x(hour * 60)), major = hour % step === 0;
      if (hour && hour < 24) g.fillRect(at, base, 1, major ? 5 : 3);
      if (!major || hour === 24) continue;
      g.textAlign = 'left';
      g.fillText(String(hour).padStart(2, '0') + ':00', at + 4, H - 2.5);
    }
  }

  function syncFlags(events) {
    for (const [id, flag] of shown) if (!events.some((e) => e.key === id)) { flag.remove(); shown.delete(id); }
    for (const e of events) {
      let flag = shown.get(e.key);
      if (!flag) {
        flag = h('span', { class: 'pl-day-flag', title: `${e.name}, ${clockLabel(e.atMs)}`, 'data-severity': e.severity || 2, style: { left: pct(e.atMs) + '%' } }, iconEl('ev.' + e.id, 13));
        // near the end of the day the flag flies to the left of its pole
        if (e.atMs / DAY_MS > .95) flag.classList.add('pl-day-flag--left');
        flags.append(flag); shown.set(e.key, flag);
      }
      flag.classList.toggle('pl-day-flag--on', !!e.active);
    }
  }

  return {
    el,
    // clockMs null means the day has not started: the strip shows the ordinary day that is coming.
    update({ clockMs = null, forecast, minutes = null, events = [], running = false }) {
      if (!forecast) return;
      const now = clockMs ?? 0, live = clockMs != null;
      const next = [live, Math.round(now), forecast.peakRps, running].join();
      head.hidden = !live;
      if (live) {
        const hour = (now / DAY_MS) * 24, night = isNight(now);
        const span = night ? ((hour + 24 - 19.5) % 24) / 10.5 : (hour - 6) / 13.5;
        head.style.setProperty('--at', pct(now));
        head.style.setProperty('--rise', Math.sin(Math.PI * clamp(span, 0, 1)).toFixed(3));
        head.dataset.sky = night ? 'moon' : 'sun';
      }
      again = () => draw(now, forecast, live ? minutes : null, false);
      if (next !== key || curve !== forecast.curve) { draw(now, forecast, live ? minutes : null, running); key = next; curve = forecast.curve; }
      syncFlags(live ? events : []);
      const peak = `A normal day peaks near ${fmtNum(forecast.peakRps * forecast.curve.reduce((a, b) => Math.max(a, b), 0))} requests a second`;
      const text = live ? '' : peak;
      if (note.textContent !== text) note.textContent = text;
      el.setAttribute('aria-label', live ? `Traffic across the day, now ${clockLabel(Math.min(now, DAY_MS - 1))}` : `The day ahead. ${peak}.`);
    },
    refresh() { ink = null; stripes = null; key = ''; },
    destroy() { watch?.disconnect(); },
  };
}
