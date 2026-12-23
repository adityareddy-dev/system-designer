// Run bar: play, clock and speed, the day strip, live SLO meters, what one moving request stands for, and the event banner.
import { h, iconEl, fmtNum, fmtUsd, fmtMs, fmtPct, clamp, approx } from './util.js';
import { shapeSvg } from '../../assets/shapes.js';
import { createDayStrip } from './day-strip.js';

const SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
// The same three marks the cards on the canvas use, so a state is a shape as well as a colour.
// The status marks: a tick in a circle, a warning triangle and a cross in an octagon, so the state never rests on colour alone.
export const MARK = {
  ok: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6" fill="var(--mint)" stroke="var(--ink)" stroke-width="1.6"/><path d="M5 8.2 7.2 10.4 11 5.8" fill="none" stroke="var(--ink)" stroke-width="1.8"/></svg>',
  warn: '<svg viewBox="0 0 16 16"><path d="M8 1.6 15 14H1Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6v4M8 11.2v1.6" stroke="var(--ink)" stroke-width="1.7"/></svg>',
  bad: '<svg viewBox="0 0 16 16"><path d="M5.2 1.2h5.6l4 4v5.6l-4 4H5.2l-4-4V5.2Z" fill="var(--tomato)" stroke="var(--ink)" stroke-width="1.6"/><path d="m5.4 5.4 5.2 5.2m0-5.2-5.2 5.2" stroke="var(--ink)" stroke-width="1.8"/></svg>',
};

