// Shared preview-card renderer for problems, daily challenges and lessons.
import { dayHours, dayMarkup } from './site-day.mjs';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pretty = (d) => { const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }); };


// Fonts are named by placeholders so the fingerprint of a card does not depend on the font files; the renderer swaps in real URLs.
export const PREVIEW_FONTS = { '__SD_GROTESK__': 'space-grotesk.woff2', '__SD_MONO_700__': 'space-mono-700.woff2' };

// The same card a visitor sees in the game: a problem shows its day, a lesson shows its drawing on the colour of its track.
const GROUNDS = ['#FFE59A', '#CFE0FF', '#FFD9CF', '#BFEBD3', '#E2DAF6'];
const sentence = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export function previewHtml(r) {
  const title = String(r.title || '');
  const line = r.kind === 'daily' ? `Daily challenge: ${r.like}` : r.line || sentence(r.like);
  // the date sits on the empty night sky, on whichever side no event stands
  const early = r.kind === 'daily' && (r.day?.events || []).some((e) => Number.parseInt(e.at, 10) < 6);
  const picture = r.day ? dayMarkup(r.day, { size: 30, room: .045 }) + `<div class="hours">${dayHours}</div>` : `<div class="scene" style="background:${GROUNDS[(r.track ?? 0) % GROUNDS.length]}">${r.scene || ''}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Space Grotesk";font-weight:400 700;src:url(__SD_GROTESK__) format("woff2")}
@font-face{font-family:"Space Mono";font-weight:700;src:url(__SD_MONO_700__) format("woff2")}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:"Space Grotesk","Segoe UI",system-ui,sans-serif;color:#141414;background:#FFF4E0}
.card{position:absolute;left:40px;top:34px;width:1110px;height:550px;background:#FFFCF4;border:4px solid #141414;border-radius:14px;box-shadow:10px 10px 0 #141414;overflow:hidden}
.top{position:relative;height:296px;border-bottom:4px solid #141414}
.day-sky,.scene{position:absolute;inset:0;overflow:hidden}
.day-sky{bottom:38px;border-bottom:4px solid #141414}
.day-sky>svg{position:absolute;left:0;top:44px;width:100%;height:calc(100% - 44px)}.day-sky>svg path[stroke]{stroke-width:5}
.day-flag{position:absolute;top:calc(22px + var(--row)*52px);bottom:0;margin-left:-2px;border-left:4px solid #141414}
.day-flag svg{position:absolute;left:0;top:0;box-sizing:border-box;width:54px;height:46px;padding:5px 9px 5px 8px;border:4px solid #141414;border-left:0;border-radius:0 9px 9px 0;background:#FFC93C}
.day-flag.is-left svg{left:auto;right:0;border:4px solid #141414;border-right:0;border-radius:9px 0 0 9px}
.hours{position:absolute;left:18px;right:18px;bottom:10px;display:flex;justify-content:space-between;font:700 18px/1 "Space Mono",monospace}
.scene{display:grid;place-items:center}.scene>svg{height:282px;width:auto}
.stamp{position:absolute;left:30px;top:30px;padding:12px 20px 13px;border:4px solid #141414;border-radius:9px;background:#7FD9A8;box-shadow:5px 5px 0 #141414;font-size:31px;line-height:1;font-weight:700;letter-spacing:-.8px;transform:rotate(-3deg)}.stamp.is-right{left:auto;right:30px}
.say{position:absolute;left:38px;top:322px;width:720px}
h1{font-size:${title.length > 26 ? 52 : title.length > 18 ? 60 : 72}px;line-height:1.02;font-weight:700;letter-spacing:-.045em;margin-left:-3px;text-wrap:balance}
.line{margin-top:15px;font-size:27px;line-height:1.28;color:#33312C;text-wrap:pretty}
.who{position:absolute;right:38px;top:330px;display:flex;align-items:center;gap:12px;font-weight:700;font-size:26px;letter-spacing:-.4px}
.who svg{width:44px;height:44px}
.go{position:absolute;right:42px;bottom:36px;padding:16px 28px 17px;border:4px solid #141414;border-radius:9px;background:#FF5B3A;font-size:30px;line-height:1;font-weight:700;letter-spacing:-.4px;box-shadow:5px 5px 0 #141414}
</style></head><body><div class="card">
<div class="top">${picture}${r.kind === 'daily' ? `<div class="stamp${early ? ' is-right' : ''}">${esc(pretty(r.date))}</div>` : ''}</div>
<div class="say"><h1>${esc(title)}</h1><div class="line">${esc(line)}</div></div>
<div class="who"><svg viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="6" fill="#141414"/><path d="M11 14 20 10M11 18l9 4" stroke="#FFF4E0" stroke-width="2"/><circle cx="8.5" cy="16" r="3.5" fill="#FFC93C"/><circle cx="23" cy="8.5" r="3.5" fill="#FF5B3A"/><circle cx="23" cy="23.5" r="3.5" fill="#2D5BFF"/></svg>System Designer</div>
<div class="go">${esc(r.go || (r.kind === 'lesson' ? 'Open the lesson' : 'Play it free'))}</div>
</div></body></html>`;
}
