// Result card: draws a 1200 x 630 PNG with Canvas 2D, and hands it to the share sheet or downloads it.
import { getPalette } from '../assets/palette.js';
import { elementById, fmtInt, fmtMoney, fmtPct } from './util.js';

const W = 1200, H = 630;
// The site's own faces (assets/fonts.css): Space Grotesk (400 to 700) and Space Mono in 400 and 700.
const DISPLAY = '"Space Grotesk", Arial, sans-serif';
const BODY = DISPLAY;
const MONO = '"Space Mono", ui-monospace, monospace';
// Text keeps to x 64..1128 inside the sheet. The drawing gets the right half, above the four results.
const L = 64, R = 1128;
const FRAME = { x: 566, y: 60, w: 562, h: 288 };
// The size to ask the canvas for: the frame's shape at twice its pixels, so the drawing stays sharp when it is fitted in.
export const THUMB = { width: FRAME.w * 2, height: FRAME.h * 2 };

// The same paper, ink and tomato as every screen of the game.
const INK = '#141414', PAPER = '#FFF4E0', CARD = '#FFFCF4', TOMATO = '#FF5B3A', BLUE = '#2D5BFF', YELLOW = '#FFC93C', MINT = '#7FD9A8', SOFT = '#33312C';

function colors(palette) {
  const fallback = getPalette('light').css;
  const css = palette?.css || {};
  return { canvas: css['--canvas'] || fallback['--canvas'] || PAPER, cat: (id) => css['--cat-' + id] || fallback['--cat-' + id] || '#64748B' };
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx, text, maxW) {
  let t = String(text);
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

// Wraps text onto at most maxLines lines; the last line is cut with an ellipsis only if it still does not fit.
function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const rest = lines.splice(maxLines - 1).join(' '); lines.push(rest); }
  return lines.map((l) => fit(ctx, l, maxW));
}

// An outlined card with a hard shadow, the shape everything on this site is made of.
function slab(ctx, x, y, w, h, r, fill, shadow = 0, line = 3) {
  if (shadow) { ctx.fillStyle = INK; rrect(ctx, x + shadow, y + shadow, w, h, r); ctx.fill(); }
  ctx.fillStyle = fill; rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = line; rrect(ctx, x, y, w, h, r); ctx.stroke();
}

function star(ctx, cx, cy, r, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.46 : r;
    ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = filled ? YELLOW : CARD; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
}

// Status marks differ in shape as well as colour: a tick in a circle, a triangle, a cross in a square.
function glyph(ctx, kind, cx, cy, r) {
  ctx.save();
  ctx.fillStyle = kind === 'ok' ? MINT : kind === 'warn' ? YELLOW : TOMATO;
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'warn') { ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 1.08, cy + r * 0.86); ctx.lineTo(cx - r * 1.08, cy + r * 0.86); ctx.closePath(); }
  else if (kind === 'ok') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else ctx.rect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  if (kind === 'warn') { ctx.moveTo(cx, cy - r * 0.28); ctx.lineTo(cx, cy + r * 0.22); ctx.moveTo(cx, cy + r * 0.55); ctx.lineTo(cx, cy + r * 0.56); }
  else if (kind === 'ok') { ctx.moveTo(cx - r * 0.45, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.36); ctx.lineTo(cx + r * 0.5, cy - r * 0.34); }
  else { ctx.moveTo(cx - r * 0.38, cy - r * 0.38); ctx.lineTo(cx + r * 0.38, cy + r * 0.38); ctx.moveTo(cx + r * 0.38, cy - r * 0.38); ctx.lineTo(cx - r * 0.38, cy + r * 0.38); }
  ctx.stroke();
  ctx.restore();
}

// The three wired dots of the site's mark.
function mark(ctx, x, y, s) {
  ctx.fillStyle = INK; rrect(ctx, x, y, s, s, s * 0.2); ctx.fill();
  const at = (px, py) => [x + ((px - 2) / 28) * s, y + ((py - 2) / 28) * s];
  const a = at(8.5, 16), b = at(23, 8.5), c = at(23, 23.5);
  ctx.strokeStyle = CARD; ctx.lineWidth = s * 0.072; ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...a); ctx.lineTo(...c); ctx.stroke();
  for (const [p, col] of [[a, YELLOW], [b, TOMATO], [c, BLUE]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], s * 0.125, 0, Math.PI * 2); ctx.fill(); }
}

const longDate = (d) => { const [y, m, day] = String(d || '').split('-').map(Number); return y ? new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : 'the day'; };