export function createHud(host, { catalog, mode, day = () => null, reduced = () => false, onStart, onPause, onResume, onSpeed, onReset }) {
  const sandbox = mode === 'sandbox';
  const lesson = mode === 'lesson' || mode === 'intro';
  const root = h('section', { class: 'pl-hud' + (sandbox ? ' pl-hud--sandbox' : '') + (lesson ? ' pl-hud--lesson' : ''), 'aria-label': 'Live status' });
  host.append(root);

  // controls
  const playBtn = h('button', { class: 'pl-btn pl-btn--primary pl-play', type: 'button', 'aria-label': 'Start day' }, iconEl('ui.play', 20), h('span', { class: 'pl-play-l', text: 'Start day' }));
  const resetBtn = h('button', { class: 'pl-btn pl-btn--small pl-reset', type: 'button', 'aria-label': 'Back to drawing', title: 'Stop the day and go back to drawing', onClick: () => onReset?.() }, iconEl('ui.restart', 18), h('span', { class: 'pl-reset-l', text: 'Back to drawing' }));
  const speedPill = h('div', { class: 'pl-speed', role: 'radiogroup', 'aria-label': 'Speed' });
  const speedBtns = SPEEDS.map((s) => {
    const b = h('button', { class: 'pl-speed-b', type: 'button', role: 'radio', 'aria-checked': 'false', 'aria-label': `${s}× speed`, onClick: () => { ran = true; onSpeed?.(s); } }, `${s}×`);
    speedPill.append(b);
    return [s, b];
  });
  const clock = h('div', { class: 'pl-clock', 'aria-label': 'Simulated time' }, h('span', { class: 'pl-clock-t pl-mono', text: '00:00' }));
  // the slow-device note shrinks to this label once its sentence has been shown
  const slowChip = h('span', { class: 'pl-chip pl-slow-chip', role: 'status', title: 'The day is still correct, it just plays back slower on this device', hidden: '' });
  const ctl = h('div', { class: 'pl-hud-ctl' }, playBtn, resetBtn, clock, speedPill, slowChip);

  const strip = createDayStrip({ onReduced: reduced });

  // meters
  const meters = h('div', { class: 'pl-meters', role: 'group', 'aria-label': 'Live targets' });
  const M = {};
  function meter(key, label) {
    const val = h('b', { class: 'pl-mono pl-m-v', text: '–' });
    const sub = h('span', { class: 'pl-m-sub' });
    const mark = h('span', { class: 'pl-ic pl-m-mark', 'aria-hidden': 'true' });
    const el = h('div', { class: 'pl-meter', 'data-meter': key },
      mark, h('div', { class: 'pl-m-top' }, h('span', { class: 'pl-m-l', text: label })), val, sub);
    M[key] = { el, val, sub, mark };
    meters.append(el);
  }
  if (sandbox) {
    meter('avail', 'Served now'); meter('lat', 'p99 now'); meter('cost', 'Cost / mo'); meter('busy', 'Busiest part');
  } else {
    meter('avail', lesson ? 'Served now' : 'Day served'); meter('lat', 'Speed (p99)'); meter('safe', 'Data safety'); meter('cost', 'Cost / mo');
  }
  const buildNote = h('div', { class: 'pl-buildnote' });
  if (lesson) {
    meter('lag', 'Completion lag');
    M.lag.el.hidden = true;
  }

  // legend
  const legend = h('div', { class: 'pl-legend', 'aria-label': 'Legend' });
  const scaleEl = h('span', { class: 'pl-legend-scale' });
  legend.append(scaleEl, h('span', { class: 'pl-legend-types' }));

  const measurements = h('div', { class: 'pl-hud-mid', id: 'pl-live-measurements' }, meters, buildNote);
  if (lesson) {
    const toggle = h('button', { class: 'pl-btn pl-measurements-toggle', type: 'button', 'aria-label': 'Live measurements', 'aria-expanded': 'false', 'aria-controls': measurements.id, onClick: () => {
      const expanded = root.classList.toggle('pl-hud--expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
    } }, 'Metrics');
    ctl.append(toggle);
    measurements.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      root.classList.remove('pl-hud--expanded');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
      event.stopPropagation();
    });
    measurements.tabIndex = 0;
    measurements.setAttribute('role', 'region');
    measurements.setAttribute('aria-label', 'Live measurements');
  }
  root.append(ctl, strip.el, measurements, legend);

  // event banner (lives in the stage, not the strip)
  const banner = h('div', { class: 'pl-banner', role: 'status', 'aria-live': 'polite', hidden: '' });
  // On a phone the banner is one line; a tap opens the whole description and a second tap folds it again.
  banner.addEventListener('click', () => banner.classList.toggle('pl-banner--open'));
  host.append(banner);

  let phase = 'build';
  // the player has run this day; until then a clock held by the intro keeps the start label instead of "Resume"
  let ran = false;
  let speed = 1;
  let legendKey = '';

  function syncDay(st = null) {
    const d = day();
    if (!d) return;
    const events = (st?.events || []).filter((e) => e.active || e.done)
      .map((e) => ({ ...e, key: e.id + '@' + e.atMs, severity: catalog.eventById.get(e.id)?.severity }));
    strip.update({ forecast: d.forecast, minutes: d.minutes, clockMs: phase === 'build' ? null : d.clockMs, events, running: phase === 'running' });
  }

  let hasParts = true;
  let lastIssues = [];
  playBtn.addEventListener('click', () => {
    if (phase !== 'running') ran = true;
    if (phase === 'build') onStart?.();
    else if (phase === 'running') onPause?.();
    else if (phase === 'paused') onResume?.();
  });

  function setPhase(p) {
    phase = p;
    if (p === 'build') ran = false;
    root.dataset.phase = p;
    if (p === 'build') buildMeters(null);
    const lab = playBtn.querySelector('.pl-play-l');
    const ico = playBtn.querySelector('.pl-ic');
    const set = (id, text, aria) => { ico.innerHTML = iconEl(id, 20).innerHTML; lab.textContent = text; playBtn.setAttribute('aria-label', aria); };
    if (p === 'build' || (p === 'paused' && !ran)) set('ui.play', sandbox || lesson ? 'Run' : 'Start day', sandbox || lesson ? 'Run, start the traffic day' : 'Start day');
    else if (p === 'running') set('ui.pause', 'Pause', 'Pause');
    else if (p === 'paused') set('ui.play', 'Resume', 'Resume');
    else set('ui.restart', 'Done', 'Day finished');
    playBtn.disabled = p === 'done' || (p === 'build' && !hasParts);
    resetBtn.hidden = p === 'build' || sandbox || lesson;
    speedPill.hidden = p === 'build';
    clock.hidden = p === 'build';
    if (p === 'build') syncDay();
  }

  function setSpeed(s) {
    speed = s;
    for (const [v, b] of speedBtns) { b.setAttribute('aria-checked', String(v === s)); b.classList.toggle('pl-speed-b--on', v === s); }
  }

  function meterSet(key, { text, sub, title, status }) {
    const m = M[key];
    if (!m) return;
    if (m.val.textContent !== text) m.val.textContent = text;
    if (m.sub.textContent !== (sub || '')) { m.sub.textContent = sub || ''; m.sub.title = title || sub || ''; }
    const state = phase === 'build' ? 'idle' : status || 'ok';
    if (m.el.dataset.status !== state) { m.el.dataset.status = state; m.mark.innerHTML = MARK[state] || ''; }
  }

  function update(st, extra = {}) {
    if (!st) return;
    const tgt = extra.problem?.requirements || {};
    const clockT = st.clockLabel || '00:00';
    clock.firstChild.textContent = clockT;
    const t = st.traffic || {};
    const offered = t.offeredRps || 0;
    const succ = offered > 0 ? (t.successRps || 0) / offered : 1;
    const p99 = st.slo?.latency?.p99Ms;
    syncDay(st);

    const cost = st.cost || {};
    const slo = st.slo || {};
    if (sandbox) {
      // a low success rate with nothing busy means requests have no path: say so beside the number
      const busyMax = Math.max(0, ...(st.nodes || []).map((n) => n.util || 0));
      const pathNote = offered > 0 && succ < 0.5 && busyMax < 0.2 && lastIssues.some((i) => i.level === 'error' || i.code === 'disconnected')
        ? (lastIssues.some((i) => i.code === 'disconnected') ? 'a source is not connected' : 'some requests have no path') : null;
      meterSet('avail', { text: offered > 0 ? fmtPct(succ) : '–', sub: pathNote || `${fmtNum(t.successRps || 0)} of ${fmtNum(offered)} req/s`, status: succ > 0.99 ? 'ok' : succ > 0.9 ? 'warn' : 'bad' });
      meterSet('lat', { text: p99 != null ? fmtMs(p99) : '–', sub: 'for 99 of 100 requests', status: p99 > 1000 ? 'bad' : p99 > 300 ? 'warn' : 'ok' });
      meterSet('cost', { text: fmtUsd(cost.perMonth), sub: 'approx. per month', status: 'ok' });
      const busiest = (st.nodes || []).reduce((a, n) => (n.util > (a?.util ?? -1) ? n : a), null);
      const el = busiest && catalog.elementById.get(busiest.type);
      meterSet('busy', { text: busiest ? Math.round(busiest.util * 100) + '%' : '–', sub: busiest ? (el?.name || busiest.type) : 'nothing placed', status: busiest ? (busiest.util > 1 ? 'bad' : busiest.util > 0.7 ? 'warn' : 'ok') : 'ok' });
    } else {
      const a = slo.availability || {};
      // a lesson shows what is happening now, so a fix turns green at once instead of waiting out the earlier minutes
      // with a queue in the picture, work that waits in line is accepted, not failed: show what the door took, and the line beside it
      const queued = lesson ? (st.nodes || []).filter((n) => catalog.elementById.get(n.type)?.kind === 'queue') : [];
      root.classList.toggle('pl-hud--queues', queued.length > 0);
      const accepted = offered > 0 ? clamp(queued.reduce((sum, n) => sum + (n.queueAcceptedRps || 0), 0) / offered, 0, 1) : 1;
      const aVal = lesson ? (queued.length ? accepted : (offered > 0 ? succ : 1)) : (a.actual ?? 1);
      const aTgt = a.target ?? tgt.availability;
      const aOk = aVal >= aTgt;
      const waiting = queued.reduce((x, n) => x + (n.queueDepth || 0), 0);
      if (M.lag) {
        M.lag.el.hidden = !queued.length;
        const age = Math.max(0, ...queued.map((n) => n.oldestJobAgeSec || 0));
        const risk = Math.max(0, ...queued.map((n) => (n.oldestJobAgeSec || 0) / (n.queueLimitSec || 1)));
        const drain = queued.reduce((sum, n) => sum + (n.queueDrainRps || 0), 0);
        meterSet('lag', { text: `≈ ${fmtNum(age)} s oldest`, sub: `≈ ${fmtNum(drain)}/s completed drain (smoothed)`, status: risk >= 1 ? 'bad' : risk >= 0.5 ? 'warn' : 'ok' });
        M.safe.el.querySelector('.pl-m-l').textContent = queued.length ? 'Expiry risk' : 'Data safety';
        M.lat.el.querySelector('.pl-m-l').textContent = queued.length ? 'Acceptance p99' : 'Speed (p99)';
      }
      if (M.avail) M.avail.el.querySelector('.pl-m-l').textContent = queued.length ? 'Accepted now' : lesson ? 'Served now' : 'Day served';
      meterSet('avail', { text: fmtPct(aVal), sub: queued.length ? (waiting > 0 ? `${fmtNum(waiting)} jobs waiting in line (approx.)` : `target ${fmtPct(aTgt)}`) : `target ${fmtPct(aTgt)}${lesson || !(offered > 0) ? '' : `, now ${fmtPct(succ)}`}`, status: aOk ? 'ok' : (queued.length && aVal > 0.9 ? 'warn' : 'bad') });
      const l = slo.latency || {};
      const lt = l.targetMs ?? tgt.latencyP99Ms?.default ?? 200;
      // the request type furthest from its own target right now, against that target
      const plural = l.typeId && Object.keys(tgt.mix || {}).length > 1 ? catalog.requestById.get(l.typeId)?.plural || '' : '';
      const ty = plural && plural[0].toUpperCase() + plural.slice(1), met = l.shareOk != null ? 'met\u00a0' + fmtPct(l.shareOk, 0) : '';
      // a long type name leaves its target to the brief and the tooltip, so the line is never cut
      const parts = [ty.length > 9 && met ? '' : fmtMs(lt).replace(' ', '\u00a0'), met].filter(Boolean).join(', ');
      meterSet('lat', { text: l.p99Ms != null ? fmtMs(l.p99Ms) : '–', sub: `${ty ? ty + ':' : 'target'} ${parts}`, title: l.shareOk != null ? `${ty || 'Requests'} finished within ${fmtMs(lt)} in ${fmtPct(l.shareOk, 0)} of the minutes so far` : '', status: l.p99Ms == null || l.p99Ms <= lt ? 'ok' : 'bad' });
      if (queued.length) {
        const ack = Math.max(0, ...queued.map((n) => n.p99Ms || 0));
        meterSet('lat', { text: `≈ ${fmtMs(ack)}`, sub: 'Queue hop only, before the job completes', status: 'ok' });
      }
      const s = slo.safety || {};
      const promises = s.promiseFailures || [];
      const bad = (s.lostWrites || 0) > 0 || (s.duplicates || 0) > 0 || (s.complianceFailed?.length || 0) > 0 || promises.length > 0;
      const gaps = s.complianceFailed?.length || 0;
      const promiseText = promises.map(f => f.message).join(' ');
      // only what went wrong is counted, in the debrief's words, so the line stays short enough to read whole
      const counts = [[s.lostWrites, 'lost'], [s.duplicates, 'twice'], [s.staleReads, 'stale']].filter(([n]) => n > 0).map(([n, word]) => `${fmtNum(n)} ${word}`);
      if (gaps) counts.unshift(`${gaps} audit gap${gaps > 1 ? 's' : ''}`);
      const safeSub = `${promiseText ? promiseText + ' ' : ''}${counts.join(', ') || 'nothing lost or stale'}`;
      meterSet('safe', { text: bad ? 'At risk' : 'Safe', sub: safeSub, status: bad ? 'bad' : 'ok' });
      if (queued.length && !promises.length) {
        const risk = Math.max(0, ...queued.map((n) => (n.oldestJobAgeSec || 0) / (n.queueLimitSec || 1)));
        const limit = Math.min(...queued.map((n) => n.queueLimitSec || 1));
        meterSet('safe', { text: risk >= 1 ? 'Over deadline' : risk >= 0.5 ? 'Approaching' : 'Within deadline', sub: `Job deadline ≈ ${fmtNum(limit)} s. Acceptance does not guarantee completion.`, status: risk >= 1 ? 'bad' : risk >= 0.5 ? 'warn' : 'ok' });
      }
      const bud = cost.budget || tgt.budgetPerMonth || 1;
      const ratio = (cost.perMonth || 0) / bud;
      // in a lesson about something else, the bill is shown but not judged
      const judged = !lesson || extra.goalMetric === 'cost';
      meterSet('cost', { text: fmtUsd(cost.perMonth), sub: judged ? `budget ${fmtUsd(bud)}` : 'approx. per month', status: !judged || ratio <= 1 ? 'ok' : ratio <= 1.25 ? 'warn' : 'bad' });
    }
    legendUpdate(st, extra);
  }

  function legendUpdate(st, extra) {
    // One moving shape stands for a round number of requests; the canvas picks it and draws by it.
    const scale = extra.dotScale || 1;
    const types = extra.types || [];
    const key = scale + '|' + types.join();
    if (key === legendKey) return;
    legendKey = key;
    scaleEl.textContent = scale > 1 ? `Each shape ≈ ${fmtNum(scale)} requests` : 'Each shape is a request';
    scaleEl.title = 'About how many real requests one moving shape stands for';
    const box = legend.querySelector('.pl-legend-types');
    box.replaceChildren();
    // the biggest three speak for a long mix; the brief lists every type with its shape and its share
    const known = types.map((id) => catalog.requestById.get(id)).filter(Boolean), shown = known.length > 4 ? known.slice(0, 3) : known;
    for (const rt of shown) {
      const s = h('span', { class: 'pl-legend-t', title: rt.name, style: { color: `var(--req-${rt.family})` } });
      try { s.innerHTML = shapeSvg(rt.shape, { size: 12, fill: 'currentColor' }); } catch { /* optional */ }
      s.append(h('span', { class: 'pl-legend-n', text: rt.name }));
      box.append(s);
    }
    const rest = known.slice(shown.length);
    if (rest.length) box.append(h('span', { class: 'pl-legend-n', title: rest.map((rt) => rt.name).join(', '), text: `and ${rest.length} more` }));
  }

  function showBanner(ev, severity = 2, still = false) {
    banner.hidden = false;
    banner.className = 'pl-banner pl-banner--' + severity + (still ? ' pl-banner--still' : '');
    banner.replaceChildren(iconEl('ev.' + ev.id, 30, 'pl-ic pl-banner-ic'),
      h('div', { class: 'pl-banner-txt' }, h('b', { text: ev.name }), h('span', { text: ev.description || '' })));
    // a second event while the first is still up lands again instead of only swapping its words
    if (!still) { banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = ''; }
  }
  function hideBanner() { banner.hidden = true; }

  // The size a part needs, from the peak check's own fix: "Web servers: about 25 servers for the peak, you have 2".
  function needText(issues, id) {
    const f = (issues || []).find((i) => i.code === 'peak-risk' && i.nodeId === id && i.fix)?.fix;
    if (!f) return '';
    const lw = String((catalog.elementById.get(((issues || []).find((i) => i.nodeId === id) || {}).type)?.units?.label) || '');
    const unit = (f.word || lw || 'units').toLowerCase();
    return `about ${f.units} ${unit} for the peak, you have ${f.now}`;
  }
  function riskyText(risky, arr, issues) {
    const n = risky[0], el = catalog.elementById.get(n.type), knobs = el?.knobs || [];
    if (risky.length === 1 && el?.kind === 'compute' && knobs.includes('units') && (el.units?.max ?? 1) > 1) {
      const lw = el.units.label || 'unit', word = (/s$/.test(lw) ? lw : lw + 's').replace(/^./, (c) => c.toUpperCase());
      const need = needText(issues, n.id);
      return need ? `${el.name}: ${need}` : `${el.name}: raise ${word}${knobs.includes('autoscale') ? ' or turn on autoscaling' : ''}`;
    }
    if (risky.length > 1) {
      const withFix = risky.map((r) => ({ r, t: needText(issues, r.id) })).find((x) => x.t);
      if (withFix) return `${risky.length} parts may not hold: ${catalog.elementById.get(withFix.r.type)?.name || 'one'} needs ${withFix.t}`;
    }
    return risky.length === 1 ? `${el?.name || 'One part'} may not hold at the normal peak` : `${risky.length} parts may not hold at the normal peak`;
  }
  // Before the day runs the meters show dashes, the targets, and the projected bill, so the bar looks the way it will while the day runs.
  function buildMeters(cost, targets) {
    const t = targets || {};
    const dash = { text: '—', status: 'ok' };
    if (sandbox) {
      meterSet('avail', { ...dash, sub: 'starts when the day runs' });
      meterSet('lat', { ...dash, sub: 'for 99 of 100 requests' });
      meterSet('busy', { ...dash, sub: 'starts when the day runs' });
      if (cost == null) meterSet('cost', { text: '—', sub: 'approx. per month', status: 'ok' });
    } else {
      const lt = t.latencyP99Ms?.default;
      meterSet('avail', { ...dash, sub: t.availability != null ? `target ${fmtPct(t.availability)}` : 'starts when the day runs' });
      meterSet('lat', { ...dash, sub: lt != null ? `target ${fmtMs(lt)}` : 'starts when the day runs' });
      meterSet('safe', { ...dash, sub: 'starts when the day runs' });
      if (cost == null) meterSet('cost', { text: '—', sub: t.budgetPerMonth != null ? `budget ${fmtUsd(t.budgetPerMonth)}` : 'approx. per month', status: 'ok' });
    }
    if (cost != null) {
      const bud = t.budgetPerMonth;
      meterSet('cost', { text: fmtUsd(cost), sub: sandbox || !bud ? 'projected, before usage' : `projected, budget ${fmtUsd(bud)}`, status: 'ok' });
    }
  }
  // Build-step status: a green "holds" only for a design that serves every request type at peak with no open warnings.
  function setBuild(est, issues, sizes, { advice = true, limits = 'Rough capacity check. Deadlines, retries and event recovery are unchecked.', targets = null } = {}) {
    buildNote.replaceChildren();
    if (phase === 'build') syncDay();
    const list = issues || [];
    lastIssues = list;
    const errors = list.filter((i) => i.level === 'error');
    const warns = list.filter((i) => i.level === 'warn');
    if (est) {
      const arr = Array.isArray(est.nodes) ? est.nodes : [];
      const built = arr.some((n) => catalog.elementById.get(n.type)?.kind !== 'source');
      const cost = est.perMonth ?? est.cost?.perMonth ?? est.costPerMonth;
      if (phase === 'build') buildMeters(built && cost != null ? cost : null, targets);
      if (built && cost != null) buildNote.append(h('span', { class: 'pl-chip pl-chip--cost', title: 'Fixed monthly cost of the parts; pay-per-use charges are added as the day runs (approx.)' }, iconEl('ui.cost', 14), 'Projected ', approx(fmtUsd(cost) + '/mo'), ' + usage'));
      const risky = arr.filter((n) => n.holds === false || n.ok === false || (n.util ?? n.peakUtil ?? 0) > 1);
      const share = est.successAtPeak ?? 1;
      let chip;
      const typeNames = [...new Set(errors.map((i) => i.type).filter(Boolean))].map((t) => catalog.requestById.get(t)?.plural || t);
      const noPath = typeNames.length ? `${typeNames.length > 2 ? typeNames.slice(0, 2).join(', ') + ' and more' : typeNames.join(' and ')} have no path yet` : 'Some requests have no path yet';
      hasParts = built;
      if (phase === 'build') { playBtn.disabled = !built; playBtn.title = built ? '' : 'Add parts and connect them first'; }
      if (!built) chip = h('span', { class: 'pl-chip' }, iconEl('ui.info', 14), (globalThis.matchMedia?.('(max-width: 719px)').matches ? 'Nothing to test yet: tap Add component, then connect it' : 'Nothing to test yet: drag a part in from the left, then connect it'));
      else if (errors.length) chip = h('button', { class: 'pl-chip pl-chip--warn pl-chip--btn', type: 'button', title: 'Show what is missing' }, iconEl('ui.warn', 14), noPath.charAt(0).toUpperCase() + noPath.slice(1));
      else if (risky.length) chip = h('button', { class: 'pl-chip pl-chip--warn pl-chip--btn', type: 'button', title: 'Show which parts' }, iconEl('ui.warn', 14), advice ? riskyText(risky, arr, sizes || []) : `${risky.length} part${risky.length === 1 ? '' : 's'} above estimated capacity at the normal peak`);
      else if (share < 0.999) chip = h('span', { class: 'pl-chip pl-chip--warn' }, iconEl('ui.warn', 14), `About ${fmtPct(share)} would succeed at the normal peak`);
      else {
        // the check runs at the busiest minute of a normal day, and again at the problem's biggest traffic event
        const sp = est.spike;
        const ev = sp ? `the ${sp.name.toLowerCase()} (${Math.round(sp.factor * 10) / 10}×)` : '';
        const tip = limits;
        if (sp && !sp.holds) chip = h('button', { class: 'pl-chip pl-chip--warn pl-chip--btn', type: 'button', title: tip }, iconEl('ui.warn', 14), `Capacity snapshot: peak below limit; ${ev} above it`);
        else if (warns.length) chip = h('span', { class: 'pl-chip', title: tip }, iconEl('ui.info', 14), 'Capacity snapshot below limit; check warnings');
        else chip = h('span', { class: 'pl-chip', title: tip }, iconEl('ui.info', 14), sp ? `Capacity snapshot below limit, including ${ev}` : 'Capacity snapshot below limit');
      }
      // the status line itself: on a phone it is the one line that shows, the rest opens from the chevron beside it
      chip.classList.add('pl-chip--main');
      const label = h('span', { class: 'pl-chip-t' });
      label.append(...[...chip.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('pl-ic'))));
      chip.append(label);
      buildNote.append(chip, h('details', { class: 'pl-preview-limits pl-small' }, h('summary', { text: /already above|above the .*deadline/.test(limits) ? 'Rough check: a speed or deadline risk is already visible' : 'Rough check: deadlines, retries and event recovery are unchecked' }), h('p', { text: limits }))); 
    }
    const errs = list.filter((i) => i.level !== 'info');
    if (errs.length && hasParts) buildNote.append(h('button', { class: 'pl-chip pl-chip--warn pl-chip--btn', type: 'button', title: 'Show the list' }, iconEl('ui.warn', 14), `${errs.length} thing${errs.length > 1 ? 's' : ''} to check`));
    // phones: one line of status, and a chevron that opens the rest (the capacity note, the count of things to check)
    if (est && buildNote.children.length > 1) {
      const open = buildNote.classList.contains('pl-buildnote--open');
      const more = h('button', { class: 'pl-note-more', type: 'button', 'aria-label': open ? 'Show less status' : 'Show all status details', 'aria-expanded': String(open), onClick: () => {
        const on = buildNote.classList.toggle('pl-buildnote--open');
        more.setAttribute('aria-expanded', String(on));
        more.setAttribute('aria-label', on ? 'Show less status' : 'Show all status details');
      } }, iconEl('ui.chevron-down', 18));
      buildNote.append(more);
    }
  }

  setPhase('build'); setSpeed(1);
  return {
    el: root, setPhase, setSpeed, update, showBanner, hideBanner, setBuild,
    setSlow(text) { if (slowChip.textContent !== text) { slowChip.textContent = text; } slowChip.hidden = !text; },
    // the key is filled in before the day runs, so the bar's height is known while drawing
    setTypes(types) { legendUpdate(null, { types }); },
    // keyboard starts and resumes count as the player running the day
    markRan() { ran = true; if (phase === 'paused') setPhase('paused'); },
    refreshColors() { strip.refresh(); },
    resetHistory() { strip.refresh(); syncDay(); },
    destroy() { strip.destroy(); },
  };
}
