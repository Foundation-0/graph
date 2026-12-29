// What the sky down here is made of: the night, the sun, the moon, things with a thick and a thin end, and very long numbers.
import { TAU, clamp, hash, lerp } from '../util.js';
import { INK, blob, boil, smooth, text } from '../ink.js';
import { BONE, BRASS, COAL, LAPIS, ROSE, VERDIGRIS, burst, deepPal, gouge, relief } from './cut.js';

export const NIGHT = '#0b0f22', DUSK = '#131a38', HAZE = '#1d274f', STEEL = '#46528a'; // the ground, two shades for things far away, one for things less far
export const pal = deepPal(NIGHT, [BRASS, ROSE, '#5b7bff', VERDIGRIS, BONE], { shade: [DUSK, HAZE] });
export { BONE, BRASS, COAL, LAPIS, ROSE, VERDIGRIS };

// A fat line that need not be equally fat everywhere: necks, tails, tunnels. w: half widths, one for each point, or f 0..1 → half width.
export function tube(pts, w) {
  const n = pts.length, A = [], B = [], W = typeof w === 'function' ? i => w(i / (n - 1)) : i => w[i];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, x = -(b.y - a.y) / L * W(i), y = (b.x - a.x) / L * W(i), p = pts[i]; A.push({ x: p.x + x, y: p.y + y }); B.unshift({ x: p.x - x, y: p.y - y }); }
  return smooth([...A, ...B], true);
}
export const bend = (a, b, c, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const f = i / n, g = 1 - f, k = [g * g * g, 3 * g * g * f, 3 * g * f * f, f * f * f]; return { x: k[0] * a.x + k[1] * b.x + k[2] * c.x + k[3] * d.x, y: k[0] * a.y + k[1] * b.y + k[2] * c.y + k[3] * d.y }; });
// 48 213 009. Nobody can read a long number without a breath in it.
export const digits = n => n < 1e15 ? String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ' ') : 'a lot';
export function tag(c, str, x, y, s, { fill = COAL, line = BONE, color = BONE, lw = 3 } = {}) { const w = String(str).length * s * .31 + s * .5, h = s * .72, P = new Path2D(`M${x - w} ${y - h}H${x + w}L${x + w + h * .5} ${y}L${x + w} ${y + h}H${x - w}L${x - w - h * .5} ${y}Z`); relief(c, P, { fill, line, lw }); text(c, str, x, y + s * .05, s, { color, weight: 800 }); }

// The night, as an engraver would have done it with a compass and too much time: every star left its track.
export function night(c, F, t, { x = F.x + F.w * .5, y = F.y + F.h * .42, turn = .006, step = 25, hues = [DUSK, HAZE] } = {}) {
  const far = Math.max(Math.hypot(x - F.x, y - F.y), Math.hypot(F.x + F.w - x, y - F.y), Math.hypot(x - F.x, F.y + F.h - y), Math.hypot(F.x + F.w - x, F.y + F.h - y)), P = [new Path2D(), new Path2D()], amp = boil.amp; c.lineCap = 'butt';
  for (let r = step, k = 0; r < far; r += step * (1 + .12 * hash(k, 2)), k++) { const n = 2 + Math.floor(r / 90); for (let i = 0; i < n; i++) { const a = (i + hash(k, i) * .42) / n * TAU + t * turn, L = TAU / n * (.3 + .22 * (hash(k, i, 5) + 1)), w = 1.6 + (hash(k, i, 7) + 1) * 1.3, Q = P[(hash(k, i, 9) > .35) | 0], m = Math.max(3, Math.ceil(L * r / 60)); // an arc with two sharp ends
    for (const s of [1, -1]) for (let j = 0; j <= m; j++) { const f = s > 0 ? j / m : 1 - j / m, q = r + s * w * Math.sin(f * Math.PI), b = a + L * f; Q[j || s < 0 ? 'lineTo' : 'moveTo'](x + Math.cos(b) * q, y + Math.sin(b) * q); } } }
  P.forEach((p, i) => { c.fillStyle = hues[i]; c.fill(p); }); boil.amp = amp;
}
// A star is two cuts.
export const twinkle = (P, x, y, r, w = r * .16) => { gouge(P, x - r, y, x + r, y, w); gouge(P, x, y - r, x, y + r, w); };

