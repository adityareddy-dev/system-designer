// The front page's desk, live. Everything on it is a function of one number, the minute of the evening, so playing, pausing,
// dragging the clock back and landing on the last frame all draw the same picture. The figures are the recorded runs.
import { LAB } from './lab-data.js';
import { DESIGNS, STEPS, MINUTES, clockOf, readings, share, short, stripShapes } from './hero-markup.js';
import { daylight, cssHex } from '../../render/daylight.js';

const SECONDS = 15;                    // how long the evening takes to play
const PACE = MINUTES / SECONDS;        // simulated minutes in a second
const DOT = 500000, BALL = 1e6;        // requests behind one dot, and behind one paper ball
const FLIGHT = 0.8 * PACE;             // minutes a dropped request spends in the air
const INK = '#141414', BLUE = '#2346D6', CARD = '#FFFCF4', TOMATO = '#FF5B3A';
const ROUTES = { baseline: ['in', 'lb', 'api', 'cache'], scale: ['in', 'lb', 'api', 'cache'], edge: ['in', 'miss', 'lb', 'api', 'cache'] };

// The runs finished in this visit, so coming back to the front page does not start the story again.
const finished = new Set();
let last = null;

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A running total of `rate` (requests a second, one reading every LAB.step minutes) in units of `per`, and its inverse.
function tally(rate, per) {
  const sum = [0], k = (LAB.step * 60) / per;
  for (let i = 1; i < rate.length; i++) sum.push(sum[i - 1] + ((rate[i - 1] + rate[i]) / 2) * k);
  const count = (m) => {
    const x = m / LAB.step;
    if (x <= 0) return x * rate[0] * k;
    const i = Math.min(rate.length - 2, Math.floor(x)), f = Math.min(1, x - i);
    return sum[i] + (rate[i] * f + ((rate[i + 1] - rate[i]) * f * f) / 2) * k;
  };
  const when = (n) => {
    if (n <= 0) return rate[0] ? (n / (rate[0] * k)) * LAB.step : 0;
    let lo = 0, hi = sum.length - 1;
    if (n >= sum[hi]) return Infinity;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sum[mid] <= n) lo = mid; else hi = mid; }
    const gap = sum[hi] - sum[lo];
    return (lo + (gap ? (n - sum[lo]) / gap : 0)) * LAB.step;
  };
  return { count, when, total: sum.at(-1) };
}

const RUNS = Object.fromEntries(DESIGNS.map(({ id, units }) => {
  const d = LAB.designs[id], again = d.lb.map((v, i) => (d.cdn ? 0 : Math.max(0, 1 - d.offered[i] / v)));
  const flow = { in: tally(d.cdn ? d.offered : d.lb, DOT), miss: tally(d.lb, DOT), lb: tally(d.api, DOT), api: tally(d.cache, DOT), cache: tally(d.db, DOT) };
  return [id, { ...d, id, units, again, flow, lost: tally(d.failed, BALL), balls: Math.round(d.dropped / BALL) }];
}));

// Where each dropped request comes to rest: it falls, touches the ones below it and rolls to the side that is free.
function heapOf(count, r, center, floor, left, right) {
  const rest = [], reach = r * 1.86;
  const top = (x) => {
    let y = floor - r, on = null;
    for (const b of rest) { const dx = Math.abs(b.x - x); if (dx < reach) { const c = b.y - Math.sqrt(reach * reach - dx * dx); if (c < y) { y = c; on = b; } } }
    return { y, on };
  };
  for (let i = 0; i < count; i++) {
    let x = clamp(center + (hash(i) + hash(i + .33) + hash(i + .66) - 1.5) * r * 9, left + r, right - r), spot = top(x);
    for (let k = 0; k < 24 && spot.on; k++) {
      const side = x >= spot.on.x ? 1 : -1, next = clamp(x + side * r * .3, left + r, right - r), to = top(next);
      if (next === x || to.y <= spot.y + .01) break;
      x = next; spot = to;
    }
    rest.push({ x, y: spot.y, turn: hash(i + .5) * 6.28 });
  }
  return rest;
}

