// Drill: a one-minute round of single-decision questions built from the lessons' quiz and numbers items.
import { h, ico, clear } from './dom.js';
import { hashSeed, mulberry32 } from '../../sim/rng.js';
import { toast } from './overlay.js';
import { drillCase } from '../../content/drills.js';
import { predictionGate } from './prediction.js';

const ROUND = 10;
const KEY = 'drill';
const longDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

function shuffle(a, rnd = Math.random) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// A fresh situation and plausible arithmetic mistakes for each lesson.
export function buildPool(lessons, rnd = Math.random) {
  const quiz = [], num = [];
  for (const l of lessons || []) {
    if (l.id === 'intro') continue;
    const source = drillCase(l.id);
    if (!source) continue;
    const meta = { lessonId: l.id, mechanism: l.id, template: l.id, calculation: source.calculation };
    const test = { ...source, ...meta, q: `Predict before choosing: ${source.q}` };
    quiz.push({ ...test, kind: 'quiz', lesson: l.title });
    const correct = `${test.value} ${test.unit}`;
    num.push({ ...meta, kind: 'num', lesson: l.title, q: `Calculate before choosing: ${source.q}`, correct,
      others: source.mistakes.map(n => `${n} ${test.unit}`),
      why: `${test.why} The result is ${correct}.` });
  }
  return { quiz, num };
}

// Questions for one round: a mix of both kinds, no repeats.
export function pickRound(pool, n = ROUND, rnd = Math.random) {
  const seen = new Set();
  const items = shuffle([...pool.quiz, ...pool.num], rnd).filter(it => {
    if (seen.has(it.template)) return false;
    seen.add(it.template); return true;
  }).slice(0, n);
  return items.map(it => {
    if (it.kind === 'quiz') {
      const order = shuffle(it.choices.map((_, i) => i), rnd);
      return { ...it, choices: order.map(i => it.choices[i]), answer: order.indexOf(it.answer) };
    }
    const choices = shuffle([it.correct, ...it.others], rnd);
    return { ...it, choices, answer: choices.indexOf(it.correct) };
  });
}

const pad = (n) => String(n).padStart(2, '0');
const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shiftDay = (s, n) => { const [y, m, d] = s.split('-').map(Number); return localDay(new Date(y, m - 1, d + n)); };

// Days in a row with a finished shared set (today may still be open: yesterday keeps the run alive).
export function drillStreak(days, today) {
  let s = days[today] ? today : shiftDay(today, -1);
  let n = 0;
  while (days[s]) { n++; s = shiftDay(s, -1); }
  return n;
}

