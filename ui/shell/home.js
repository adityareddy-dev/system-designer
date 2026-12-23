// Home view: the desk where a system meets its evening, then the four ways to play, the paths and the reading.
import { homeFaqs, readingLinks } from '../../content/site-reading.js';
import { h, ico, groupIdOf, groupsOf, DIFF_ORDER, GROUP_ICON } from './dom.js';
import { conceptStats, weakestConcept, totalResults } from './concepts.js';
import { nextTracks } from './next-tracks.js';
import { heroHtml } from './hero-markup.js';
import { mountTrafficLab } from './traffic-lab.js';
import { problemBoard, lessonShelf, scoreSlips, runArt } from './home-art.js';

// The parts scattered over the Sandbox card: where each tile lies, and how it is turned.
const TILES = [['global-lb', 3, 15, -7], ['cache', 19, 6, 5], ['queue', 36, 17, -4], ['cdn', 53, 5, 8], ['object-storage', 70, 16, -6], ['llm-gateway', 86, 6, 5],
  ['vm-fleet', 10, 55, 6], ['firewall', 27, 61, -8], ['distributed-sql', 45, 54, 4], ['pubsub', 62, 62, -5], ['metrics', 79, 54, 9]];

// One way to play: a drawing, what it is, how far you are, and where it starts.
function way({ id, title, href, text, art, count, share, action, more }) {
  return h('article', { class: 'hm-way', dataset: { way: id } },
    h('div', { class: 'hm-way-art', html: typeof art === 'string' ? art : undefined }, typeof art === 'string' ? null : art),
    h('div', { class: 'hm-way-say' },
      h('h3', null, h('a', { href, text: title })),
      h('p', { text }),
      count ? h('p', { class: 'hm-count' }, h('b', { text: count }), share == null ? null : h('i', { class: 'hm-meter', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round(share * 100)}%` }))) : null,
      h('p', { class: 'hm-links' }, h('a', { href: action[1], text: action[0] }), more ? h('a', { href: more[1], text: more[0] }) : null)));
}

// First problem in suggested order that is not solved yet.
export function nextProblem(ctx, afterId) {
  // after 3 or more results, lean on the concept the player is weakest at
  try {
    const weak = weakestConcept(ctx, afterId || null);
    if (weak && ctx.progress.stats().solved >= 3) {
      const order = (a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty];
      const p = [...weak.open].sort(order)[0];
      if (p) return Object.assign({ ...p }, { weakConcept: weak.title });
    }
  } catch { /* fall back to the fixed order */ }
  const probs = ctx.content.problems || [];
  const gi = new Map((ctx.content.groups || []).map((g, i) => [g.id || g.group?.id, i]));
  const sorted = [...probs].sort((a, b) =>
    DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty] || (gi.get(groupIdOf(ctx, a)) ?? 99) - (gi.get(groupIdOf(ctx, b)) ?? 99) || DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
  if (afterId) {
    const i = sorted.findIndex((p) => p.id === afterId);
    const rest = [...sorted.slice(i + 1), ...sorted.slice(0, i)];
    return rest.find((p) => !ctx.progress.get(p.id)?.solvedAt) || rest[0] || null;
  }
  return sorted.find((p) => !ctx.progress.get(p.id)?.solvedAt) || sorted[0] || null;
}

export function renderHome(host, ctx) {
  const wrap = document.createElement('div');
  wrap.innerHTML = heroHtml();
  const hero = wrap.firstElementChild;
  const stopLab = mountTrafficLab(hero, ctx);

  function build() {
    const stats = ctx.progress.stats(), problems = ctx.content.problems || [], lessons = ctx.content.lessons || [], groups = groupsOf(ctx);
    const solved = (p) => !!ctx.progress.get(p.id)?.solvedAt, lessonDone = (l) => ctx.progress.isLessonDone(l.id);
    let streak = 0;
    try { const s = ctx.compete.bests.streak('challenge'); streak = typeof s === 'number' ? s : s?.current || 0; } catch { /* no scores yet */ }

    const tracks = [];
    for (const l of lessons) {
      let t = tracks.find((x) => x.name === l.track);
      if (!t) tracks.push(t = { name: l.track, total: 0, done: 0 });
      t.total++; if (lessonDone(l)) t.done++;
    }
    const np = nextProblem(ctx), nextLesson = lessons.find((l) => !lessonDone(l));
    const parts = ctx.catalog.elements || [];
    const tiles = h('div', { class: 'hm-tiles', 'aria-hidden': 'true' }, TILES.map(([id, x, y, turn]) => {
      const el = parts.find((e) => e.id === id);
      return el ? h('span', { style: `left:${x}%;top:${y}%;--turn:${turn}deg;--c:var(--cat-${el.category})` }, h('img', { src: `assets/e08/glyphs/${id}.svg`, alt: '', loading: 'lazy', width: 48, height: 48 })) : null;
    }));

    const ways = h('section', { class: 'hm-sec', 'aria-labelledby': 'hm-ways-h' },
      h('h2', { id: 'hm-ways-h', text: 'Four ways to play' }),
      h('div', { class: 'hm-ways' },
        way({ id: 'practice', title: 'Practice', href: '#/practice', art: problemBoard(problems, solved),
          text: `${problems.length} real problems from ${groups.length} industries. Build the design, survive the day, then read what broke and why.`,
          count: `${stats.solved} of ${problems.length} solved${stats.stars ? `, ${stats.stars} ${stats.stars === 1 ? 'star' : 'stars'}` : ''}`, share: problems.length ? stats.solved / problems.length : 0,
          action: ['Pick a problem', '#/practice'], more: np ? [`${stats.solved ? 'Next up' : 'Start with'}: ${np.title}`, '#/practice/' + np.id] : null }),
        way({ id: 'learn', title: 'Learn', href: '#/learn', art: lessonShelf(tracks),
          text: 'Live demos and worked examples. Learn the building blocks, then go deeper and defend your choices.',
          count: `${stats.lessonsDone} of ${lessons.length} lessons done`, share: lessons.length ? stats.lessonsDone / lessons.length : 0,
          action: ['Browse the lessons', '#/learn'], more: nextLesson ? [`${stats.lessonsDone ? 'Next up' : 'Start with'}: ${nextLesson.title}`, nextLesson.id === 'intro' ? '#/intro' : '#/learn/' + nextLesson.id] : null }),
        way({ id: 'sandbox', title: 'Sandbox', href: '#/sandbox', art: tiles,
          text: `All ${parts.length} parts, any traffic, and nothing is graded. Break things on purpose.`, action: ['Open the sandbox', '#/sandbox'] }),
        way({ id: 'challenge', title: 'Challenge', href: '#/challenge', art: scoreSlips(),
          text: 'Beat your best, then send a friend a link to beat your design on the same day of traffic.',
          count: streak ? `${streak}-day streak` : '', action: ['Set a score', '#/challenge'] })));

    const steps = h('section', { class: 'hm-sec', 'aria-labelledby': 'hm-how-h' },
      h('h2', { id: 'hm-how-h', text: 'How a run works' }),
      h('ol', { class: 'hm-run' },
        [[runArt.draw, 'Draw the design', 'Place the parts on a canvas and connect them the way your design needs.'],
          [runArt.day, 'Run a full day of traffic', 'Spikes, outages and retries hit your design in a simulated day.'],
          [runArt.debrief, 'Read the debrief', 'See what held, what broke, what it cost, and why, in plain words.']]
          .map(([art, title, text]) => h('li', null, h('div', { class: 'hm-run-art', html: art }), h('h3', { text: title }), h('p', { text })))));

    // Your concepts: tries and best result per idea, weakest first
    const rows = conceptStats(ctx), weakId = weakestConcept(ctx)?.id;
    const concepts = rows.length ? h('section', { class: 'hm-sec', 'aria-labelledby': 'hm-ideas-h' },
      h('h2', { id: 'hm-ideas-h', text: 'Your concepts' }),
      totalResults(ctx) >= 3 && weakId ? h('p', { class: 'hm-lead', text: 'The highlighted idea has the weakest record so far. Its lesson is one tap away.' }) : null,
      h('div', { class: 'hm-ideas' }, [...rows].sort((a, b) => (a.id === weakId ? -1 : b.id === weakId ? 1 : (a.solved / a.tried) - (b.solved / b.tried) || b.tries - a.tries)).slice(0, 8).map((r) =>
        h('a', { class: 'hm-idea', href: '#/learn/' + r.id, dataset: { weak: r.id === weakId ? '1' : '0' }, title: 'Open the lesson' },
          h('b', { text: r.title }),
          h('span', { text: `${r.solved} of ${r.tried} solved, best ${r.best}` }),
          h('i', { class: 'hm-meter', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.round((r.solved / r.tried) * 100)}%` })))))) : null;

    const industries = groups.length ? h('section', { class: 'hm-sec', 'aria-labelledby': 'hm-fields-h' },
      h('h2', { id: 'hm-fields-h', text: 'Every corner of the industry' }),
      h('ul', { class: 'hm-fields' }, [...groups.map((g) => {
        const mine = problems.filter((p) => groupIdOf(ctx, p) === g.id), n = mine.filter(solved).length;
        return h('li', null, h('a', { href: `#/practice?g=${g.id}` }, ico(GROUP_ICON[g.id] || 'ui.grid', 22), h('b', { text: g.title }), h('span', { text: n ? `${n} of ${mine.length}` : String(mine.length) })));
      }), h('li', null, h('a', { href: '#/practice' }, ico('ui.grid', 22), h('b', { text: 'All the problems' }), h('span', { text: String(problems.length) })))])) : null;

    const reading = h('section', { class: 'hm-sec hm-read', 'aria-label': 'Read and prepare' },
      h('div', null, h('h2', { text: 'Read and prepare' }),
        h('ul', { class: 'hm-reading' }, readingLinks.map(([href, text]) => h('li', null, h('a', { href, text }))))),
      h('div', null, h('h2', { text: 'Common questions' }),
        h('dl', { class: 'hm-faq' }, homeFaqs.map(([question, answer]) => h('div', null, h('dt', { text: question }), h('dd', { text: answer }))))));

    const foot = h('footer', { class: 'sh-footer' },
      h('p', null, 'System Designer is free and open source (MIT). Source on GitHub. Numbers shown are approximations for learning. Made by Aditya Reddy. Company names appear only as plain comparisons.'),
      h('div', { class: 'sh-foot-row' },
        h('a', { href: 'https://github.com/adityareddy-dev/system-designer', rel: 'noopener' }, 'GitHub'),
        h('a', { href: 'about/' }, 'About'),
        h('a', { href: 'privacy.html' }, 'Privacy')));

    return [ways, concepts, steps, nextTracks(ctx), industries, reading, foot].filter(Boolean);
  }

  const below = h('div', { class: 'sh-page sh-home-page' }, build());
  host.append(hero, below);
  const refresh = () => below.replaceChildren(...build());
  const offAccount = ctx.bus.on('progress:updated', refresh);
  return { title: 'System design simulator', destroy() { stopLab(); offAccount(); } };
}