function sprites(scale, dot, ball) {
  const make = (size, paint) => {
    const c = document.createElement('canvas'), px = Math.ceil(size * scale) + 2; c.width = c.height = px;
    const g = c.getContext('2d'); g.translate(px / 2, px / 2); g.scale(scale, scale); g.lineJoin = 'round'; g.lineCap = 'round'; paint(g);
    return { c, half: px / scale / 2 };
  };
  const circle = (fill, stroke, w) => make(dot * 2 + 3, (g) => { g.beginPath(); g.arc(0, 0, dot - w / 2, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); });
  const crumple = (seed) => make(ball * 2 + 4, (g) => {
    const p = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283, r = ball * (.8 + hash(seed + i) * .24); return [Math.cos(a) * r, Math.sin(a) * r]; });
    g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = TOMATO; g.fill(); g.strokeStyle = INK; g.lineWidth = Math.max(1.4, ball * .16); g.stroke();
    g.lineWidth = Math.max(1, ball * .1); g.beginPath();
    for (const [a, b, c] of [[0, 5, .12], [3, 7, -.2]]) { g.moveTo(p[a][0] * .72, p[a][1] * .72); g.lineTo(ball * c, -ball * c); g.lineTo(p[b][0] * .6, p[b][1] * .6); }
    g.stroke();
  });
  return { dot: circle(BLUE, INK, Math.max(1.4, dot * .3)), again: circle(CARD, BLUE, Math.max(1.8, dot * .42)), balls: [1, 21, 41].map(crumple) };
}

