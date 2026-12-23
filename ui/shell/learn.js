// Learn view: every lesson as a picture card, one row of cards for each track.
import { h, ico, tally } from './dom.js';
import { nextTracks } from './next-tracks.js';

// The deeper lessons carry a line of writing over and under their drawing. The card has its own, so it shows the middle.
const DEEP = new Set(['Go deeper', 'Lead the design']);

export function renderLearn(host, ctx) {
  const lessons = ctx.content.lessons || [];
  const isDone = (l) => ctx.progress.isLessonDone(l.id);
  const next = lessons.find((l) => !isDone(l));

  const tracks = [];
  for (const l of lessons) {
    let t = tracks.find((x) => x.name === l.track);
    if (!t) { t = { name: l.track || 'Lessons', items: [] }; tracks.push(t); }
    t.items.push(l);
  }

  const head = h('header', { class: 'sh-page-head' },
    h('div', null,
      h('h1', { class: 'sh-h1', text: 'One idea at a time' }),
      h('p', { class: 'sh-lead sh-lead--sm', text: 'Start with short lessons and live demos. Go deeper in five to eight minutes with worked examples and choices to defend. Take them in any order.' })),
    h('div', { class: 'sh-head-side' },
      tally(lessons.filter(isDone).length, lessons.length, 'lessons done'),
      h('a', { class: 'sh-btn', href: '#/drill', title: 'Ten quick questions from the lessons, with a streak' }, ico('ui.speed', 18), 'Quick drill, 1 minute')));

  const card = (l) => {
    const done = isDone(l), isNext = next === l;
    return h('li', null, h('a', { class: 'sh-lesson' + (done ? ' is-done' : '') + (isNext ? ' is-next' : ''), href: l.id === 'intro' ? '#/intro' : '#/learn/' + l.id },
      h('span', { class: 'sh-lesson-art' }, h('img', { src: `assets/scenes/${l.id}.svg` + (DEEP.has(l.track) ? '#svgView(viewBox(0,32,440,222))' : ''), alt: '', width: 440, height: 240, loading: 'lazy', decoding: 'async' })),
      done || isNext ? h('span', { class: 'sh-stamp', dataset: { tone: done ? 'ok' : 'next' }, text: done ? 'Done' : lessons.some(isDone) ? 'Up next' : 'Start here' }) : null,
      h('span', { class: 'sh-lesson-title', text: l.title }),
      h('span', { class: 'sh-lesson-sum', text: l.summary || '' }),
      h('span', { class: 'sh-lesson-min', text: `${l.minutes || 3} min` })));
  };

  const sections = tracks.map((t, i) => {
    const done = t.items.filter(isDone).length, minutes = t.items.reduce((sum, l) => sum + (l.minutes || 3), 0);
    return h('section', { class: 'sh-track', 'aria-labelledby': 'sh-track-' + i, dataset: { track: String(i) } },
      h('div', { class: 'sh-track-head' }, h('h2', { id: 'sh-track-' + i, text: t.name }),
        h('p', { text: done ? `${done} of ${t.items.length} done` : `${t.items.length} lessons, ${minutes} minutes` })),
      h('ul', { class: 'sh-lesson-grid' }, t.items.map(card)));
  });

  const empty = lessons.length ? null : h('p', { class: 'sh-muted', text: 'Lessons are on their way.' });
  const rows = sections.flatMap((section, i) => tracks[i].name === 'Go deeper' ? [nextTracks(ctx), section] : [section]);
  host.append(h('div', { class: 'sh-page sh-learn-page' }, head, ...(empty ? [empty] : []), ...rows));
  return { title: 'Learn' };
}
