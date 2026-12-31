// Somebody who can put on five things, or leave them off. bits: 1 hat, 2 glasses, 4 shoes, 8 bow tie, 16 balloon.
import { TAU } from '../util.js';
import { INK, PAPER, blob, eye, print, rope } from '../ink.js';

export const THINGS = ['hat', 'glasses', 'shoes', 'bow tie', 'balloon'], COLOR = ['#ffd400', '#7fe7ff', '#ff7a3d', '#b7f06b', '#c9a5ff'];
export const thing = [
  (c, r) => { print(c, (() => { const P = new Path2D(); P.moveTo(-r * .46, -r * .82); P.lineTo(-r * .4, -r * 1.62); P.lineTo(r * .4, -r * 1.62); P.lineTo(r * .46, -r * .82); P.closePath(); return P; })(), { fill: COLOR[0], lw: r * .11, off: 0 }); print(c, blob(0, -r * .82, r * .74, { sy: .2, n: 16 }), { fill: COLOR[0], lw: r * .11, off: 0 }); },
  (c, r) => { c.lineCap = 'round'; for (const [w, col] of [[.3, INK], [.13, COLOR[1]]]) { c.strokeStyle = col; c.lineWidth = r * w; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * r * .36, -r * .12, r * .32, 0, TAU); c.stroke(); } } },
  (c, r) => { for (const q of [-1, 1]) print(c, blob(q * r * .36 + r * .1, r * 1.5, r * .36, { sy: .62, n: 14 }), { fill: COLOR[2], lw: r * .1, off: 0 }); },
  (c, r) => { const P = new Path2D(); P.moveTo(0, r * .7); P.lineTo(-r * .5, r * .42); P.lineTo(-r * .5, r * .98); P.lineTo(r * .5, r * .42); P.lineTo(r * .5, r * .98); P.closePath(); print(c, P, { fill: COLOR[3], lw: r * .1, off: 0 }); print(c, blob(0, r * .7, r * .13, { n: 8 }), { fill: COLOR[3], lw: r * .08, off: 0 }); },
  (c, r, t) => { const x = r * 1.25 + Math.sin(t * 1.3) * r * .1, y = -r * 1.5; c.strokeStyle = INK; c.lineWidth = r * .08; c.beginPath(); c.moveTo(r * .9, r * .3); c.quadraticCurveTo(r * 1.35, -r * .3, x, y + r * .4); c.stroke(); print(c, blob(x, y, r * .44, { shape: 'egg', rot: -TAU / 4, n: 16 }), { fill: COLOR[4], lw: r * .1, off: 0 }); },
];
export function dressed(c, x, y, r, bits, t, { color = PAPER, seed = 1, mood = 'calm', dir = 0, step = 0, walking = false } = {}) {
  const hop = walking ? Math.abs(Math.sin(step)) * r * .2 : 0; c.save(); c.translate(x, y - hop); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = r * .17; for (const q of [-1, 1]) { const s = walking ? Math.sin(step + (q > 0 ? Math.PI : 0)) * r * .2 : 0; c.beginPath(); c.moveTo(q * r * .34, r * .7); c.lineTo(q * r * .36 + s, r * 1.45 + hop); c.stroke(); }
  if (bits & 4) thing[2](c, r); if (bits & 16) thing[4](c, r, t + seed); print(c, blob(0, 0, r, { seed, n: 18 }), { fill: color, lw: r * .12, off: r * .08 }); const lid = mood === 'sleep' || (t * .7 + seed * 1.3) % 4.1 < .12 ? 1 : 0; for (const q of [-1, 1]) eye(c, q * r * .36, -r * .12, r * .23, { x: dir * .8, y: Math.sin(t + seed) * .3 }, lid);
  c.lineWidth = r * .1; c.strokeStyle = INK; c.beginPath(); mood === 'sad' ? c.arc(0, r * .55, r * .18, 1.1 * Math.PI, 1.9 * Math.PI) : c.arc(0, r * .22, r * .22, .15 * Math.PI, .85 * Math.PI); c.stroke(); for (const i of [1, 3, 0]) if (bits >> i & 1) { c.save(); thing[i](c, r); c.restore(); } c.restore();
}