export function renderDrill(host, ctx) {
  const today = ctx.compete?.daily?.todayLocal?.() || localDay();
  // A stable daily review drawn from concepts the player has studied.
  const dailyRnd = () => mulberry32(hashSeed('drill-' + today));
  const eligible = (ctx.content.lessons || []).filter(l => l.id !== 'intro');
  const studied = eligible.filter(l => ctx.progress.isLessonDone(l.id));
  const review = studied.length ? studied : eligible.filter(l => l.track === 'Start');
  const dailyPool = buildPool(review, dailyRnd());
  const pool = buildPool(review);
  const saved = () => ctx.store.get(KEY, null) || { best: 0, rounds: 0, days: {} };
  const page = h('div', { class: 'sh-lesson-page sh-drill' });
  const tracks = [...new Set((ctx.content.lessons || []).map(l => l.track))];
  host.append(page);
  let alive = true;
  let keyOff = null;
  let prediction = null;

  function start(daily = false) {
    daily = daily === true;
    const qs = daily ? pickRound(dailyPool, ROUND, dailyRnd()) : pickRound(pool);
    const S = { daily, qs, i: 0, right: 0, streak: 0, bestStreak: 0, skipLeft: 1, answered: false, marks: [] };
    if (!qs.length) { clear(page); page.append(h('h1', { class: 'sh-h1', text: 'Drill' }), h('p', { class: 'sh-muted', text: 'Questions are on their way.' })); return; }
    drawQ(S);
  }

  const streakText = (n) => (n ? `${n} in a row` : 'No run yet');
  // One small card for each question: a tick, a cross, the one you are on, and the ones still face down.
  const ribbon = (S) => h('ol', { class: 'sh-lp-steps sh-drill-steps', 'aria-label': `${S.right} of ${S.marks.length} answered right` }, S.qs.map((_, i) => {
    const mark = S.marks[i], done = mark !== undefined;
    return h('li', { class: done ? (mark ? 'is-done' : 'is-miss') : i === S.i ? 'is-now' : '', 'aria-current': !done && i === S.i ? 'step' : null },
      h('span', { 'aria-hidden': 'true' }, done ? ico(mark ? 'ui.check' : 'ui.close', 16) : String(i + 1)));
  }));

  function head(S, title, ...side) {
    return h('header', { class: 'sh-lp-head' },
      h('a', { class: 'sh-back', href: '#/learn' }, ico('ui.chevron-left', 18), 'Lessons'),
      h('div', { class: 'sh-lp-title' }, h('h1', { class: 'sh-h1 sh-h1--sm', text: title }), h('span', { class: 'sh-lp-track', text: S.daily ? `Today's set, ${longDay(today)}` : 'Quick drill' })),
      h('div', { class: 'sh-lp-progress' }, ...side, ribbon(S)));
  }

  function drawQ(S) {
    prediction?.destroy();
    clear(page);
    S.answered = false;
    const q = S.qs[S.i];
    const result = h('div', { class: 'sh-quiz-result', role: 'status' });
    const choices = h('div', { class: 'sh-choices', role: 'group', 'aria-label': 'Answers', hidden: true });
    const nextBtn = h('button', { type: 'button', class: 'sh-btn sh-btn--primary', hidden: true, onclick: () => next(S) }, S.i + 1 >= S.qs.length ? 'See result' : 'Next', ico('ui.chevron-right', 18));
    const skipBtn = h('button', { type: 'button', class: 'sh-btn sh-btn--ghost', disabled: S.skipLeft < 1 || S.i >= S.qs.length - 1, title: 'Move on without it counting for or against you. One skip per round.', onclick: () => {
      if (S.answered || S.skipLeft < 1) return;
      S.skipLeft--;
      // a skipped question goes to the back of the round, so it still gets its turn
      S.qs.push(S.qs.splice(S.i, 1)[0]);
      drawQ(S);
    } }, `Skip (${S.skipLeft} left)`);
    const buttons = q.choices.map((c, pos) => {
      const b = h('button', { type: 'button', class: 'sh-choice' }, h('span', { class: 'sh-choice-key', text: String(pos + 1) }), h('span', { text: c }));
      b.addEventListener('click', () => pick(S, pos, buttons, result, nextBtn, skipBtn));
      choices.append(b);
      return b;
    });
    prediction = predictionGate(choices, { prompt: q.calculation || 'What do you expect, and why?', onCommit: value => S.qs[S.i].prediction = value });
    page.dataset.track = String(Math.max(0, tracks.indexOf((ctx.content.lessons || []).find(l => l.id === q.lessonId)?.track)));
    page.append(head(S, 'One decision at a time',
      h('span', { class: 'sh-lp-count' }, 'Question ', h('b', { class: 'sh-progress-num', text: `${Math.min(S.i + 1, S.qs.length)}/${S.qs.length}` }))),
      ...(S.qs.length < ROUND ? [h('p', { class: 'sh-muted sh-drill-short', text: 'One question from each lesson. Finish more lessons for a longer drill.' })] : []),
      h('section', { class: 'sh-card sh-lp-card', 'aria-live': 'polite' },
        h('header', { class: 'sh-lp-band' }, h('div', null,
          h('p', { class: 'sh-eyebrow', text: q.lesson ? `From the lesson: ${q.lesson}` : 'Drill' }),
          h('p', { class: 'sh-lp-text sh-lp-question sh-drill-q', text: q.q.replace(/^(Predict|Calculate) before choosing: /, '') }),
          q.measures ? h('p', { class: 'sh-drill-measures', text: `What it measures: ${q.measures}` }) : null)),
        h('div', { class: 'sh-lp-work' }, prediction.form, choices, result),
        h('div', { class: 'sh-lp-nav' }, skipBtn, h('span', { class: 'sh-drill-streak', 'aria-live': 'polite', text: streakText(S.streak) }), nextBtn)));
    keyOff?.();
    const onKey = (e) => {
      if (!alive || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['TEXTAREA','INPUT'].includes(document.activeElement?.tagName)) return;
      if ((e.key === 'Enter' || e.key === 'ArrowRight') && S.answered && document.activeElement?.tagName !== 'BUTTON') nextBtn.click();
    };
    document.addEventListener('keydown', onKey);
    keyOff = () => document.removeEventListener('keydown', onKey);
  }

  function pick(S, pos, buttons, result, nextBtn, skipBtn) {
    if (S.answered || !S.qs[S.i].prediction) return;
    S.answered = true;
    const q = S.qs[S.i];
    const right = pos === q.answer;
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) { b.dataset.state = 'right'; b.prepend(ico('ui.check', 18)); }
      else if (i === pos) { b.dataset.state = 'wrong'; b.prepend(ico('ui.close', 18)); }
    });
    if (right) { S.right++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); } else S.streak = 0;
    result.textContent = right ? `Your choice is correct. ${q.why}` : `Revisit your choice. ${q.why}`;
    result.dataset.ok = right ? '1' : '0';
    S.marks[S.i] = right;
    page.querySelector('.sh-drill-streak').textContent = streakText(S.streak);
    page.querySelector('.sh-drill-steps').replaceWith(ribbon(S));
    skipBtn.hidden = true;
    nextBtn.hidden = false;
    nextBtn.focus();
    try { ctx.audio?.play(right ? 'pass' : 'miss'); } catch { /* sound is optional */ }
  }

  function next(S) {
    S.i++;
    if (S.i >= S.qs.length) return finish(S);
    drawQ(S);
  }

  function finish(S) {
    prediction?.destroy();
    keyOff?.(); keyOff = null;
    const prev = saved();
    const days = { ...(prev.days || {}) };
    const firstOfDay = S.daily && !days[today];
    if (firstOfDay) days[today] = { right: S.right, of: S.qs.length };
    const isBest = S.bestStreak > (prev.best || 0);
    ctx.store.set(KEY, { best: Math.max(prev.best || 0, S.bestStreak), rounds: (prev.rounds || 0) + 1, days });
    clear(page);
    const run = drillStreak(days, today);
    const url = 'https://systemdesigner.io/#/drill';
    const line = S.daily
      ? `System Designer drill ${today}: ${S.right}/${S.qs.length}, ${run}-day drill streak. Practice across the lesson catalog: ${url}`
      : `System Designer drill: ${S.right}/${S.qs.length}, longest run ${S.bestStreak}. ${url}`;
    const copy = async () => {
      try { await navigator.clipboard.writeText(line); toast({ text: 'Result copied.', level: 'ok' }); } catch { toast({ text: 'Could not copy. Select the line and copy it.', level: 'bad' }); }
    };
    page.append(head(S, 'Round done'),
      h('section', { class: 'sh-card sh-lp-card sh-lp-done' },
        h('header', { class: 'sh-lp-band' }, h('div', null,
          h('p', { class: 'sh-drill-score' }, h('b', { text: String(S.right) }), ` of ${S.qs.length} right`),
          h('p', { class: 'sh-lp-text', text: `Longest run: ${S.bestStreak} in a row.${isBest && S.bestStreak > 1 ? ' That is a new best.' : ` Your best run is ${Math.max(prev.best || 0, S.bestStreak)}.`}` }))),
        h('div', { class: 'sh-lp-work' },
          run ? h('p', { class: 'sh-lp-text', text: `Drill day streak: ${run} ${run === 1 ? 'day' : 'days'}.${S.daily ? '' : " Finish today's review to keep it going."}` }) : null,
          h('p', { class: 'sh-drill-line', text: line }),
          h('button', { type: 'button', class: 'sh-btn', onclick: copy }, ico('ui.copy', 18), 'Copy result')),
        h('div', { class: 'sh-lp-nav' },
          h('a', { class: 'sh-btn sh-btn--ghost', href: '#/learn' }, 'Back to lessons'),
          h('button', { type: 'button', class: 'sh-btn sh-btn--primary', onclick: () => start(false) }, ico('ui.restart', 18), 'Another round'))));
  }

  start(!(saved().days || {})[today]);
  return { title: 'Drill', destroy() { alive = false; keyOff?.(); prediction?.destroy(); } };
}
