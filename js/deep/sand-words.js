// The five words of the desert, each a small thing that goes on for ever.
import { TAU, clamp, ease, hash, lerp } from '../util.js';
import { INK, blob, print, rope } from '../ink.js';
import { BLOOD, BRASS, COAL, VERDIGRIS } from './cut.js';
import { Floor, film, nothing } from './sand-maths.js';
import { grain, stamp } from './sand-props.js';
import { tiles } from './sand-floor.js';

const line = (c, a, b, i) => rope(c, [a, b], { color: '#fffdf6', w: 4.5, edge: 3, seed: i }), body = (c, p, r, fill, i) => print(c, blob(p.x, p.y, r, { n: 14, seed: i + 3 }), { fill, lw: 3.5, off: 1 });
const eye = (c, x, y, r, open) => { c.fillStyle = '#fffdf6'; c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y - r * 1.3 * open, x + r, y); c.quadraticCurveTo(x, y + r * 1.3 * open, x - r, y); c.fill(); c.stroke(); if (open > .3) { c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * .36, 0, TAU); c.fill(); } };
let reels, mill;
export const SMALL = Uint8Array.from('333333333 232333232 222313222 323323323 322222223 222121222 322222223 232323232 333333333'.replace(/ /g, ''), Number); // must burn, or it would not come back
export const WORDS = [
  { id: 'avalanche', say: 'one grain too many, and everybody moves.', ground: BRASS, mini(c, t) { // down a stair of dots, wider and wider
    const q = t % 3.4, rows = [[[0, -44]], [[-24, -8], [24, -8]], [[-48, 28], [0, 28], [48, 28]]].map(L => L.map(([x, y]) => ({ x, y }))); rows.forEach((L, j) => { if (j) L.forEach((p, i) => { for (const k of [i - 1, i]) if (rows[j - 1][k]) line(c, rows[j - 1][k], p, i + j); }); });
    rows.forEach((L, j) => L.forEach((p, i) => { const on = q > .7 + j * .5 && q < 3; body(c, { x: p.x, y: p.y - (on ? Math.max(0, Math.sin((q - .7 - j * .5) * 7)) * 7 * Math.exp(-(q - .7 - j * .5) * 2) : 0) }, 14, on ? BLOOD : VERDIGRIS, i + j * 3); eye(c, p.x, p.y, 8, on ? 1 : .15); }));
    if (q < .7) grain(c, 0, lerp(-92, -60, (q / .7) ** 2), 9); for (let j = 0; j < 3; j++) { const f = (q - .75 - j * .5) / .45; if (f <= 0 || f >= 1) continue; for (const [i, p] of rows[j].entries()) for (const k of [0, 1]) { const b = rows[j + 1]?.[i + k] ?? { x: p.x + (k * 2 - 1) * 22, y: 76 }; grain(c, lerp(p.x, b.x, f), lerp(p.y, b.y, f) - Math.sin(f * Math.PI) * 6, 7); } } } },
  { id: 'abelian', say: 'in whatever order you do it: it ends the same.', ground: VERDIGRIS, mini(c, t) { // the lower story keeps changing its order; the last stone never changes
    const k = Math.floor(t / 1.7), f = ease.inOut(clamp((t % 1.7) * 1.8)), at = m => [0, 1, 2, 3].sort((a, b) => hash(a, m, 5) - hash(b, m, 5)), A = at(k - 1), B = at(k); for (const y of [-30, 24]) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-68, y); c.lineTo(48, y); c.stroke(); }
    for (let v = 0; v < 4; v++) { const a = A.indexOf(v), b = B.indexOf(v); stamp(c, v, -56 + v * 29, -30, 12); stamp(c, v, -56 + lerp(a, b, f) * 29, 24 + Math.sin(f * Math.PI) * (b > a ? 26 : b < a ? -14 : 0), 12); } for (const y of [-30, 24]) { body(c, { x: 60, y }, 11, '#fffdf6', 2); grain(c, 60, y, 8); } } },
  { id: 'firing', word: 'chip-firing', say: 'full? give one to everybody you know.', ground: BLOOD, mini(c, t) {
    const q = t % 3.2, N = [0, 1, 2, 3].map(i => ({ x: Math.cos(i * TAU / 4 + .5) * 54, y: Math.sin(i * TAU / 4 + .5) * 48 })), O = { x: 0, y: 0 }, f = ease.inOut(clamp((q - 2) / .6)), k = Math.min(4, Math.floor(q / .5) + 1); N.forEach((p, i) => line(c, O, p, i)); N.forEach((p, i) => { body(c, p, 12, VERDIGRIS, i); eye(c, p.x, p.y, 7, f > .9 ? 1 : .1); }); body(c, O, 20 + (k > 3 && q < 2 ? Math.sin(t * 40) * 1.2 : 0), q > 1.5 && q < 2.1 ? BLOOD : BRASS, 9); eye(c, 0, 0, 12, q > 2.05 ? .1 : k / 4);
    if (q < 2.75) for (let i = 0; i < k; i++) { const a = N[i], d = lerp(.52, .84, f); grain(c, a.x * d, a.y * d, 7.5); } } },
  { id: 'identity', say: 'a zero, with hundreds of grains in it.', ground: '#e98a4b', mini(c, t) { // a small crab, buried and found again
    if (!reels) { const n = 9; reels = { n, F: film(n, SMALL, nothing(n)).frames }; } const { n, F } = reels, q = t % 5, m = clamp((q - 1.2) / 2.8), A = F[Math.min(F.length - 1, Math.floor(m * m * (3 - 2 * m) * F.length))], s = 12.4; c.fillStyle = INK; c.fillRect(-n * s / 2 - 5, -n * s / 2 - 5, n * s + 10, n * s + 10); tiles(c, q < 1.2 ? F.at(-1) : A, n, -n * s / 2, -n * s / 2, s, { gap: .8, pips: false }); } },
  { id: 'sandpile', say: 'one rule, repeated. nobody drew the rest.', ground: COAL, mini(c, t) { // grows until it fills the sheet, then again
    const n = 57, q = t % 9; if (!mill || q < mill.q) { mill = { F: new Floor(n), n: 0, q, c: mill?.c ?? document.createElement('canvas') }; mill.c.width = mill.c.height = n; } mill.q = q; const want = Math.floor(4600 * clamp(q / 7) ** 1.7), M = mill; if (want > M.n) { M.F.pour(28, 28, want - M.n); M.n = want; for (let i = 0; i < 60 && M.F.sweep(); i++); const x = M.c.getContext('2d'), T = M.F.tiles(); x.clearRect(0, 0, n, n); for (let v = 1; v < 5; v++) { x.fillStyle = [0, '#e6d9b4', VERDIGRIS, BRASS, BLOOD][v]; for (let i = 0; i < T.length; i++) if (Math.min(4, T[i]) === v) x.fillRect(i % n, Math.floor(i / n), 1, 1); } x.fillStyle = INK; for (let i = 0; i < T.length; i++) if (!T[i] && M.n > 30 && Math.hypot(i % n - 28, Math.floor(i / n) - 28) < Math.sqrt(M.n / 6.9)) x.fillRect(i % n, Math.floor(i / n), 1, 1); }
    c.imageSmoothingEnabled = false; c.drawImage(M.c, -74, -74, 148, 148); } },
];
