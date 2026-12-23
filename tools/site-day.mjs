// The paper day of a problem as plain markup, for the readable pages and the link previews. Same geometry as the game's own cards.
import { DAY_SKY, dayFlags, dayOutline, peakLine } from '../ui/shell/day-strip.js';
import { icon } from '../assets/icons/index.js';
import { dayTraffic, shortDay } from '../sim/curve.js';
import { applyVariant } from '../compete/daily.js';

// One date's day, as the Challenge screen draws it: that date's times and strength, without giving away its surprise event.
export function dailyDay(problem, variant, catalog) {
  const p = applyVariant(problem, variant, catalog);
  p.events = p.events.filter((e) => e.id !== variant?.extraEventId || (problem.events || []).some((x) => x.id === e.id));
  return { ...p, ...shortDay(dayTraffic(catalog.world, catalog.eventById, p)) };
}

export function dayMarkup(problem, { size = 18, room = .05 } = {}) {
  if (!problem?.day) return '';
  const line = dayOutline(problem.day);
  const flags = dayFlags(problem, room).map(({ at, id, row }) => `<i class="day-flag${at > .94 ? ' is-left' : ''}" style="left:${(at * 100).toFixed(2)}%;--row:${row}">${icon('ev.' + id, { size })}</i>`).join('');
  return `<div class="day-sky" style="background:${DAY_SKY}"><svg viewBox="0 0 144 64" preserveAspectRatio="none" aria-hidden="true"><path fill="#FFFCF4" d="${line}V66H0z"/><path fill="none" stroke="#141414" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" d="${line}"/></svg>${flags}</div>`;
}
export const dayHours = ['00:00', '06:00', '12:00', '18:00', '24:00'].map((t) => `<span>${t}</span>`).join('');
export const daySummary = (problem) => peakLine(problem);
