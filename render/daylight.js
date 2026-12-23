// The light over the desk. It follows the simulated clock: hard shadows swing and lengthen with the sun, and the paper
// itself cools at night and warms at dusk. Cards stay cream at every hour, so ink on a card always has the same contrast.

export const DAY_MS = 86400000;
// A drawing on the bench, with no day running, sits in the plain studio light the cards were designed in.
export const STUDIO = Object.freeze({ x: 6, y: 4, paper: 0xfffcf4 });

const PAPERS = [
  [0, 0xe1e6f4], [4.5, 0xe1e6f4], [6.5, 0xffeada], [8.5, 0xfff6e4], [12, 0xfffcf4], [16, 0xfffaea],
  [18.25, 0xffecc8], [19.75, 0xffe3d1], [21.5, 0xeae5f1], [24, 0xe1e6f4],
];

// The hours where the sky turns, for anything that draws a whole day at once.
export const SKY_HOURS = PAPERS.map(([hour]) => hour);

export function mix(a, b, k) {
  const c = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
  return c(16) | c(8) | c(0);
}
export const cssHex = (n) => '#' + n.toString(16).padStart(6, '0');

// Shadow offsets are for a full-size card: long and to the right at sunrise, short at noon, long and to the left at
// sunset. The moon carries the same circle back overnight, so nothing ever jumps.
export function daylight(clockMs) {
  if (!Number.isFinite(clockMs)) return STUDIO;
  const hour = ((clockMs / DAY_MS) * 24) % 24, turn = Math.cos((Math.PI * (hour - 6)) / 12);
  let i = 1;
  while (i < PAPERS.length - 1 && PAPERS[i][0] < hour) i++;
  const [h0, a] = PAPERS[i - 1], [h1, b] = PAPERS[i], k = Math.max(0, Math.min(1, (hour - h0) / (h1 - h0)));
  return { x: 11 * turn, y: 4 + 3.5 * Math.abs(turn), paper: mix(a, b, k * k * (3 - 2 * k)) };
}

export const isNight = (clockMs) => { const h = ((clockMs / DAY_MS) * 24) % 24; return h < 6 || h >= 19.5; };
