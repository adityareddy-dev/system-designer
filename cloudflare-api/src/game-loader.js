// Static game loader for Cloudflare Workers (no fs.readFileSync needed).
import elements from '../../catalog/elements.json';
import requests from '../../catalog/requests.json';
import events from '../../catalog/events.json';
import world from '../../catalog/world.json';
import { createCatalog } from '../../sim/catalog.js';
import { createSim } from '../../sim/engine.js';
import { problems, problemById } from '../../content/problems/index.js';
import { lessons } from '../../content/lessons/index.js';
import { dailyFor, applyVariant, isDateStr } from '../../compete/daily.js';
import { decodeShare } from '../../compete/share.js';
import { setLoadedGame } from '../../api/replay-core.js';

let cached = null;

export function getWorkerGame() {
  if (cached) return cached;
  const catalog = createCatalog({ elements, requests, events, world });
  cached = setLoadedGame({
    catalog,
    createSim,
    problems,
    problemById,
    dailyFor,
    applyVariant,
    isDateStr,
    decodeShare,
    problemIds: new Set(problems.map((p) => p.id)),
    lessonIds: new Set(lessons.map((l) => l.id)),
  });
  return cached;
}
