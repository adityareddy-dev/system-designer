// Direct paths from the basics into mechanisms, design judgment and independent practice.
import { h } from './dom.js';

// The ordered Zero to Staff path sits beside the other tracks, in its own section.
function staffPath() {
  return h('section', { class: 'sh-next-staff', 'aria-label': 'Zero to Staff path' },
    h('div', { class: 'sh-next-staff-body' },
      h('h2', { class: 'sh-h2', text: 'Zero to Staff' }),
      h('p', { text: 'Eighteen problems in order, from a URL shortener through observability, global identity and edge routing. Up next always points at your next step.' })),
    h('div', { class: 'sh-chip-wrap' },
      h('a', { class: 'sh-btn sh-btn--primary', href: '#/practice?set=zero-to-staff', text: 'Start the path' }),
      h('a', { class: 'sh-btn', href: 'guides/zero-to-staff-path/', text: 'Read the session plan' })));
}

export function nextTracks() {
  return h('div', { class: 'sh-next-group' }, staffPath(),
    h('section', { class: 'sh-next-tracks', 'aria-label': 'After the basics' },
      h('h2', { class: 'sh-h2', text: 'After the basics' }),
      h('div', { class: 'sh-next-paths' },
        h('a', { class: 'sh-next-path', href: '#/learn/consistent-hashing' },
          h('h3', { text: 'Go deeper' }),
          h('p', { text: 'Replication, agreement, ordering and storage. Work through failure examples and calculations in five to eight minutes.' }),
          h('span', { class: 'sh-chapter-action', text: 'Explore the deeper lessons →' })),
        h('a', { class: 'sh-next-path', href: '#/learn/lead-interview' },
          h('h3', { text: 'Lead the design' }),
          h('p', { text: 'Choose scope, defend tradeoffs, plan migrations and decide who operates the system.' }),
          h('span', { class: 'sh-chapter-action', text: 'Practice design judgment →' })),
        h('div', { class: 'sh-next-path' },
          h('h3', { text: 'Interview mode' }),
          h('p', { text: 'Open a problem and choose Interview mode. State assumptions, estimate load and defend your design before seeing repairs.' }),
          h('div', { class: 'sh-chip-wrap' }, h('a', { class: 'sh-chip', href: '#/practice?d=Medium', text: 'Medium problems' }), h('a', { class: 'sh-chip', href: '#/practice?d=Hard', text: 'Hard problems' }))))));
}
