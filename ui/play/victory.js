// A measured victory: replay the changed route, settle the numbers, then land the score.
import { h } from './util.js';
const svg = (tag, attrs = {}, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); kids.forEach(k => el.append(k)); return el; };
import { iconInner } from '../../assets/icons/index.js';
import { pathsThrough } from '../../render/diagram.js';

export function victoryMetric(result, before) {
  const availability = result.slo.availability;
  if (before && before.availability >= availability.target) {
    const cost = result.slo.cost?.perMonth, budget = result.slo.cost?.budget;
    if (before.cost > budget && cost < before.cost) return { value: cost, from: before.cost, label: 'Cost / month', format: n => '≈ $' + Math.round(n).toLocaleString('en-US') };
    const p99 = result.slo.latency?.worstP99Ms;
    if (before.p99 > p99 * 1.01) return { value: p99, from: before.p99, label: 'Worst p99', format: n => Math.round(n).toLocaleString('en-US') + ' ms' };
  }
  return { value: availability.actual * 100, from: before?.availability != null ? before.availability * 100 : null,
    target: availability.target * 100, label: 'Requests served', format: n => n.toFixed(2) + '%' };
}

export function cleanSweep(result) {
  return result.passed && result.stars === 3 && result.score.total === 1000
    && (!result.learning || (result.learning.traceChecked && !result.learning.assisted))
    && !(result.efficiency || []).length && !(result.slo.safety?.promiseFailures || []).length;
}

export function victoryRepair(graph, original) {
  const baseline = new Map((original?.nodes || []).map(n => [n.id, n]));
  const changed = new Set(graph.nodes.filter(n => {
    const old = baseline.get(n.id);
    return !old || ['units', 'tier', 'zones', 'region'].some(k => old[k] !== n[k]) || JSON.stringify(old.knobs) !== JSON.stringify(n.knobs);
  }).map(n => n.id));
  const repaired = new Set([...changed].flatMap(id => [...pathsThrough(graph, id).edges]));
  const key = e => `${e.kind}:${e.from}>${e.to}`;
  const currentEdges = new Set(graph.edges.map(key)), oldEdges = new Set((original?.edges || []).map(key));
  let connectionChanged = false;
  for (const [g, otherEdges] of [[graph, oldEdges], [original, currentEdges]]) {
    for (const edge of g?.edges || []) {
      if (edge.kind !== 'flow' || otherEdges.has(key(edge))) continue;
      connectionChanged = true;
      changed.add(edge.from); changed.add(edge.to); repaired.add(edge.id);
      // Follow each side of the repaired connection without entering sibling branches.
      for (const [direction, start] of [['to', edge.from], ['from', edge.to]]) {
        const seen = new Set([start]), pending = [start];
        while (pending.length) {
          const id = pending.pop();
          for (const next of g.edges) {
            if (next.kind !== 'flow' || next[direction] !== id) continue;
            repaired.add(next.id);
            const target = next[direction === 'from' ? 'to' : 'from'];
            if (!seen.has(target)) { seen.add(target); pending.push(target); }
          }
        }
      }
    }
  }
  const changes = graph.nodes.filter(n => changed.has(n.id));
  const relevant = graph.edges.filter(e => e.kind === 'flow' && ((!changed.size && !connectionChanged) || repaired.has(e.id)));
  const ranks = new Map();
  const incoming = new Set(relevant.map(e => e.to));
  for (const n of graph.nodes) if (!incoming.has(n.id)) ranks.set(n.id, 0);
  for (let pass = 0; pass < graph.nodes.length; pass++) for (const e of relevant) if (ranks.has(e.from) && !ranks.has(e.to)) ranks.set(e.to, ranks.get(e.from) + 1);
  const route = [...relevant].sort((a, b) => (ranks.get(a.from) || 0) - (ranks.get(b.from) || 0));
  return { changes, route };
}