function chipData(result, problem) {
  const slo = result.slo || {};
  const sc = result.score || {};
  const a = slo.availability || {};
  const l = slo.latency || {};
  const s = slo.safety || {};
  const co = slo.cost || {};
  const budget = co.budget ?? problem?.requirements?.budgetPerMonth ?? 0;
  const costState = !budget || co.perMonth <= budget ? 'ok' : co.perMonth <= budget * 1.25 ? 'warn' : 'bad';
  const lost = s.lostWrites || 0;
  // speed, safety and cost points count only for the share of requests served: say so instead of a bare red mark
  const served = a.actual ?? 1;
  const few = served < 0.999 ? `only ${fmtPct(served)} served` : '';
  const checks = result.checks || {};
  const safeOk = checks.safety ?? (sc.safety ?? 0) >= 150;
  const latOk = checks.latency ?? (l.shareOk ?? 0) >= 0.95;
  return [
    {
      label: 'Reliability', value: '≈ ' + fmtPct(a.actual), pts: sc.reliability, max: 400,
      sub: `target ${fmtPct(a.target)}`, state: a.actual >= a.target ? 'ok' : (sc.reliability ?? 0) >= 200 ? 'warn' : 'bad',
    },
    {
      label: 'Speed on time', value: fmtPct(l.shareOk ?? 0), pts: sc.latency, max: 200,
      sub: `worst ${fmtInt(l.worstP99Ms)} ms, goal ${goalTxt(l)}`, state: latOk ? (served < 0.999 ? 'warn' : 'ok') : (l.shareOk ?? 0) >= 0.7 ? 'warn' : 'bad',
    },
    {
      label: 'Data safety', value: lost > 0 ? '≈ ' + fmtInt(lost) + ' lost' : 'Nothing lost', pts: sc.safety, max: 200,
      sub: [s.duplicates ? '≈ ' + fmtInt(s.duplicates) + ' duplicates' : few || 'no duplicates', s.compliance?.failed?.length && `${s.compliance.failed.length} audit fail`].filter(Boolean).join(', '),
      state: safeOk ? (served < 0.999 ? 'warn' : 'ok') : 'bad',
    },
    {
      label: 'Cost', value: '≈ ' + fmtMoney(co.perMonth) + '/mo', pts: sc.cost, max: 200,
      sub: few || (budget ? `budget ${fmtMoney(budget)}/mo` : 'no budget set'), state: costState === 'ok' && served < 0.999 ? 'warn' : costState,
    },
  ];
}

// Mini architecture drawing used when no scene thumbnail is supplied.
function drawMiniGraph(ctx, graph, catalog, c, x, y, w, h) {
  const nodes = graph?.nodes || [];
  if (!nodes.length) return;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of nodes) { x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y); }
  const pad = 44;
  const sx = (w - pad * 2) / Math.max(1, x1 - x0);
  const sy = (h - pad * 2) / Math.max(1, y1 - y0);
  const s = Math.min(sx, sy, 0.9);
  const ox = x + w / 2 - ((x0 + x1) / 2) * s;
  const oy = y + h / 2 - ((y0 + y1) / 2) * s;
  const pos = new Map(nodes.map((n) => [n.id, [ox + n.x * s, oy + n.y * s, n]]));
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  for (const e of graph.edges || []) {
    const a = pos.get(e.from), b = pos.get(e.to);
    if (!a || !b) continue;
    ctx.setLineDash(e.kind && e.kind !== 'flow' ? [5, 5] : []);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  ctx.setLineDash([]);
  const r = Math.max(10, Math.min(22, 40 * s + 4));
  for (const [px, py, n] of pos.values()) {
    const cat = elementById(catalog, n.type)?.category || 'compute';
    slab(ctx, px - r, py - r, r * 2, r * 2, r * 0.3, CARD, 3, 2.5);
    ctx.fillStyle = c.cat(cat);
    ctx.fillRect(px - r + 1.2, py - r + 1.2, r * 2 - 2.4, r * 0.62);
  }
}

async function ensureFonts() {
  if (typeof document === 'undefined' || !document.fonts?.load) return;
  const loads = ['700 40px "Space Grotesk"', '400 16px "Space Grotesk"', '400 14px "Space Mono"'].map((f) => document.fonts.load(f).catch(() => {}));
  await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 1200))]);
}

