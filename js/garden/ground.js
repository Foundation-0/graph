// What the garden is made of: a little sky, hills that nobody has climbed, and a lot of earth with old things in it. Flat, quiet, and within a shade or two.
import { INK, PAPER, blob, eye, print, rope, smooth, squiggle } from '../ink.js';
import { TAU, hash, lerp } from '../util.js';

const EARTH = '#94452f', DARK = '#833a27', LIGHT = '#a35238', LAWN = '#6cc56f';
export function hills(c, F, t, o) {
  const { G, R } = o, k = R / 60; c.fillStyle = '#d9f0ea'; c.fillRect(F.x - F.w, F.y - F.h, F.w * 3, F.h * 3);
  const s = { x: F.x + F.w * .84, y: F.y + (G - F.y) * .42 }; c.fillStyle = '#ffe58a'; c.fill(blob(s.x, s.y, R * 2.3, { shape: 'flower', seed: 2, n: 60, rot: t * .04, amp: .004 })); c.fillStyle = '#fff0b0'; c.fill(blob(s.x, s.y, R * 1.55, { seed: 5, n: 40, amp: .004 })); // a sun that is mostly paper
  for (const [x, w, h, col] of [[.12, .36, .62, '#bfe6cf'], [.62, .5, .5, '#cdebc4'], [.95, .34, .74, '#b4e0c6'], [.36, .3, .4, '#a9dcb4']]) { c.fillStyle = col; const P = new Path2D(), X = F.x + F.w * x, W = F.w * w / 2, H = (G - F.y) * h; P.moveTo(X - W, G + R); P.bezierCurveTo(X - W * .7, G - H * 1.25, X + W * .7, G - H * 1.25, X + W, G + R); P.closePath(); c.fill(P); }
  for (const [x, y, z] of [[.24, .24, 1], [.58, .16, .8]]) { const X = F.x + ((x * F.w + t * 3) % (F.w * 1.2)), Y = lerp(F.y, G, y); c.fillStyle = PAPER; c.fill(blob(X, Y, R * .85 * z, { shape: 'cloud', sx: 1.7, sy: .62, seed: 3, n: 40, amp: .004 })); }
}
export function soil(c, F, t, o) {
  const { G, R } = o, k = R / 60, top = n => { const P = [], a = F.x - F.w * .1; for (let i = 0; i <= n; i++) { const x = a + F.w * 1.2 * i / n; P.push({ x, y: o.grass(x) }); } return P; }, E = top(28), low = F.y + F.h * 1.3, body = d => { const P = new Path2D(); E.forEach((p, i) => i ? P.lineTo(p.x, p.y + d) : P.moveTo(p.x, p.y + d)); P.lineTo(E.at(-1).x, low); P.lineTo(E[0].x, low); P.closePath(); return P; };
  c.fillStyle = LAWN; const g0 = body(-9 * k); c.fill(g0); c.strokeStyle = INK; c.lineWidth = 4.5 * k; c.lineJoin = 'round'; c.stroke(smooth(E.map(p => ({ x: p.x, y: p.y - 9 * k })))); c.fillStyle = EARTH; const g1 = body(13 * k); c.fill(g1);
  c.save(); c.clip(g1); // layers, and whoever was here before
  for (const [f, col, w] of [[.3, DARK, 46], [.62, LIGHT, 60], [.92, DARK, 54]]) { c.strokeStyle = col; c.lineWidth = w * k; c.lineCap = 'round'; c.stroke(smooth(squiggle(F.x + F.w / 2, lerp(G, F.y + F.h, f), F.w * 1.3, { waves: 2.6, amp: 24 * k, phase: f * 9 }))); }
  for (let i = 0; i < 34; i++) { const x = F.x + F.w * (hash(i, 1) + 1) / 2, y = lerp(G + R * .9, F.y + F.h, (hash(i, 2) + 1) / 2); c.fillStyle = i % 2 ? DARK : LIGHT; c.fill(blob(x, y, (5 + (i * 7) % 11) * k, { seed: i, shape: 'blob', n: 34, amp: 0 })); }
  c.strokeStyle = '#7a3322'; c.lineWidth = 5 * k; c.lineCap = c.lineJoin = 'round'; const at = (x, y) => [F.x + F.w * x, lerp(G, F.y + F.h, y)];
  { const [x, y] = at(.07, .44); c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU * 2.6, q = (4 + i * .62) * k; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); } // a snail that became a stone
  { const [x, y] = at(.93, .34); c.save(); c.translate(x, y); c.rotate(.5); c.beginPath(); c.moveTo(-28 * k, 0); c.lineTo(28 * k, 0); c.stroke(); for (const s of [-1, 1]) for (const q of [-1, 1]) { c.beginPath(); c.arc(s * 32 * k, q * 6 * k, 7 * k, 0, TAU); c.stroke(); } c.restore(); }
  { const [x, y] = at(.8, .7), s = 34 * k; c.beginPath(); c.moveTo(x - s * .35, y - s); c.lineTo(x + s * .3, y - s); c.lineTo(x + s * .3, y + s * .1); c.quadraticCurveTo(x + s * 1.3, y + s * .1, x + s * 1.2, y + s * .7); c.lineTo(x - s * .4, y + s * .7); c.closePath(); c.stroke(); } // somebody lost a boot
  c.restore();
  { const u = (t * .012) % 1.3 - .15, X = F.x + F.w * u, Y = lerp(G, F.y + F.h, .2), P = Array.from({ length: 8 }, (_, i) => ({ x: X - i * 11 * k, y: Y + Math.sin(i * .9 - t * 3) * 6 * k })); rope(c, P, { color: '#ff9db0', w: 11 * k, edge: 3 * k, seed: 4 }); for (const s of [-1, 1]) eye(c, P[0].x + 1.5 * k, P[0].y - 3 * k + s * 3.4 * k, 3.1 * k, { x: 1, y: 0 }); } // a path with a front and a back
  c.fillStyle = '#4fae5b'; const many = Math.round(F.w / R / .36); for (let i = 0; i < many; i++) { const x = F.x + F.w * (i + .5 + hash(i, 4) * .4) / many, y = o.grass(x) - 8 * k, h = (9 + hash(i, 6) * 4) * k, s = Math.sin(t * 1.2 + i) * 2 * k; c.beginPath(); c.moveTo(x - 4 * k, y); c.quadraticCurveTo(x - 2 * k, y - h * .6, x + s - 3 * k, y - h); c.quadraticCurveTo(x + k, y - h * .5, x + 3 * k, y); c.fill(); }
}
