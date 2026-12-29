// What stands about at the end of the pier. Everything is bone on black. There is one colour, and it belongs to somebody.
import { TAU, clamp, hash } from '../util.js';
import { blob, text } from '../ink.js';
import { ASH, BONE, COAL, SMOKE, SOOT, gouge } from './cut.js';

export const PINK = '#ff4f9a'; // the very first dot of the game was this pink. Look for it
export const NIGHT = '#0c0a0e', DIM = '#6d6172';
export const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };
export const stroke = (c, P, w = 4, col = BONE) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(typeof P === 'string' ? new Path2D(P) : P); };
export const dot = (c, x, y, r, col = BONE) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

// Stars: small crosses cut with two strokes. Few.
export function stars(c, F, t, n = 26, { seed = 1, low = 1, color = DIM } = {}) { const P = new Path2D(); for (let i = 0; i < n; i++) { const x = F.x + F.w * (hash(seed, i, 1) + 1) / 2, y = F.y + F.h * low * (hash(seed, i, 2) + 1) / 2, r = (3 + 4 * (hash(seed, i, 3) + 1)) * (.75 + .25 * Math.sin(t * (1 + i % 3 * .4) + i)); gouge(P, x - r, y, x + r, y, r * .2); gouge(P, x, y - r * 1.3, x, y + r * 1.3, r * .2); } c.fillStyle = color; c.fill(P); }