export async function renderCard({ result, problem, catalog, palette, thumbCanvas, date, url, name, verdict = result.passed ? 'Held the day' : 'Did not hold' }) {
  await ensureFonts();
  const c = colors(palette);
  const canvas = typeof OffscreenCanvas !== 'undefined' && typeof document === 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';

  const score = result.score || {};
  const mode = result.mode || 'practice';
  const total = score.total || 0;

  // One paper sheet with a hard shadow
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  slab(ctx, 26, 24, W - 60, H - 56, 14, CARD, 8);

  // Left column: whose game this is, the problem, the score
  const colW = FRAME.x - 34 - L;
  mark(ctx, L, 58, 28);
  ctx.fillStyle = INK; ctx.font = `700 19px ${DISPLAY}`;
  ctx.fillText('System Designer', L + 38, 79);
  const used = 38 + ctx.measureText('System Designer').width + 16;
  const what = mode === 'challenge' ? `Challenge of ${longDate(date)}` : mode === 'beat' ? 'Beat my design' : '';
  if (what) { ctx.fillStyle = SOFT; ctx.font = `400 16px ${BODY}`; ctx.textAlign = 'right'; ctx.fillText(fit(ctx, what, colW - used), L + colW, 79); ctx.textAlign = 'left'; }

  const title = problem?.title || result.problemId || 'System design';
  let ts = 46;
  const titleFont = () => { ctx.font = `700 ${ts}px ${DISPLAY}`; try { ctx.letterSpacing = `${-ts * 0.035}px`; } catch { /* older canvas */ } };
  titleFont();
  while (ts > 32 && ctx.measureText(title).width > colW) { ts -= 2; titleFont(); }
  ctx.fillStyle = INK;
  const titleLines = wrapLines(ctx, title, colW, 2);
  const tl = Math.round(ts * 1.06);
  titleLines.forEach((t, i) => ctx.fillText(t, L - 1, 98 + ts + i * tl));
  try { ctx.letterSpacing = '0px'; } catch { /* older canvas */ }
  let y = 98 + ts + (titleLines.length - 1) * tl;
  const like = problem?.like ? problem.like.charAt(0).toUpperCase() + problem.like.slice(1) : problem?.difficulty || '';
  if (like) {
    ctx.fillStyle = SOFT; ctx.font = `400 17px ${BODY}`;
    const lines = wrapLines(ctx, like, colW, 2);
    lines.forEach((t, i) => ctx.fillText(t, L, y + 30 + i * 22));
    y += 30 + (lines.length - 1) * 22;
  }

  // The score ring takes the room that is left, the verdict is stamped beside it
  const floor = FRAME.y + FRAME.h + 1;
  const top = y + 22;
  const outer = Math.max(50, Math.min(84, (floor - top) / 2));
  const inner = outer * 0.74;
  const cx = L + outer, cy = floor - outer;
  const start = -Math.PI / 2, end = start + Math.PI * 2 * Math.max(0, Math.min(1, total / 1000));
  ctx.fillStyle = CARD; ctx.beginPath(); ctx.arc(cx, cy, outer, 0, Math.PI * 2); ctx.fill();
  if (total > 0) {
    ctx.fillStyle = result.passed ? MINT : TOMATO;
    ctx.beginPath(); ctx.arc(cx, cy, outer, start, end); ctx.arc(cx, cy, inner, end, start, true); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  for (const r of [outer, inner]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
  for (const t of total > 0 && total < 1000 ? [start, end] : [start]) { ctx.beginPath(); ctx.moveTo(cx + Math.cos(t) * inner, cy + Math.sin(t) * inner); ctx.lineTo(cx + Math.cos(t) * outer, cy + Math.sin(t) * outer); ctx.stroke(); }
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = `700 ${Math.round(outer * 0.5)}px ${DISPLAY}`; ctx.fillText(fmtInt(total), cx, cy + outer * 0.1);
  ctx.fillStyle = SOFT; ctx.font = `400 ${Math.max(12, Math.round(outer * 0.18))}px ${BODY}`; ctx.fillText('out of 1,000', cx, cy + outer * 0.38);

  const room = L + colW - (cx + outer) - 24;
  const mid = cx + outer + 24 + room / 2;
  for (let i = 0; i < 3; i++) star(ctx, mid + (i - 1) * 50, cy - 34, 19, i < (result.stars || 0));
  ctx.save();
  ctx.translate(mid, cy + 25); ctx.rotate(-0.045);
  ctx.font = `700 28px ${DISPLAY}`;
  const vw = Math.min(room - 6, ctx.measureText(verdict).width + 34);
  slab(ctx, -vw / 2, -25, vw, 50, 7, result.passed ? MINT : TOMATO, 4);
  ctx.fillStyle = INK; ctx.fillText(verdict, 0, 10);
  ctx.restore();
  ctx.textAlign = 'left';

  // The architecture, on the canvas's own colour from edge to edge
  const { x: tx, y: ty0, w: tw, h: th } = FRAME;
  slab(ctx, tx, ty0, tw, th, 9, c.canvas, 5);
  ctx.save();
  rrect(ctx, tx + 1.5, ty0 + 1.5, tw - 3, th - 3, 7.5); ctx.clip();
  const tc = thumbCanvas;
  if (tc && tc.width && tc.height) {
    const s = Math.min(tw / tc.width, th / tc.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tc, tx + (tw - tc.width * s) / 2, ty0 + (th - tc.height * s) / 2, tc.width * s, tc.height * s);
  } else {
    drawMiniGraph(ctx, result.graph, catalog, c, tx, ty0, tw, th);
  }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; rrect(ctx, tx, ty0, tw, th, 9); ctx.stroke();
  // whose design it is, on a tab over the drawing's lower edge
  if (name) {
    ctx.font = `700 17px ${BODY}`;
    const label = fit(ctx, name, 300), lw = ctx.measureText(label).width + 26;
    slab(ctx, tx + 16, ty0 + th - 20, lw, 36, 6, YELLOW, 3, 2.5);
    ctx.fillStyle = INK; ctx.fillText(label, tx + 29, ty0 + th + 4);
  }

  // The four results: one strip, four cells
  const chips = chipData(result, problem);
  const sy = 382, sh = 118, cw = (R - L) / 4;
  slab(ctx, L, sy, R - L, sh, 9, CARD, 5);
  chips.forEach((chip, i) => {
    const x = L + i * cw;
    if (i) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x, sy + sh); ctx.stroke(); }
    glyph(ctx, chip.state, x + 29, sy + 30, 12);
    ctx.fillStyle = SOFT; ctx.font = `500 16px ${BODY}`;
    ctx.fillText(chip.label, x + 51, sy + 36);
    ctx.fillStyle = INK; ctx.font = `700 25px ${DISPLAY}`;
    ctx.fillText(fit(ctx, chip.value, cw - 34), x + 17, sy + 72);
    ctx.fillStyle = SOFT; ctx.font = `400 14px ${BODY}`;
    ctx.fillText(fit(ctx, chip.sub, cw - 34), x + 17, sy + 98);
  });

  // The invitation
  ctx.font = `700 25px ${DISPLAY}`;
  const dare = `Can you beat ${fmtInt(total)}?`, dw = ctx.measureText(dare).width + 38;
  slab(ctx, L, 524, dw, 50, 7, TOMATO, 4);
  ctx.fillStyle = INK; ctx.fillText(dare, L + 19, 558);
  let site = '', shortPath = '';
  try { const u = new URL(url); site = u.host; const m = /\/d\/(\d{4}-\d{2}-\d{2})\//.exec(u.pathname); if (m) shortPath = '/d/' + m[1]; } catch { site = ''; }
  // a daily result prints a short address anyone can type to play the same day; the design itself rides in the link
  ctx.font = `700 19px ${MONO}`;
  ctx.fillText(fit(ctx, (site || 'systemdesigner.io') + shortPath, 520), L + dw + 26, 546);
  ctx.fillStyle = SOFT; ctx.font = `400 15px ${BODY}`;
  ctx.fillText(shortPath ? 'Play the same day in your browser, free' : 'Play it in your browser, free', L + dw + 26, 569);
  ctx.textAlign = 'right';
  ctx.fillText('Approximate numbers, from a simulation', R, 569);
  ctx.textAlign = 'left';

  return new Promise((resolve, reject) => {
    if (canvas.convertToBlob) canvas.convertToBlob({ type: 'image/png' }).then(resolve, reject);
    else canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the image.'))), 'image/png');
  });
}

function fileNameFor(title) {
  return 'system-designer-' + String(title || 'result').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '.png';
}

// Returns 'shared', 'downloaded' or 'cancelled' (the person closed the share sheet).
export async function shareCard(blob, { title, text, url } = {}) {
  const file = typeof File === 'function' ? new File([blob], fileNameFor(title), { type: 'image/png' }) : null;
  try {
    if (file && navigator.canShare?.({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title, text, url });
      return 'shared';
    }
  } catch (err) {
    if (err?.name === 'AbortError') return 'cancelled';
  }
  downloadCard(blob, title);
  return 'downloaded';
}

export function downloadCard(blob, title) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href; a.download = fileNameFor(title);
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
}

// the goals actually judged: one number, or the range when types keep their own budgets
function goalTxt(l) {
  const t = [...new Set(Object.values(l.byType || {}).map((v) => v.targetMs).filter((v) => v > 0))].sort((a, b) => a - b);
  return t.length > 1 ? `${fmtInt(t[0])} to ${fmtInt(t[t.length - 1])} ms by type` : `${fmtInt(l.targetMs)} ms`;
}