export function mountTrafficLab(hero, ctx) {
  const $ = (s) => hero.querySelector(s), $$ = (s) => [...hero.querySelectorAll(s)];
  const stage = $('.tl-stage'), air = $('.tl-air'), strip = $('.tl-strip'), scrub = $('.tl-scrub'), play = $('.tl-play'), clock = $('.tl-clock');
  const say = $('.tl-say'), told = $('.tl-told'), heap = $('.tl-heap'), picks = $$('.tl-pick'), rack = $$('.tl-rack i');
  const cards = Object.fromEntries($$('.tl-card').map((el) => [el.dataset.node, { el, rate: el.querySelector('strong').firstChild, note: el.querySelector('p > span') }]));
  const wires = Object.fromEntries($$('.tl-wire').map((el) => [el.dataset.wire, el]));
  const g = air.getContext('2d');
  let run = RUNS[last || 'baseline'], minute = 0, playing = false, raf = 0, then = 0, seen = false, touched = false, held = false, shownStep = -1, shownMinute = -1, lightKey = '', dead = false;
  let box = null, art = null, paths = {}, rest = [];

  const set = (node, text) => { if (node.nodeValue !== text) node.nodeValue = text; };
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  function measure() {
    const s = stage.getBoundingClientRect(), z = stage.currentCSSZoom || 1;
    if (!s.width) return;
    const at = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - s.left) / z, y: (r.top - s.top) / z, w: r.width / z, h: r.height / z }; };
    const w = s.width / z, h = s.height / z;
    const scale = Math.min(2, (globalThis.devicePixelRatio || 1) * z, Math.sqrt(4.5e6 / (w * h)));
    const dot = clamp(w / 230, 4.6, 9), ball = clamp(w / 150, 6.6, 15);
    if (!box || box.w !== w || box.h !== h || box.scale !== scale) { air.width = Math.round(w * scale); air.height = Math.round(h * scale); art = sprites(scale, dot, ball); }
    box = { w, h, scale, dot, ball };
    paths = {};
    for (const key of ROUTES[run.id]) {
      const r = at(wires[key]), down = r.h > r.w, back = getComputedStyle(wires[key]).getPropertyValue('--back').trim() === '1';
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      paths[key] = down ? { x: cx, y: r.y, dx: 0, dy: 1, len: r.h } : back ? { x: r.x + r.w, y: cy, dx: -1, dy: 0, len: r.w } : { x: r.x, y: cy, dx: 1, dy: 0, len: r.w };
    }
    const door = at(cards.api.el);
    box.door = { x: door.x, y: door.y + door.h * .5 };
    box.edge = door.x + door.w;
    const middle = Math.min(door.x + door.w * .3, w - ball * 15);
    rest = heapOf(run.balls, ball, middle, h, 0, w);
    hero.style.setProperty('--heap-x', Math.round(middle) + 'px');
  }

  function drawAir() {
    if (!box) return;
    g.setTransform(box.scale, 0, 0, box.scale, 0, 0);
    g.clearRect(0, 0, box.w, box.h);
    const speed = clamp(box.w / 4.6, 110, 420) / PACE;     // px in a simulated minute
    for (const key of ROUTES[run.id]) {
      const p = paths[key], flow = run.flow[key], lasts = p.len / speed, mix = key === 'in' || key === 'lb';
      for (let n = Math.ceil(flow.count(minute - lasts)); n <= flow.count(minute); n++) {
        const born = flow.when(n), k = (minute - born) / lasts;
        if (!(k >= 0 && k <= 1)) continue;
        const i = clamp(Math.round(born / LAB.step), 0, STEPS - 1), crowd = Math.min(1, run.lb[i] / 24000);
        const lane = (hash(n) + hash(n + .5) - 1) * box.dot * (.8 + 3.2 * crowd) * Math.min(1, k * 4, (1 - k) * 4 + .35);
        const s = mix && hash(n + .25) < run.again[i] ? art.again : art.dot;
        g.drawImage(s.c, p.x + p.dx * p.len * k - p.dy * lane - s.half, p.y + p.dy * p.len * k + p.dx * lane - s.half, s.half * 2, s.half * 2);
      }
    }
    const fallen = run.balls ? run.lost.count(minute) * (run.dropped / BALL) / run.lost.total : 0;
    for (let i = 0; i < Math.min(rest.length, Math.ceil(fallen)); i++) {
      const born = run.lost.when(((i + .5) * run.lost.total) / rest.length), k = clamp((minute - born) / FLIGHT, 0, 1);
      if (minute < born) continue;
      const to = rest[i], s = art.balls[i % 3];
      let x = to.x, y = to.y, turn = to.turn;
      if (k < 1) {
        const up = box.ball * (5 + hash(i) * 5);
        x = box.door.x + (to.x - box.door.x) * k; y = box.door.y + (to.y - box.door.y) * k * k - up * 4 * k * (1 - k); turn += (k - 1) * (to.x < box.door.x ? 7 : -7);
      }
      g.setTransform(box.scale * Math.cos(turn), box.scale * Math.sin(turn), -box.scale * Math.sin(turn), box.scale * Math.cos(turn), x * box.scale, y * box.scale);
      g.drawImage(s.c, -s.half, -s.half, s.half * 2, s.half * 2);
    }
  }

  function draw() {
    const ms = (LAB.from + minute) * 60000, step = clamp(Math.round(minute / LAB.step), 0, STEPS - 1);
    strip.style.setProperty('--at', (minute / MINUTES).toFixed(4));
    const at = Math.round(minute);
    if (at !== shownMinute) {
      shownMinute = at;
      const time = clockOf(at); put(clock, time); clock.dateTime = time;
      if (document.activeElement !== scrub || playing) scrub.value = at;
      scrub.setAttribute('aria-valuetext', time);
    }
    if (step !== shownStep) {
      shownStep = step;
      const said = readings(run.id, step), offered = run.offered[step], failed = run.failed[step], busy = run.busy[step];
      for (const [id, [rate, note]] of Object.entries(said)) { set(cards[id].rate, rate); put(cards[id].note, note); }
      cards.api.el.dataset.over = busy > 100 ? '1' : '0';
      cards.api.el.style.setProperty('--busy', Math.min(100, busy));
      cards.clients.el.dataset.spike = LAB.from + minute >= LAB.spikeAt && offered > 5200 ? '1' : '0';
      const lost = run.lost.total ? run.lost.count(minute) / run.lost.total * run.dropped : 0;
      heap.hidden = lost < 5e5 && !(run.id === 'edge' && minute > 60);
      heap.dataset.clean = run.dropped ? '0' : '1';
      put(heap.firstElementChild, run.dropped ? short(lost) : 'Nothing'); put(heap.lastElementChild, run.dropped ? 'requests dropped' : 'dropped');
      if (minute < MINUTES) put(say, failed > 1 ? `${short(offered)} requests a second arriving, ${short(failed)} of them turned away.` : `${short(offered)} requests a second arriving, every one of them answered.`);
      const light = daylight(ms), key = [light.paper, (light.x * 2) | 0].join();
      if (key !== lightKey) {
        lightKey = key;
        hero.style.setProperty('--tl-paper', cssHex(light.paper)); hero.style.setProperty('--sun-x', (light.x / 6).toFixed(2)); hero.style.setProperty('--sun-y', (light.y / 4).toFixed(2));
      }
    }
    drawAir();
  }

  function verdict() {
    if (!run.dropped) return `Nothing dropped. The CDN answered ${Math.round((1 - run.lb[20] / run.offered[20]) * 100)}% of the peak.`;
    return run.id === 'baseline' ? `Six servers turned away ${share(run)}% of the spike. Would twelve hold?` : `Twelve servers still turned away ${share(run)}%. Try answering repeats at the edge.`;
  }
  function score() {
    for (const el of picks) {
      const id = el.dataset.design, d = RUNS[id], done = finished.has(id);
      el.setAttribute('aria-pressed', String(id === run.id));
      el.dataset.end = !done ? '' : d.dropped ? 'bad' : 'good';
      put(el.querySelector('.tl-end'), done ? (d.dropped ? `${share(d)}% dropped` : 'nothing dropped') : 'not run yet');
    }
  }
  function button() {
    const state = playing ? 'pause' : minute >= MINUTES ? 'again' : 'play';
    hero.dataset.playing = playing ? '1' : '0';
    play.dataset.state = state; put(play.lastElementChild, { play: 'Play', pause: 'Pause', again: 'Replay' }[state]);
  }
  function finish() {
    minute = MINUTES; playing = false; shownStep = shownMinute = -1; finished.add(run.id);
    draw(); score(); button(); put(say, verdict()); put(told, verdict());
  }
  function frame(now) {
    raf = 0;
    if (!playing || dead) return;
    minute += (Math.min(50, now - (then || now)) / 1000) * PACE; then = now;
    if (minute >= MINUTES) return finish();
    draw(); raf = requestAnimationFrame(frame);
  }
  function start() {
    if (minute >= MINUTES) minute = 0;
    if (ctx.reducedMotion()) return finish();
    playing = true; then = 0; put(told, ''); button();
    raf ||= requestAnimationFrame(frame);
  }
  function stop() { playing = false; cancelAnimationFrame(raf); raf = 0; button(); }

  // Lay a design out on the desk. The parts that are new drop in, the way they do in the game.
  function lay(id) {
    run = RUNS[id]; last = id; shownStep = shownMinute = -1;
    const cdn = id === 'edge';
    stage.dataset.design = id;
    cards.cdn.el.hidden = wires.miss.hidden = !cdn;
    rack.forEach((el, i) => { el.hidden = i >= run.units; });
    const s = stripShapes(id);
    $('.tl-came').style.clipPath = s.came; $('.tl-held').style.clipPath = s.held;
    measure();
  }

  const take = () => { touched = true; held = false; };
  play.addEventListener('click', () => { take(); if (playing) stop(); else start(); });
  scrub.addEventListener('input', () => { take(); if (playing) stop(); minute = Number(scrub.value); if (minute >= MINUTES) finish(); else { draw(); button(); } });
  for (const el of picks) el.addEventListener('click', () => { take(); stop(); lay(el.dataset.design); minute = 0; score(); draw(); start(); });
  for (const el of [play, scrub, ...picks]) el.disabled = false;

  const resize = globalThis.ResizeObserver ? new ResizeObserver(() => { measure(); drawAir(); }) : null;
  resize?.observe(stage);
  // The first evening plays by itself once the desk is on screen, and waits while it is out of sight.
  let timer = 0;
  const watch = globalThis.IntersectionObserver ? new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (!seen && playing) { stop(); held = true; } else if (seen && held) { held = false; start(); }
    if (seen && !touched && !timer && !finished.size && !ctx.reducedMotion()) timer = setTimeout(() => { if (!dead && !touched && seen) start(); }, 900);
  }, { threshold: .35 }) : null;
  watch?.observe(stage);

  requestAnimationFrame(() => {
    if (dead) return;
    lay(run.id);
    if (ctx.reducedMotion()) for (const { id } of DESIGNS) finished.add(id);
    if (finished.has(run.id)) finish(); else { draw(); score(); }
  });
  return () => { dead = true; stop(); clearTimeout(timer); resize?.disconnect(); watch?.disconnect(); };
}
