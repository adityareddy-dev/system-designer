// Step 1: read the brief and ask clarifying questions.
import { loadSummary } from './load-labels.js';
import { h, iconEl } from './util.js';
import { dayStrip, peakLine, perSecond } from '../shell/day-strip.js';

export function renderClarify(host, { problem, revealed, onReveal, onNext, snd, warm, day }) {
  host.replaceChildren();
  const qs = problem.clarify || [];
  const count = h('span', { class: 'pl-muted' });
  const list = h('div', { class: 'pl-qlist' });
  const upd = () => { count.textContent = `${revealed.size} of ${qs.length} asked`; };
  qs.forEach((q, i) => {
    const ans = h('div', { class: 'pl-qa', role: 'region', 'aria-live': 'polite' });
    const btn = h('button', { class: 'pl-q', type: 'button', 'aria-expanded': 'false' },
      iconEl('ui.chevron-right', 16, 'pl-ic pl-q-chev'), h('span', { text: q.q }));
    const card = h('div', { class: 'pl-qcard' }, btn, ans);
    const open = () => {
      btn.setAttribute('aria-expanded', 'true');
      card.classList.add('pl-q--open');
      ans.textContent = q.a;
    };
    btn.addEventListener('click', () => {
      if (!revealed.has(i)) { revealed.add(i); onReveal?.(i); snd?.('ui.tap'); }
      open(); upd();
    });
    list.append(card);
    if (revealed.has(i)) open();
  });
  upd();
  // The day this design has to survive, before anything else. A warm-up stands in front of the real day, to the same scale.
  const picture = day && dayStrip(day.full, { big: true, today: day.today });
  const load = loadSummary(problem);
  host.append(
    ...(picture ? [h('figure', { class: 'pl-sheet-day' }, picture, h('figcaption', {},
      day.today ? h('span', { class: 'pl-day-key pl-day-key--today', text: `Today, a warm-up: peaks at ${perSecond(day.today.peak)}` }) : '',
      h('span', { class: 'pl-day-key', text: day.today ? `The real day: ${peakLine(day.full).replace(/^P/, 'p')}` : peakLine(day.full) })))] : []),
    h('div', { class: 'pl-sheet' },
      h('div', { class: 'pl-sheet-say' },
        h('h2', { class: 'pl-h2', text: problem.title }),
        h('p', { class: 'pl-lead', text: problem.brief || '' }),
        ...(warm ? [h('p', { class: 'pl-warmup', 'data-act': 'warm-up-note' }, iconEl('ui.info', 18), h('span', { text: 'First day is a warm-up: lighter traffic and no spike. Build a plain design and start the day.' }))] : []),
        ...(load ? [h('details', { class: 'pl-brief-more' }, h('summary', { text: 'Traffic numbers for this problem' }), h('p', { class: 'pl-muted', text: load }))] : [])),
      h('div', { class: 'pl-sheet-ask' },
        h('p', { class: 'pl-sheet-hint', text: 'Real interviews start by asking. Tap a question to hear the answer.' }),
        list)),
    h('div', { class: 'pl-panel-foot' }, count,
      h('button', { class: 'pl-btn pl-btn--primary', type: 'button', onClick: onNext }, 'Continue to numbers')),
  );
}
