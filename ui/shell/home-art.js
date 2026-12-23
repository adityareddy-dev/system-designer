// Small paper drawings for the front page. The ones that count something are drawn from the player's own progress.
const INK = 'var(--ink)', CARD = 'var(--card)', PAPER = 'var(--paper)';
const svg = (w, h, body, cls = '') => `<svg class="hm-svg ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const box = (x, y, w, h, fill, { r = 7, shadow = 5, line = 2.5, turn = 0 } = {}) => {
  const spin = turn ? ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"` : '';
  return `<g${spin}>${shadow ? `<rect x="${x + shadow}" y="${y + shadow}" width="${w}" height="${h}" rx="${r}" fill="${INK}"/>` : ''}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${line}"/></g>`;
};
const part = (x, y, color, { w = 92, h = 60, shadow = 5, turn = 0, load = 0 } = {}) => {
  const mid = `rotate(${turn} ${x + w / 2} ${y + h / 2})`;
  return `<g transform="${mid}">${box(x, y, w, h, CARD, { shadow })}<path d="M${x + 1} ${y + 22}V${y + 8}q0-7 7-7h${w - 16}q7 0 7 7v14z" fill="${color}"/><path d="M${x} ${y + 22}h${w}" stroke="${INK}" stroke-width="2.5"/><rect x="${x + 12}" y="${y + 34}" width="${w - 24}" height="11" rx="2.5" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>${load ? `<rect x="${x + 13}" y="${y + 35}" width="${(w - 26) * load}" height="9" fill="var(--blue)"/>` : ''}</g>`;
};
const arrow = (x, y) => `<path d="M${x} ${y}l-10-5.5v11z" fill="${INK}"/>`;

// One mark for each problem: a circle, a diamond or a triangle for its difficulty, inked over once it is solved.
export function problemBoard(problems, isSolved) {
  const order = ['Easy', 'Medium', 'Hard'], fill = { Easy: 'var(--mint)', Medium: 'var(--yellow)', Hard: 'var(--tomato)' };
  const cols = 18, step = 25, list = [...problems].sort((a, b) => order.indexOf(a.difficulty) - order.indexOf(b.difficulty)), rows = Math.ceil(list.length / cols);
  const shape = { Easy: '<circle r="8"/>', Medium: '<path d="M0-9.6 9.6 0 0 9.6-9.6 0z"/>', Hard: '<path d="M0-8.8 9.4 7.6h-18.8z"/>' };
  return svg(cols * step, rows * step, list.map((p, i) => {
    const done = isSolved(p), x = (i % cols) * step + step / 2, y = Math.floor(i / cols) * step + step / 2;
    return `<g transform="translate(${x} ${y})" fill="${done ? INK : fill[p.difficulty]}" stroke="${INK}" stroke-width="2" stroke-linejoin="round">${shape[p.difficulty] || shape.Easy}${done ? `<path d="M-3.6 .6-1 3.2 3.8-2.4" fill="none" stroke="${fill[p.difficulty]}" stroke-width="2.2"/>` : ''}</g>`;
  }).join(''), 'hm-board');
}

// One spine for each track. A longer track is a taller book, and the foot of the spine counts what is done.
export function lessonShelf(tracks) {
  const color = ['var(--cat-edge)', 'var(--yellow)', 'var(--cat-data)', 'var(--tomato)', 'var(--cat-compute)', 'var(--mint)', 'var(--cat-clients)', 'var(--blue)', 'var(--yellow)'], dark = [0, 2, 4, 6, 7];
  const w = 43, gap = 5, foot = 206;
  const spines = tracks.map((t, i) => {
    const h = Math.max(132 + t.total * 4.4, 58 + t.name.length * 8.8), x = 6 + i * (w + gap), text = dark.includes(i) ? CARD : INK, last = i === tracks.length - 1;
    return `<g${last ? ` transform="rotate(7 ${x + w} ${foot}) translate(7 0)"` : ''}><rect x="${x}" y="${foot - h}" width="${w}" height="${h}" rx="4" fill="${color[i % color.length]}" stroke="${INK}" stroke-width="2.5"/><path d="M${x + 1} ${foot - 32}h${w - 2}" stroke="${INK}" stroke-width="2"/><text transform="translate(${x + w / 2 + 5} ${foot - 42}) rotate(-90)" fill="${text}" font-size="15" font-weight="700">${t.name}</text><text x="${x + w / 2}" y="${foot - 11}" text-anchor="middle" fill="${text}" font-size="13" font-weight="700" font-family="var(--font-mono)">${t.done ? `${t.done}/${t.total}` : t.total}</text></g>`;
  }).join('');
  return svg(472, 214, spines + `<path d="M0 ${foot + 2}h472" stroke="${INK}" stroke-width="5"/>`, 'hm-shelf');
}