const line = (c, d, w, col = COAL) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
// Heads: the sun. It is awake, and has been for some time.
export function sun(c, x, y, r, t, { rays = true, rot = t * .05, open = 1, face = true } = {}) {
  c.save(); c.translate(x, y); if (rays) { burst(c, 0, 0, r * 1.06, r * 1.42, 16, { color: BRASS, w: r * .1, rot, rough: 0 }); burst(c, 0, 0, r * 1.08, r * 1.3, 32, { color: BONE, w: r * .03, rot: rot + .1, rough: .2 }); }
  relief(c, blob(0, 0, r, { n: 40, seed: 3, amp: .006 }), { fill: BRASS, line: BONE, lw: r * .06 }); if (!face) return c.restore(); c.scale(r / 100, r / 100);
  const P = new Path2D(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; gouge(P, Math.cos(a) * 92, Math.sin(a) * 92, Math.cos(a) * (i % 2 ? 76 : 82), Math.sin(a) * (i % 2 ? 76 : 82), 2.6); } for (const k of [-1, 1]) for (let i = 0; i < 4; i++) gouge(P, k * (44 + i * 6), 20 + i * 7, k * (22 + i * 8), 36 + i * 7, 2); c.fillStyle = COAL; c.fill(P);
  for (const k of [-1, 1]) { line(c, `M${k * 12} -34Q${k * 34} -52 ${k * 56} -30`, 6); c.fillStyle = BONE; const E = new Path2D(`M${k * 12} -10Q${k * 32} ${-10 - 22 * open} ${k * 54} -10Q${k * 32} ${-10 + 14 * open} ${k * 12} -10Z`); c.fill(E); c.save(); c.clip(E); c.fillStyle = COAL; c.beginPath(); c.arc(k * 32 + Math.sin(t * .6) * 7, -12, 8.5, 0, TAU); c.fill(); c.restore(); c.strokeStyle = COAL; c.lineWidth = 4.5; c.stroke(E); }
  line(c, 'M4 -14Q12 14 6 22Q-2 27 -10 20', 5); line(c, 'M-28 44Q0 60 30 42', 6); line(c, 'M-15 56Q2 66 17 55', 3.5); c.restore();
}
// Tails: the moon, in profile, pretending not to look.
export function moon(c, x, y, r, t, { rays = true, face = true } = {}) {
  c.save(); c.translate(x, y); if (rays) burst(c, 0, 0, r * 1.09, r * 1.26, 40, { color: BONE, w: r * .025, rough: .4, seed: 5 });
  relief(c, blob(0, 0, r, { n: 40, seed: 5, amp: .006 }), { fill: BONE, line: BONE, lw: r * .06 }); if (!face) return c.restore(); c.scale(r / 100, r / 100);
  const D = new Path2D('M-28 -94A98 98 0 1 0 -28 94A110 110 0 0 0 14 44Q24 40 16 30Q26 26 14 16Q22 12 38 4Q22 -18 16 -34Q10 -66 -28 -94Z'); c.save(); const O = new Path2D(); O.arc(0, 0, 97, 0, TAU); c.clip(O); c.fillStyle = '#26356f'; c.fillRect(-100, -100, 200, 200); const S = new Path2D(); for (const [a, b, q] of [[62, -34, 9], [44, -66, 6], [72, 30, 7], [48, 62, 9], [30, 80, 5]]) twinkle(S, a, b, q + Math.sin(t * 2 + a) * 1.5); c.fillStyle = BONE; c.fill(S); c.fill(D); c.strokeStyle = COAL; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(D); c.restore();
  const H = new Path2D(); for (let i = 0; i < 9; i++) gouge(H, -84 + i * 4, 30 + i * 5.5, -50 + i * 5.5, 4 + i * 8.5, 2.2); c.fillStyle = COAL; c.fill(H); c.lineWidth = 4; line(c, 'M-24 -20Q-8 -34 8 -22', 5); const sh = (t * .5) % 4 < .16; line(c, sh ? 'M-16 -4Q-4 2 6 -4' : 'M-18 -4Q-4 -16 7 -5Q-4 4 -18 -4Z', 4); if (!sh) { c.fillStyle = COAL; c.beginPath(); c.arc(0, -5, 4.5, 0, TAU); c.fill(); } line(c, 'M13 31Q2 33 -6 28', 4.5); for (const [a, b, q] of [[-58, -34, 9], [-40, -58, 5], [-68, 0, 5]]) { c.strokeStyle = COAL; c.lineWidth = 3; c.beginPath(); c.arc(a, b, q, .4, 4.4); c.stroke(); }
  c.restore();
}
// A shell that goes in for ever: every turn is the last one, a bit smaller, so it can fall inwards all night and look the same. n: rooms in a turn. shrink: how much smaller a turn is.
export function shell(c, x, y, R, t, { n = 12, shrink = .5, a = BONE, b = COAL, line = BONE, lw = R * .03, z = t * 1.2, a0 = 1.7, turns = 5, dir = -1 } = {}) {
  const q = shrink ** (1 / n), r = w => R * q ** w, at = w => a0 + dir * w * TAU / n, f = z - Math.floor(z / 2) * 2, A = new Path2D(), B = new Path2D(), L = new Path2D(), p = w => [x + Math.cos(at(w + f)) * r(w), y + Math.sin(at(w + f)) * r(w)];
  for (let w = -f; w < n * turns; w++) { const lo = Math.max(0, w), hi = w + 1; if (hi <= 0) continue; const P = Math.round(w + f) % 2 ? B : A; [0, 1, 2, 3].forEach(k => P[k ? 'lineTo' : 'moveTo'](...p(lerp(lo, hi, k / 3)))); [3, 2, 1, 0].forEach(k => P.lineTo(...p(lerp(lo, hi, k / 3) + n))); P.closePath(); }
  for (let w = 0; w < n * turns; w += .5) L[w ? 'lineTo' : 'moveTo'](...p(w)); if (a) { c.fillStyle = a; c.fill(A); } if (b) { c.fillStyle = b; c.fill(B); } if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(L); }
}
export { INK };
