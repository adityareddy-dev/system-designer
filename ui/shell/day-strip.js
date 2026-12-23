// A problem's day in one small picture: traffic from midnight to midnight as a cut of paper under that day's sky, with a
// flag where each event lands. content/data/lite.json carries the levels (tools/gen-content.mjs writes them from the engine).
import { daylight, cssHex, SKY_HOURS } from '../../render/daylight.js';
import { LEVELS } from '../../sim/curve.js';
import { h, ico } from './dom.js';

const HOUR = 3600000;
export const DAY_SKY = 'linear-gradient(90deg,' + SKY_HOURS.map((at) => `${cssHex(daylight(at * HOUR).paper)} ${((at / 24) * 100).toFixed(1)}%`).join(',') + ')';

const clock = (minute) => String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
const minuteOf = (at) => { const [hours, minutes] = String(at || '').split(':').map(Number); return hours * 60 + (minutes || 0); };
export const perSecond = (n) => (n >= 1000 ? (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace('.0', '') + 'K' : String(n)) + '/s';

// "Peaks at 15K/s, 19:40", or how much it carries when the day has no peak to speak of.
export function peakLine(problem) {
  if (!problem.day) return '';
  const low = Math.min(...[...problem.day].map((c) => LEVELS.indexOf(c)));
  return low >= 46 ? `A steady ${perSecond(problem.peak)}` : `Peaks at ${perSecond(problem.peak)}, ${clock(problem.day.indexOf('/') * 10)}`;
}

// The top edge of the hills in a 144 by 64 box, a point for every ten minutes. `share` draws a lighter day to the same scale.
// The levels come in 64 steps, so neighbours a step or two apart are drawn as one slope. A spike is a real edge and stays one.
export function dayOutline(day, share = 1) {
  const level = [...day].map((c) => LEVELS.indexOf(c));
  const y = level.map((v, i) => {
    let sum = 0, n = 0;
    for (let k = Math.max(0, i - 4); k <= Math.min(level.length - 1, i + 4); k++) if (Math.abs(level[k] - v) <= 2) { sum += level[k]; n++; }
    return (64 - (sum / n / 63) * 54 * share).toFixed(1);
  });
  return `M0 ${y[0]}L${y.map((v, i) => i + .5 + ' ' + v).join('L')}L144 ${y.at(-1)}`;
}
// Where each event's flag stands, from 0 to 1 across the day. Flags that would cover each other step down a row.
export function dayFlags(problem, room) {
  const ends = [];
  return (problem.events || []).map((e) => [minuteOf(e.at) / 1440, e.id]).filter(([at]) => Number.isFinite(at)).sort((a, b) => a[0] - b[0])
    .map(([at, id]) => { let row = 0; while (at < (ends[row] ?? 0)) row++; ends[row] = at + room; return { at, id, row }; });
}

// `big` adds the hours underneath and the picture of each event on its flag. `today` is a lighter day drawn in front of it, to the same scale.
export function dayStrip(problem, { big = false, today = null } = {}) {
  if (!problem.day) return null;
  const line = dayOutline(problem.day), front = today && dayOutline(today.day, today.peak / problem.peak);
  const flags = dayFlags(problem, big ? .05 : .06);
  return h('span', { class: 'sh-day' + (big ? ' sh-day--big' : '') + (front ? ' sh-day--later' : ''), 'aria-hidden': 'true' },
    h('span', { class: 'sh-day-sky', style: 'background:' + DAY_SKY, html: `<svg viewBox="0 0 144 64" preserveAspectRatio="none"><path class="sh-day-hill" d="${line}V66H0z"/><path class="sh-day-line" d="${line}"/>${front ? `<path class="sh-day-today" d="${front}V66H0z"/><path class="sh-day-line" d="${front}"/>` : ''}</svg>` },
      flags.map(({ at, id, row }) => h('i', { class: 'sh-day-flag' + (at > .94 ? ' is-left' : ''), style: `left:${(at * 100).toFixed(2)}%;--row:${row}` }, big ? ico('ev.' + id, 18) : null))),
    big ? h('span', { class: 'sh-day-axis' }, ['00:00', '06:00', '12:00', '18:00', '24:00'].map((text) => h('span', { text }))) : null);
}
