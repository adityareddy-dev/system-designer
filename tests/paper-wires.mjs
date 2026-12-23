import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEdgeLayer } from '../render/edges.js';

class Graphics {
  calls = [];
  clear() { this.calls = []; return this; }
  moveTo(...p) { this.calls.push(['move', ...p]); return this; }
  lineTo(...p) { this.calls.push(['line', ...p]); return this; }
  rect(...p) { this.calls.push(['rect', ...p]); return this; }
  poly(...p) { this.calls.push(['poly', ...p]); return this; }
  stroke(p) { this.calls.push(['stroke', p]); return this; }
  fill(p) { this.calls.push(['fill', p]); return this; }
  destroy() {}
}

const parts = () => new Map([['a', { id: 'a', x: 0, y: 0 }], ['b', { id: 'b', x: 400, y: 180 }], ['obstacle', { id: 'obstacle', x: 180, y: 90 }]]);
function setup() {
  const at = { zoom: 1, reduced: false };
  const env = { kit: () => ({ look: 'paper', P: { ink: 0x141414 } }), reduced: () => at.reduced, zoom: () => at.zoom, visualTime: () => 0, highContrast: () => false };
  return { at, layer: createEdgeLayer({ Graphics }, { addChild() {} }, {}, env) };
}
const strokes = v => v.g.calls.filter(c => c[0] === 'stroke').map(c => c[1]);
const drawn = v => v.g.calls.filter(c => c[0] === 'line').length;

test('a paper wire is one thin smooth ink line on a rounded obstacle route, including hot links', () => {
  const { layer } = setup();
  layer.sync({ edges: [{ id: 'ab', from: 'a', to: 'b' }] });
  layer.updateGeometry(parts());
  const v = layer.views.get('ab');
  layer.setLoad(v, 10000, 20, 0xff0000);
  for (let i = 0; i < 80; i++) layer.update(16);
  assert.deepEqual(strokes(v).map(s => [s.width, s.color]), [[2.5, 0x141414]], 'even overloaded links stay one 2.5px ink line without bands');
  assert.equal(v.g.calls.filter(c => c[0] === 'move').length, 1, 'one unbroken line');
  assert(v.g.calls.some(c => c[0] === 'poly'), 'solid direction arrow');
  let diagonal = false;
  for (let i = 1; i < v.lut.xs.length; i++) if (Math.abs(v.lut.xs[i]-v.lut.xs[i-1]) > .01 && Math.abs(v.lut.ys[i]-v.lut.ys[i-1]) > .01) diagonal = true;
  assert(diagonal, 'routing corners must be rounded');
  for (let i = 0; i <= v.lut.segs; i++) assert(!(v.lut.xs[i]>136 && v.lut.xs[i]<224 && v.lut.ys[i]>46 && v.lut.ys[i]<134), 'rounded route avoids the intervening part');
  const rest = v.g.calls;
  layer.update(16);
  assert.equal(v.g.calls, rest, 'a settled wire is not drawn again');
  layer.destroy();
});

test('a new wire is drawn from its source, and a player who asked for less motion gets it at once', () => {
  const { at, layer } = setup();
  layer.sync({ edges: [{ id: 'ab', from: 'a', to: 'b' }] });
  layer.updateGeometry(parts());
  const v = layer.views.get('ab');
  layer.update(40); const early = drawn(v);
  layer.update(120); const later = drawn(v);
  for (let i = 0; i < 60; i++) layer.update(16);
  assert(early > 0 && later > early && drawn(v) > later, 'the pen moves along the route');
  layer.destroy();
  at.reduced = true;
  const still = setup(); still.at.reduced = true;
  still.layer.sync({ edges: [{ id: 'ab', from: 'a', to: 'b' }] });
  still.layer.updateGeometry(parts());
  const w = still.layer.views.get('ab');
  still.layer.update(16);
  assert.equal(drawn(w), drawn(v), 'the whole wire is there in the first frame');
  still.layer.setLoad(w, 500); still.layer.update(16);
  assert(w.g.calls.filter(c => c[0] === 'poly').length > 1, 'marks along the wire show the direction without moving requests');
  still.layer.destroy();
});

test('links that carry no requests are dashed, and wires keep their weight on screen when zoomed out', () => {
  const { at, layer } = setup();
  layer.sync({ edges: [{ id: 'ab', from: 'a', to: 'b', kind: 'observe' }] });
  layer.updateGeometry(parts());
  const v = layer.views.get('ab');
  for (let i = 0; i < 60; i++) layer.update(16);
  assert(v.g.calls.filter(c => c[0] === 'move').length > 3, 'short dashes');
  at.zoom = .4; layer.update(16);
  assert.equal(strokes(v)[0].width * at.zoom, 2, 'two screen pixels at any zoom');
  layer.destroy();
});
