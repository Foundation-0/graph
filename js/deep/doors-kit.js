// What the rooms behind the doors have in common: two panels (a puzzle and its map), a light that says where you are, keyholes.
import { TAU, clamp, hash } from '../util.js';
import { boil } from '../ink.js';
import { BONE, BRASS, COAL, burst, gouge, relief } from './cut.js';

export const DEEPGREEN = '#0b1710', NIGHT = '#11231a', PINE = '#193326', MOSS = '#2c5040', FERN = '#5f8f77'; // the only greens: the dark, two shades of it, and two kinds of thin line
export const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };
// The puzzle and the map: side by side on a laptop, one above the other on a phone. f: the share of the first.
export function split(g, f = .5, { gap = 26, foot = 8 } = {}) {
  const W = g.hw * 2, H = g.hh * 2 - foot, x = -g.hw, y = -g.hh, box = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2, m: Math.min(w, h) / 2 });
  return g.tall ? [box(x, y, W, H * f - gap / 2), box(x, y + H * f + gap / 2, W, H * (1 - f) - gap / 2)] : [box(x, y, W * f - gap / 2, H), box(x + W * f + gap / 2, y, W * (1 - f) - gap / 2, H)];
}
// You are here. The same light in every room, so that in the last one it can be you.
export function light(c, x, y, r, t, { color = BRASS } = {}) {
  c.fillStyle = COAL; c.beginPath(); c.arc(x, y, r * 1.5, 0, TAU); c.fill(); burst(c, x, y, r * 1.25, r * 2.3, 14, { color, w: r * .26, rot: t * .5, seed: 6, rough: .3 });
  c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = COAL; c.beginPath(); c.arc(x, y, r * .36, 0, TAU); c.fill(); c.fillStyle = BONE; c.beginPath(); c.arc(x + r * .14, y - r * .14, r * .13, 0, TAU); c.fill();
}
export function keyhole(x, y, r) { const P = new Path2D(), a = Math.PI * .29; P.arc(x, y, r, Math.PI / 2 + a, Math.PI / 2 - a + TAU); P.lineTo(x + r * .92, y + r * 2.5); P.lineTo(x - r * .92, y + r * 2.5); P.closePath(); return P; }
// A sheet somebody cut by hand: nearly a rectangle.
export function sheet(x, y, w, h, { rough = 4, seed = 1, step = 70 } = {}) {
  const P = new Path2D(), pts = [], side = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y); pts.forEach(([a, b], i) => P[i ? 'lineTo' : 'moveTo'](a + hash(seed, i) * rough, b + hash(seed, i, 3) * rough)); P.closePath(); return P;
}
// Many short cuts in one go. L: [x0, y0, x1, y1, w, bend?]
export function cuts(c, L, color = BONE) { const P = new Path2D(); for (const l of L) gouge(P, ...l); c.fillStyle = color; c.fill(P); }
export const poly = (...p) => { const P = new Path2D(); for (let i = 0; i < p.length; i += 2) P[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); P.closePath(); return P; };
export const still = f => { const a = boil.amp; boil.amp = 0; f(); boil.amp = a; }; // scenery that must not tremble
export const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt));
export const inBox = (p, b, m = 0) => p.x > b.x - m && p.x < b.x + b.w + m && p.y > b.y - m && p.y < b.y + b.h + m;
export { TAU, clamp, relief };
