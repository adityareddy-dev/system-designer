// The light over the paper canvas follows the simulated clock without jumps, and never touches the simulation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { daylight, isNight, STUDIO, DAY_MS } from '../render/daylight.js';
import { createCatalog } from '../sim/catalog.js';
import { createSim } from '../sim/engine.js';

const at = hour => daylight((hour / 24) * DAY_MS);
const channels = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

test('shadows point away from the sun and shorten at noon', () => {
  assert(at(7).x > 5 && at(17).x < -5, 'morning and evening shadows fall on opposite sides');
  assert(Math.abs(at(12).x) < .01 && at(12).y < at(7).y, 'the noon shadow is short and straight below');
  for (let h = 0; h < 24; h += .1) assert(at(h).y >= 4, 'a card always casts a shadow below it');
});

test('the light never jumps, midnight included', () => {
  for (let h = 0; h < 24; h += .05) {
    const a = at(h), b = at(h + .05);
    assert(Math.abs(a.x - b.x) < .3 && Math.abs(a.y - b.y) < .3, `shadow at ${h.toFixed(2)}`);
    channels(a.paper).forEach((c, i) => assert(Math.abs(c - channels(b.paper)[i]) <= 4, `paper at ${h.toFixed(2)}`));
  }
});

test('ink stays readable on the paper at every hour', () => {
  const luminance = n => channels(n).map(c => c / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  for (let h = 0; h < 24; h += .25) assert((luminance(at(h).paper) + .05) / (luminance(0x141414) + .05) > 12, `contrast at ${h}`);
});

test('with no day running the desk is in studio light', () => {
  assert.equal(daylight(null), STUDIO); assert.equal(daylight(undefined), STUDIO);
  assert(isNight(0) && isNight(DAY_MS * 22 / 24) && !isNight(DAY_MS / 2));
});

test('the day forecast matches the traffic the simulation sends', () => {
  const read = name => JSON.parse(fs.readFileSync(new URL(`../catalog/${name}.json`, import.meta.url), 'utf8'));
  const catalog = createCatalog(Object.fromEntries(['elements', 'requests', 'events', 'world'].map(name => [name, read(name)])));
  const sim = createSim({ catalog, problem: { id: 'forecast', traffic: { curve: 'consumer-evening' }, events: [], requirements: { peakRps: 1000, mix: { read: 1 } } }, mode: 'sandbox', seed: 'forecast' });
  const users = sim.addNode('web-browser', 0, 0), servers = sim.addNode('vm-fleet', 260, 0);
  sim.connect(users.id ?? users, servers.id ?? servers);
  const { curve, peakRps } = sim.forecast();
  assert.equal(curve.length, 1440); assert.equal(peakRps, 1000); assert.equal(Math.max(...curve), 1);
  sim.start(); sim.advance(20 * 3600000);
  const offered = sim.state().traffic.offeredRps;
  assert(Math.abs(offered / (peakRps * curve[20 * 60]) - 1) < .15, `offered ${offered} at the evening peak`);
});
