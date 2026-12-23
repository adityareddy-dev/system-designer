// Direct paths from the basics into mechanisms, design judgment and independent practice.
import { h, problemOf } from './dom.js';
import { ZERO_TO_STAFF } from './paths.js';

const CHECK = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg>';

// The ordered Zero to Staff path, drawn as the one long wire it is: eighteen stops, with yours marked.
function staffPath(ctx) {
  const stops = ZERO_TO_STAFF.map((id) => problemOf(ctx, id)).filter(Boolean);
  const solved = (p) => !!ctx.progress.get(p.id)?.solvedAt, done = stops.filter(solved).length, next = stops.find((p) => !solved(p));
  return h('section', { class: 'hm-staff', 'aria-label': 'Zero to Staff path' },
    h('div', { class: 'hm-staff-say' },
      h('h2', { text: 'Zero to Staff' }),
      h('p', { text: 'Eighteen problems in order, from a URL shortener through observability, global identity and edge routing.' }),
      h('div', { class: 'hm-row' },
        h('a', { class: 'sh-btn sh-btn--primary', href: '#/practice?set=zero-to-staff', text: done ? `Continue, ${done} of ${stops.length} done` : 'Start the path' }),
        h('a', { class: 'sh-btn', href: 'guides/zero-to-staff-path/', text: 'Read the session plan' }))),
    h('ol', { class: 'hm-stops' }, stops.map((p, i) => h('li', { dataset: { state: solved(p) ? 'done' : p === next ? 'next' : 'open' } },
      h('a', { href: '#/practice/' + p.id },
        h('span', { class: 'hm-stop', 'aria-hidden': 'true', html: solved(p) ? CHECK : String(i + 1) }),
        h('span', { class: 'hm-stop-name', text: p.title }), solved(p) ? h('span', { class: 'sh-hidden', text: ' solved' }) : null)))));
}

export function nextTracks(ctx) {
  const path = (title, text, ...links) => h('div', { class: 'hm-after-path' }, h('h3', { text: title }), h('p', { text }), h('p', { class: 'hm-links' }, links));
  return h('div', { class: 'hm-next' }, staffPath(ctx),
    h('section', { class: 'hm-after', 'aria-label': 'After the basics' },
      h('h2', { text: 'After the basics' }),
      h('div', { class: 'hm-after-paths' },
        path('Go deeper', 'Replication, agreement, ordering and storage. Work through failure examples and calculations in five to eight minutes.',
          h('a', { href: '#/learn/consistent-hashing', text: 'Explore the deeper lessons' })),
        path('Lead the design', 'Choose scope, defend tradeoffs, plan migrations and decide who operates the system.',
          h('a', { href: '#/learn/lead-interview', text: 'Practice design judgment' })),
        path('Interview mode', 'Open a problem and choose Interview mode. State assumptions, estimate load and defend your design before seeing repairs.',
          h('a', { href: '#/practice?d=Medium', text: 'Medium problems' }), h('a', { href: '#/practice?d=Hard', text: 'Hard problems' })))));
}
