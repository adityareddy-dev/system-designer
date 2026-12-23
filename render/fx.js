// Pooled effects: failure chips, cache-hit marks, and on paper the crumpled requests that pile up beside an overloaded part.
// Flat shapes that shrink away; nothing fades or glows.

const SHARDS = 192;
const SPARKS = 72;
const SCRAPS = 140;
// Turned-away requests stack into a heap: this many in the bottom row, one fewer in each row above it.
const HEAP = [6, 5, 4, 3];
const HEAP_SLOTS = HEAP.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: -(n - 1) / 2 + i, row })));

export function createFx(PIXI, parent, env) {
  const kit0 = env.kit();
  const shards = [], sparks = [];
  for (let i = 0; i < SHARDS; i++) {
    const s = new PIXI.Sprite(kit0.fx.shard); s.anchor.set(0.5); s.visible = false;
    parent.addChild(s);
    shards.push({ s, vx: 0, vy: 0, vr: 0, life: 0, max: 300, size: 5, on: false });
  }
  for (let i = 0; i < SPARKS; i++) {
    const s = new PIXI.Sprite(kit0.fx.sparkle); s.anchor.set(0.5); s.visible = false;
    parent.addChild(s);
    sparks.push({ s, life: 0, max: 300, size: 12, on: false });
  }
  const scraps = [];
  let heaps = new WeakMap();   // node view → which places in its heap are taken
  if (kit0.fx.scrap) for (let i = 0; i < SCRAPS; i++) {
    const s = new PIXI.Sprite(kit0.fx.scrap); s.anchor.set(0.5); s.visible = false;
    parent.addChild(s);
    scraps.push({ s, on: false, node: null, slot: -1, x0: 0, y0: 0, x1: 0, y1: 0, rise: 0, life: 0, fly: 0, rest: 0, spin: 0, turn: 0, size: 9 });
  }
  let si = 0, ki = 0, ci = 0, live = 0, resting = 0;

  function dropScrap(o) {
    if (!o.on) return;
    o.on = false; o.s.visible = false; live--;
    if (o.life >= o.fly) resting--;
    const heap = heaps.get(o.node);
    if (heap && o.slot >= 0) heap[o.slot] = false;
    o.node = null; o.slot = -1;
  }

  function takeShard() {
    for (let n = 0; n < SHARDS; n++) {
      const o = shards[(si + n) % SHARDS];
      if (!o.on) { si = (si + n + 1) % SHARDS; return o; }
    }
    return null;
  }
  function takeSpark() {
    for (let n = 0; n < SPARKS; n++) {
      const o = sparks[(ki + n) % SPARKS];
      if (!o.on) { ki = (ki + n + 1) % SPARKS; return o; }
    }
    return null;
  }

  return {
    get count() { return live; },
    // effects still on the move; a heap at rest does not need new frames
    get moving() { return live - resting; },
    // A request this part had no room for: it bounces off the card, crumples and lands on the heap at the card's foot.
    // Small cards stand close together, so there the heap lies on the ground under the card instead of in front of it.
    scrap(node, wx, wy, zoom, color, size, under = false) {
      if (!scraps.length) return;
      let heap = heaps.get(node);
      if (!heap) heaps.set(node, heap = new Array(HEAP_SLOTS.length).fill(false));
      let o = null;
      for (let n = 0; n < SCRAPS; n++) { const k = scraps[(ci + n) % SCRAPS]; if (!k.on) { o = k; ci = (ci + n + 1) % SCRAPS; break; } }
      if (!o) return;
      const slot = heap.indexOf(false), left = node.x - (node.renderWidth || 230) / 2, foot = node.y + (node.renderHeight || 118) / 2;
      const step = size * 0.86, half = (HEAP[0] / 2) * step + 3;
      o.on = true; o.node = node; o.slot = slot; o.size = size; o.life = 0;
      // everything is kept in screen px from the card's lower left corner, so a heap stays put when the card or the view moves
      o.x0 = (wx - left) * zoom; o.y0 = (wy - foot) * zoom;
      const mid = under ? half + 2 : -half, floor = under ? 9 + size * 2.9 : 0;
      if (slot >= 0) {
        heap[slot] = true;
        const p = HEAP_SLOTS[slot];
        o.x1 = mid + p.x * step + (Math.random() - 0.5) * 1.6; o.y1 = floor - size * 0.36 - p.row * size * 0.68;
      } else { o.x1 = under ? mid + (Math.random() < 0.5 ? -1 : 1) * (half + Math.random() * size * 2.4) : -half * 2 - Math.random() * size * 4; o.y1 = floor - size * 0.36; }
      o.rise = 12 + Math.random() * 16;
      o.fly = 380 + Math.random() * 160 + Math.abs(o.y1 - o.y0) * 1.4;
      o.rest = slot >= 0 ? 3600 + Math.random() * 2600 : 60;
      o.spin = (Math.random() - 0.5) * 9; o.turn = Math.random() * Math.PI * 2;
      o.s.tint = color; o.s.visible = true;
      live++;
    },
    // a few flat specks kicked up from under a card as it lands
    puff(x, y, half, zoom, color, force = 1) {
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
        const o = takeShard();
        if (!o) return;
        const sp = (46 + k * 26 + Math.random() * 16) * force / zoom;
        o.vx = side * sp; o.vy = -(10 + Math.random() * 26) * force / zoom; o.vr = side * 8;
        o.life = 0; o.max = 240 + k * 40; o.size = (5.5 - k) / zoom; o.on = true;
        o.s.visible = true; o.s.tint = color; o.s.alpha = 1; o.s.position.set(x + side * half, y); o.s.rotation = Math.random();
        o.s.width = o.s.height = o.size;
        live++;
      }
    },
    // the part holds again: a ring of cache-mint stars springs out around its card
    cheer(x, y, halfW, halfH, zoom, color) {
      for (let k = 0; k < 8; k++) {
        const o = takeSpark();
        if (!o) return;
        const a = (k / 8) * Math.PI * 2 + 0.3;
        o.life = -k * 18; o.max = 420; o.size = (k % 2 ? 11 : 16) / zoom; o.on = true;
        o.s.visible = false; o.s.tint = color; o.s.alpha = 1; o.s.rotation = a;
        o.s.position.set(x + Math.cos(a) * (halfW + 12 / zoom), y + Math.sin(a) * (halfH + 12 / zoom));
        live++;
      }
    },
    // Failed request: four flat chips in the failure colour, shrinking over 300 ms.
    burst(x, y, color, scale = 1) {
      const base = Math.random() * Math.PI * 2;
      for (let k = 0; k < 4; k++) {
        const o = takeShard();
        if (!o) return;
        const a = base + (k * Math.PI) / 2 + (Math.random() - 0.5) * 0.6;
        const sp = (55 + Math.random() * 35) * scale;
        o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp; o.vr = (Math.random() - 0.5) * 14;
        o.life = 0; o.max = 300; o.size = 5.5 * scale; o.on = true;
        o.s.visible = true; o.s.tint = color; o.s.alpha = 1; o.s.position.set(x, y); o.s.rotation = a;
        o.s.width = o.s.height = o.size;
        live++;
      }
    },
    sparkle(x, y, color, scale = 1) {
      const o = takeSpark();
      if (!o) return;
      o.life = 0; o.max = 300; o.size = 15 * scale; o.on = true;
      o.s.visible = true; o.s.tint = color; o.s.alpha = 1; o.s.position.set(x, y); o.s.rotation = Math.random();
      o.s.width = o.s.height = o.size * 0.3;
      live++;
    },
    // `running` is false while the day is paused: heaps stay as they are
    update(dt, zoom = 1, running = true) {
      if (!live) return;
      const t = dt / 1000;
      if (scraps.length) for (const o of scraps) {
        if (!o.on) continue;
        const v = o.node;
        if (v.removing || !v.c?.parent) { dropScrap(o); continue; }
        const was = o.life >= o.fly;
        if (!was || running) o.life += dt;
        const landed = o.life >= o.fly;
        if (landed && !was) resting++;
        const after = o.life - o.fly;
        if (after > o.rest + 200) { dropScrap(o); continue; }
        let x = o.x1, y = o.y1, turn = o.turn, k = 1;
        if (!landed) {
          const p = o.life / o.fly;
          x = o.x0 + (o.x1 - o.x0) * p;
          y = o.y0 + (o.y1 - o.y0) * p * p - o.rise * 4 * p * (1 - p);
          turn = o.turn + o.spin * (p - 1);
          k = Math.min(1, 0.55 + p * 1.2);
        } else if (after < 130) y -= Math.sin((after / 130) * Math.PI) * 3.5;
        else if (after > o.rest) k = Math.max(0, 1 - (after - o.rest) / 200);
        o.s.position.set(v.x - (v.renderWidth || 230) / 2 + x / zoom, v.y + (v.renderHeight || 118) / 2 + y / zoom);
        o.s.rotation = turn;
        o.s.width = o.s.height = (o.size * k) / zoom;
      }
      for (const o of shards) {
        if (!o.on) continue;
        o.life += dt;
        const k = o.life / o.max;
        if (k >= 1) { o.on = false; o.s.visible = false; live--; continue; }
        o.s.x += o.vx * t; o.s.y += o.vy * t;
        o.vx *= 0.9; o.vy *= 0.9;
        o.s.rotation += o.vr * t;
        o.s.width = o.s.height = o.size * (1 - k);
      }
      for (const o of sparks) {
        if (!o.on) continue;
        o.life += dt;
        if (o.life < 0) continue;
        o.s.visible = true;
        const k = o.life / o.max;
        if (k >= 1) { o.on = false; o.s.visible = false; live--; continue; }
        o.s.width = o.s.height = o.size * (k < 0.4 ? 0.3 + 0.7 * (k / 0.4) : 1 - (k - 0.4) / 0.6 * 0.7);
      }
    },
    clear() {
      for (const o of shards) { o.on = false; o.s.visible = false; }
      for (const o of sparks) { o.on = false; o.s.visible = false; }
      for (const o of scraps) { o.on = false; o.s.visible = false; o.node = null; o.slot = -1; }
      heaps = new WeakMap();
      live = resting = 0;
    },
    applyKit(kit) {
      for (const o of scraps) o.s.texture = kit.fx.scrap;
      for (const o of shards) o.s.texture = kit.fx.shard;
      for (const o of sparks) o.s.texture = kit.fx.sparkle;
    },
  };
}
