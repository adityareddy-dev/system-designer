// Run from the repository root with node tests/enrollment-worksheet.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCatalog } from '../sim/catalog.js';
import { decodeShare, verify } from '../compete/share.js';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const catalog = createCatalog(Object.fromEntries(
  ['elements', 'events', 'requests', 'world'].map(key => [key, read(`catalog/${key}.json`)])
));
const problem = read('content/data/p/course-enrollment-day.json');
const page = readFileSync('assets/worksheets/enrollment/index.html', 'utf8');
const start = `https://systemdesigner.io/p/${problem.id}/`;
assert.ok(page.includes(`href="${start}"`));

const expected = new Map([
  ['without-email', [141, 1879, 3121]],
  ['with-email', [141, 1878, 6091]],
  ['original', [1000, 723, 34098]],
  ['no-backups', [960, 723, 34073]],
  ['no-cdn', [1000, 808, 30159]],
  ['no-rate-limiter', [1000, 723, 35219]],
]);
const links = [...page.matchAll(/<a data-run="([^"]+)" href="([^"]+)"/g)];
assert.equal(links.length, expected.size);
for (const [, id, url] of links) {
  assert.ok(expected.has(id), 'Unknown or duplicate replay: ' + id);
  assert.ok(url.startsWith(start + '#/beat/'), id);
  const saved = await decodeShare(url.split('#/beat/')[1], catalog);
  assert.equal(saved.problemId, problem.id);
  const { verified, replay } = await verify(saved, catalog, problem);
  assert.ok(verified, id);
  assert.deepEqual([replay.total, replay.p99Ms, replay.costPerMonth], expected.get(id), id);
  expected.delete(id);
}
console.log('Verified all six course enrollment replays.');
