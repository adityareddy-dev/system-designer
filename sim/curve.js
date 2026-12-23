// The shape of a day of traffic: the hourly curve a problem follows and how a surge rises and falls. The engine runs on it,
// and the problem cards draw it.
import { parseClock } from './util.js';

export function buildCurve(world, traffic) {
  const out = new Float64Array(1440);
  const id = traffic.curve;
  const params = traffic.params || {};
  const hourly = (arr, m) => {
    const h = m / 60;
    const h0 = Math.floor(h) % 24, h1 = (h0 + 1) % 24, f = h - Math.floor(h);
    return arr[h0] * (1 - f) + arr[h1] * f;
  };
  if (Array.isArray(world.curves[id])) {
    for (let m = 0; m < 1440; m++) out[m] = hourly(world.curves[id], m);
  } else if (id === 'deadline') {
    const base = world.curves['consumer-evening'];
    const dl = Math.min(1439, Math.floor(parseClock(params.deadlineAt || '23:59') / 60000));
    const climb = Math.max(1, Math.round((params.climbHours || 6) * 60));
    const start = Math.max(0, dl - climb);
    const b0 = hourly(base, start) * 0.4;
    for (let m = 0; m < 1440; m++) {
      if (m < start) out[m] = hourly(base, m) * 0.4;
      else if (m <= dl) out[m] = b0 + (1 - b0) * ((m - start) / Math.max(1, dl - start));
      else out[m] = 0.1;
    }
  } else if (id === 'drop') {
    out.fill(0.1);
  } else {
    for (let m = 0; m < 1440; m++) out[m] = hourly(world.curves.flat, m);
  }
  return out;
}

export function numDur(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

// How much a surge multiplies its traffic at one moment.
export function envelope(ef, now) {
  const p = ef.params;
  const F = numDur(p.factor, 1);
  const ramp = numDur(p.rampSec, 0) * 1000, hold = numDur(p.holdSec, 0) * 1000, decay = numDur(p.decaySec, 0) * 1000;
  const e = now - ef.startMs;
  if (e < ramp) return 1 + (F - 1) * (e / ramp);
  if (e < ramp + hold) return F;
  if (e < ramp + hold + decay) return F - (F - 1) * ((e - ramp - hold) / decay);
  return 1;
}

// One letter for each of 64 levels.
export const LEVELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// A day small enough to ship with the list of problems: its peak, and the highest level in every ten minutes.
export function shortDay(rate) {
  const top = Math.max(...rate);
  return { peak: Math.round(top), day: Array.from({ length: 144 }, (_, i) => LEVELS[Math.round((Math.max(...rate.subarray(i * 10, i * 10 + 10)) / top) * 63)]).join('') };
}

// Requests a second at each minute of a problem's day, as its users send them. Attack traffic is left out.
export function dayTraffic(world, eventById, problem) {
  const curve = buildCurve(world, problem.traffic), mix = problem.requirements.mix, all = Object.values(mix).reduce((s, v) => s + v, 0) || 1;
  const surges = (problem.events || []).flatMap((entry) => (eventById.get(entry.id)?.effects || []).filter((ef) => ef.op === 'traffic').map((ef) => {
    const { target, ...own } = entry.params || {}, params = { ...ef.params, ...own };
    return { params, startMs: typeof entry.atMs === 'number' ? entry.atMs : parseClock(entry.at) };
  }));
  return curve.map((level, minute) => {
    let sum = 0;
    for (const [type, part] of Object.entries(mix)) {
      let mul = 1;
      for (const s of surges) if (minute * 60000 >= s.startMs && (!s.params.types || s.params.types.includes(type))) mul *= envelope(s, minute * 60000);
      sum += (part / all) * mul;
    }
    return problem.requirements.peakRps * level * sum;
  });
}