export function showVictory(host, { result, before, original, catalog, reduced }) {
  if (!result.passed || result.learning && (!result.learning.traceChecked || result.learning.assisted)) return;
  const graph = result.graph;
  if (!graph?.nodes?.length) return;
  const { changes, route } = victoryRepair(graph, original);
  // only the parts the requests met: a spare part off to the side would shrink the picture of the path
  const met = new Set([...route.flatMap(e => [e.from, e.to]), ...changes.map(n => n.id)]);
  const parts = graph.nodes.filter(n => met.has(n.id));
  if (!parts.length) parts.push(...graph.nodes);
  const x0 = Math.min(...parts.map(n => n.x)) - 90, y0 = Math.min(...parts.map(n => n.y)) - 44;
  const width = Math.max(...parts.map(n => n.x)) - x0 + 90, height = Math.max(...parts.map(n => n.y)) - y0 + 74;
  const art = svg('svg', { viewBox: `${x0} ${y0} ${width} ${height}`, style: `--w:${Math.round(width)}`, role: 'img', 'aria-label': 'The repaired request path, highlighted in request order' });
  route.forEach((e, i) => {
    const a = graph.nodes.find(n => n.id === e.from), b = graph.nodes.find(n => n.id === e.to);
    if (!a || !b) return;
    art.append(svg('path', { d: `M${a.x} ${a.y}L${b.x} ${b.y}`, class: 'pl-victory-wire', style: `--beat:${220 + Math.min(i, 5) * 100}ms` }));
  });
  parts.forEach(n => {
    const g = svg('g', { transform: `translate(${n.x} ${n.y})`, class: changes.some(c => c.id === n.id) ? 'pl-victory-part is-repaired' : 'pl-victory-part' });
    g.append(svg('rect', { x: -30, y: -30, width: 60, height: 60, rx: 8 }));
    const symbol = svg('g', { transform: 'translate(-16 -16) scale(1.33)', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 });
    symbol.innerHTML = iconInner('el.' + n.type); g.append(symbol);
    const name = catalog.elementById.get(n.type)?.name || n.type;
    g.append(svg('text', { x: 0, y: 53, 'text-anchor': 'middle' }, name.replace(/\s*\([^)]*\)/g, '')));
    art.append(g);
  });
  const clean = cleanSweep(result);
  const { value, from, target, label, format } = victoryMetric(result, before);
  const metric = h('strong', { text: format(value) });
  const names = [...new Set(changes.map(n => catalog.elementById.get(n.type)?.name || n.type))];
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const root = h('section', { class: 'pl-victory' + (clean ? ' pl-victory--sweep' : ''), 'aria-label': 'What earned this pass' },
    h('div', { class: 'pl-victory-copy' },
      h('h3', { text: changes.length ? 'Your repair carried the day' : 'Your path held through the day' }),
      h('p', { text: list ? `You changed ${list}.` : 'These are the paths your requests took.' }),
      h('div', { class: 'pl-victory-numbers' },
        from != null ? h('span', null, h('small', { text: 'Previous day' }), h('b', { text: format(from) })) : h('span', null, h('small', { text: 'Served target' }), h('b', { text: format(target) })),
        h('span', { class: 'pl-run-arrow', 'aria-hidden': 'true' }), h('span', null, h('small', { text: label }), metric))), art);
  const summary = host.querySelector('.pl-verdict-sec');
  if (summary) {
    const day = summary.querySelector(':scope > .pl-day-recap') || summary.querySelector(':scope > .pl-sheet-head');
    if (day) day.after(root); else summary.insertBefore(root, summary.querySelector('.pl-score-row'));
    const seal = clean && summary.querySelector('.pl-seal > span');
    if (seal) {
      seal.textContent = 'Clean sweep';
      const lead = summary.querySelector('.pl-verdict-line > .sh-hidden');
      if (lead) lead.textContent = lead.textContent.replace(/^Passed: /, 'Passed with a clean sweep: ');
    }
  }
  if (reduced) return;
  metric.textContent = format(from ?? target);
  const start = performance.now();
  function frame(now) {
    if (!root.isConnected) return;
    const lead = root.closest('.pl-report-arriving') ? 760 : 0;
    const elapsed = now - start, k = Math.min(1, Math.max(0, (elapsed - lead - 400) / 450));
    metric.textContent = format((from ?? target) + (value - (from ?? target)) * k);
    if (elapsed < lead + 900) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
