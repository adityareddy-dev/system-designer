// Lesson defense drafts stay in memory until the mounted lesson closes.
import { h } from './dom.js';
import { mountDefense } from '../defense.js';
export function drawDefend(card, step, draft, nav) {
  const next = nav.querySelector('.sh-btn--primary');
  next.disabled = !draft.revealed;
  const work = h('div', { class: 'sh-lp-work' });
  card.append(h('header', { class: 'sh-lp-band' }, h('div', null, h('h2', { class: 'sh-h2', text: 'Defend your choice' }), h('p', { class: 'sh-lp-text sh-lp-question', text: step.q }))), work);
  mountDefense(work, step, draft, { id: 'sh-defend', lesson: true, onReveal: () => next.disabled = false });
  card.append(nav);
}