// A sum, done on the wall as at school. rows: [number, how much of it is there 0..1]. Standing on a wide screen, lying on a tall one.
export function sum(c, g, rows, { x = -g.hw * .8, y = 0, size = 64, tall = -g.hh + 62 } = {}) {
  const total = rows.reduce((s, r) => s + r[0], 0), all = rows.every(r => r[1] >= 1);
  if (g.tall) { const S = size * .78, parts = rows.flatMap(([n, f], i) => i ? [['+', f], [n, f]] : [[n, f]]); parts.push(['=', all ? 1 : 0], [total, all ? 1 : 0]); const w = parts.map(([s]) => String(s).length * S * .62 + S * .28), W = w.reduce((a, b) => a + b, 0); let u = -W / 2; parts.forEach(([s, f], i) => { if (f > 0) { c.globalAlpha = clamp(f); text(c, s, u + w[i] / 2, tall, S, { color: BONE, weight: 800, outline: NIGHT }); c.globalAlpha = 1; } u += w[i]; }); return; }
  const H = size * 1.12, y0 = y - (rows.length + 1) * H / 2 + H / 2; rows.forEach(([n, f], i) => { if (f > 0) { c.globalAlpha = clamp(f); text(c, n, x + size * .9, y0 + i * H, size, { color: BONE, weight: 800, align: 'right', outline: NIGHT }); if (i) text(c, '+', x - size * 1.15, y0 + i * H, size * .7, { color: DIM, weight: 800, outline: NIGHT }); c.globalAlpha = 1; } });
  if (all) { const P = new Path2D(), Y = y0 + (rows.length - .46) * H; text(c, total, x + size * .9, y0 + rows.length * H + size * .12, size * 1.15, { color: BONE, weight: 800, align: 'right', outline: NIGHT }); gouge(P, x - size * 1.5, Y, x + size * 1.2, Y, 5); c.fillStyle = BONE; c.fill(P); }
}
// A chair, seen from above; its back is where rot points.
export function chairTop(c, x, y, r, rot = 0, { line = BONE, fill = SOOT, lw = 3.4 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); const S = new Path2D(), B = new Path2D(), w = r * .84; S.roundRect(-w, -r * .8, w * 2, r * 1.7, r * .26); B.moveTo(-r * 1.02, -r * .62); B.quadraticCurveTo(0, -r * 1.62, r * 1.02, -r * .62); c.fillStyle = fill; c.fill(S); stroke(c, S, lw, line); const G = new Path2D(); for (let k = -2; k < 3; k++) gouge(G, k * w * .34, -r * .5, k * w * .34, r * .66, 1.6); c.fillStyle = line; c.globalAlpha *= .5; c.fill(G); c.globalAlpha *= 2; stroke(c, B, r * .34, NIGHT); stroke(c, B, r * .24, line); stroke(c, B, r * .07, COAL); c.restore();
}
// A chair seen from behind, looking out to sea. Adds itself to a path: P lines, and Q whatever is solid. s: its width.
export function chairBack(P, x, y, s) { // x, y: between its feet
  const a = s * .36, h = s * .98; if (s < 9) { P.moveTo(x - a, y); P.lineTo(x - a, y - h); P.moveTo(x - a, y - h * .46); P.lineTo(x + a, y - h * .46); P.lineTo(x + a, y); return; }
  for (const k of [-1, 1]) { P.moveTo(x + k * a, y); P.lineTo(x + k * a, y - h * .5); P.lineTo(x + k * a * .94, y - h); if (s > 22) { P.moveTo(x + k * a * .74, y - h * .5); P.lineTo(x + k * a * .74, y - h * .14); } }
  P.moveTo(x - a * .94, y - h); P.quadraticCurveTo(x, y - h * 1.1, x + a * .94, y - h); P.moveTo(x - a, y - h * .76); P.lineTo(x + a, y - h * .76); P.moveTo(x - a, y - h * .5); P.lineTo(x + a, y - h * .5); if (s > 22) { P.moveTo(x - a, y - h * .4); P.lineTo(x + a, y - h * .4); }
}
// Somebody nobody has seen: only the outline, and it is a guess.
export function guess(c, x, y, r, t, { seed = 1, color = BONE, shape, blink = 0, look = { x: 0, y: 0 }, lw = r * .11, fill } = {}) {
  const B = blob(x, y, r, { shape: shape ?? ['blob', 'egg', 'flower', 'tri', 'cloud', 'petal', 'square'][seed % 7], seed, n: 34, amp: .012 }); if (fill) { c.fillStyle = fill; c.fill(B); } c.save(); c.setLineDash([r * .3, r * .24]); c.lineDashOffset = -t * r * .12; stroke(c, B, lw, color); c.restore();
  const shut = blink || (t * .7 + seed * 1.7) % 4.6 < .14; for (const k of [-1, 1]) { const q = r * (k < 0 ? .17 : .13), X = x + k * r * .3, Y = y - r * .1; if (shut) { const P = new Path2D(); P.moveTo(X - q, Y); P.lineTo(X + q, Y); stroke(c, P, lw * .8, color); } else { dot(c, X, Y, q, color); dot(c, X + clamp(look.x, -1, 1) * q * .4, Y + clamp(look.y, -1, 1) * q * .4, q * .5, COAL); } }
}
// The lighthouse. x, y: where it meets the water. h: height. lamp: colour of the light, or null when it is out. Returns where the lamp is.
export function lighthouse(c, x, y, h, { lamp = PINK, rock = true } = {}) {
  const w = h * .15, u = h * .1, top = y - h * .74; if (rock) { const R = new Path2D(); R.moveTo(x - h * .42, y + 2); R.lineTo(x - h * .3, y - h * .07); R.lineTo(x - h * .17, y - h * .05); R.lineTo(x - h * .12, y - h * .12); R.lineTo(x + h * .15, y - h * .1); R.lineTo(x + h * .24, y - h * .04); R.lineTo(x + h * .4, y + 2); R.closePath(); c.fillStyle = COAL; c.fill(R); stroke(c, R, h * .012 + 1); const G = new Path2D(); for (let i = 0; i < 9; i++) gouge(G, x - h * .3 + i * h * .075, y - h * .035, x - h * .33 + i * h * .075, y - 1, h * .006 + .6); c.fillStyle = BONE; c.fill(G); }
  const T = new Path2D(); T.moveTo(x - w, y - h * .08); T.lineTo(x - u, top); T.lineTo(x + u, top); T.lineTo(x + w, y - h * .08); T.closePath(); c.fillStyle = BONE; c.fill(T); c.save(); c.clip(T); c.fillStyle = COAL; for (let k = 0; k < 3; k++) { const a = y - h * (.2 + k * .2); c.beginPath(); c.moveTo(x - w, a); c.lineTo(x + w, a - h * .05); c.lineTo(x + w, a - h * .15); c.lineTo(x - w, a - h * .1); c.fill(); } const G = new Path2D(); for (let i = 0; i < 16; i++) gouge(G, x + w * .28, y - h * (.1 + i * .042), x + w, y - h * (.094 + i * .042), h * .0045 + .4); c.fillStyle = COAL; c.fill(G); c.restore(); stroke(c, T, h * .01 + 1);
  c.fillStyle = BONE; c.fillRect(x - u * 1.5, top - h * .025, u * 3, h * .03); const L = new Path2D(); L.rect(x - u * .86, top - h * .14, u * 1.72, h * .12); c.fillStyle = lamp ?? COAL; c.fill(L); stroke(c, L, h * .01 + 1); stroke(c, `M${x} ${top - h * .14}V${top - h * .02}`, h * .006 + .6, lamp ? COAL : BONE); const R = new Path2D(); R.moveTo(x - u * 1.2, top - h * .135); R.quadraticCurveTo(x - u * .7, top - h * .23, x, top - h * .235); R.quadraticCurveTo(x + u * .7, top - h * .23, x + u * 1.2, top - h * .135); R.closePath(); c.fillStyle = COAL; c.fill(R); stroke(c, R, h * .012 + 1); stroke(c, `M${x} ${top - h * .235}V${top - h * .29}`, h * .01 + .8);
  return { x, y: top - h * .08 };
}
// The hero in a room with the light out.
export const eyes = (c, x, y, r, t, { open = 1, look } = {}) => { const L = look ? { x: clamp((look.x - x) / 200, -1, 1), y: clamp((look.y - y) / 200, -1, 1) } : { x: Math.sin(t * .6) * .8, y: -.2 }; for (const [dx, dy, q] of [[-.2, -.12, .36], [.46, -.16, .26]]) { const X = x + dx * r, Y = y + dy * r; if (open < .15) stroke(c, `M${X - q * r} ${Y}h${q * r * 2}`, r * .09); else { c.save(); c.translate(X, Y); c.scale(1, open); dot(c, 0, 0, q * r, '#fffdf6'); dot(c, L.x * q * r * .42, L.y * q * r * .42, q * r * .5, COAL); c.restore(); } } };
// A five-pointed star drawn without lifting the hand.
export const pentagram = (x, y, r, rot = 0) => { const P = new Path2D(); for (let k = 0; k < 5; k++) { const a = rot - TAU / 4 + k * 2 / 5 * TAU; P[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } P.closePath(); return P; };
export { ASH, BONE, COAL, SMOKE, SOOT };
