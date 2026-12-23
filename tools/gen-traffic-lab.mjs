// Records the front page's three runs into ui/shell/lab-data.js. Run it after a change to the engine, the catalog or the
// URL shortener problem. tests/traffic-lab.mjs fails when the recording no longer matches the engine.
import { readFileSync, writeFileSync } from 'node:fs';
import { createCatalog } from '../sim/catalog.js';
import { recordTrafficLab } from '../sim/traffic-lab.js';

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalog = createCatalog(Object.fromEntries(['elements', 'requests', 'events', 'world'].map((key) => [key, json('../catalog/' + key + '.json')])));
const lab = recordTrafficLab(catalog, json('../content/data/p/url-shortener.json'));
const body = JSON.stringify(lab, null, 1).replace(/\[\s+([\d,\s]+?)\s+\]/g, (_, list) => '[' + list.replace(/\s+/g, '') + ']');
writeFileSync(new URL('../ui/shell/lab-data.js', import.meta.url), `// Written by tools/gen-traffic-lab.mjs from the simulator. Do not edit by hand.\nexport const LAB = ${body};\n`);
console.log('Recorded', Object.keys(lab.designs).join(', '));