// Two score slips from the same day, with room for a third.
export function scoreSlips() {
  const star = (x, y, on) => `<path transform="translate(${x} ${y})" d="M0-10 2.9-3.3 10-2.7 4.6 2 6.3 9 0 5.2-6.3 9-4.6 2-10-2.7-2.9-3.3z" fill="${on ? 'var(--yellow)' : CARD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  const slip = (x, y, turn, name, bars, stars) => `<g transform="rotate(${turn} ${x + 88} ${y + 70})">${box(x, y, 176, 140, CARD, { r: 6 })}<text x="${x + 16}" y="${y + 30}" font-size="17" font-weight="700" fill="${INK}">${name}</text>${[0, 1, 2].map((i) => star(x + 104 + i * 24, y + 25, i < stars)).join('')}<path d="M${x} ${y + 44}h176" stroke="${INK}" stroke-width="2"/>${bars.map(([len, fill], i) => `<rect x="${x + 16}" y="${y + 58 + i * 25}" width="144" height="14" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="2"/><rect x="${x + 17}" y="${y + 59 + i * 25}" width="${142 * len}" height="12" fill="${fill}"/>`).join('')}</g>`;
  return svg(456, 206, `${slip(48, 34, -5, 'You', [[.93, 'var(--mint)'], [.8, 'var(--mint)'], [.52, 'var(--yellow)']], 2)}${slip(232, 26, 4, 'A friend', [[.99, 'var(--mint)'], [.88, 'var(--mint)'], [.76, 'var(--mint)']], 3)}`, 'hm-slips');
}

export const runArt = {
  draw: svg(360, 190, `<path d="M112 108H214" stroke="${INK}" stroke-width="3"/>${arrow(222, 108)}${part(20, 78, 'var(--cat-clients)')}<rect x="224" y="78" width="92" height="60" rx="7" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 6"/>${part(238, 44, 'var(--cat-compute)', { shadow: 13, turn: 4 })}<path d="M318 92l0 34 8.5-7.5 6 13 7-3.2-6-12.6 11-1z" fill="${CARD}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`),
  day: svg(360, 190, `${box(18, 62, 324, 108, CARD)}<path d="M19.500 168.500V140C70 134 96 128 130 122S196 108 216 106L240 80 286 82 341 128V168.500z" fill="var(--mint)"/><path d="M216 106L240 80 286 82 316 107 282 112 240 110z" fill="var(--tomato)"/><path d="M19.500 140C70 134 96 128 130 122S196 108 216 106L240 80 286 82 341 128" fill="none" stroke="${INK}" stroke-width="3"/><path d="M216 62V169" stroke="${INK}" stroke-width="2.5"/><path d="M216 63h26v21h-26z" fill="var(--yellow)" stroke="${INK}" stroke-width="2.5"/><path d="M221 78l5-6 3.500 3 6-7" fill="none" stroke="${INK}" stroke-width="2.200"/><path d="M44 44Q180-22 316 44" fill="none" stroke="${INK}" stroke-width="2.500" stroke-dasharray="2 8" stroke-linecap="round"/><circle cx="128" cy="20" r="14" fill="var(--yellow)" stroke="${INK}" stroke-width="2.500"/><circle cx="294" cy="33" r="12" fill="#3B4470" stroke="${INK}" stroke-width="2.500"/><circle cx="299" cy="29" r="7" fill="${CARD}"/>`),
  debrief: svg(360, 190, `<g transform="rotate(-2 180 95)">${box(62, 16, 232, 156, CARD, { r: 6 })}<path d="M88 96a34 34 0 1 1 58 24" fill="none" stroke="${PAPER}" stroke-width="13"/><path d="M88 96a34 34 0 1 1 63 17" fill="none" stroke="var(--mint)" stroke-width="13"/><path d="M81.500 96a40.500 40.500 0 1 1 69 29M94.500 96a27.500 27.500 0 1 1 47 20" fill="none" stroke="${INK}" stroke-width="2.500"/><path d="M176 46h92M176 66h70M176 86h84" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M88 150h112" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".25"/></g><g transform="rotate(-11 266 132)"><rect x="216" y="110" width="104" height="44" rx="6" fill="var(--mint)" stroke="${INK}" stroke-width="3.500"/><text x="268" y="141" text-anchor="middle" font-size="25" font-weight="700" fill="${INK}">It held</text></g>`),
};
