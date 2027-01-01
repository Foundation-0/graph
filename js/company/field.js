// Where one plays with the small ones: dots to stand on, lines to go along, and an animal that does what it does. The dots have no faces here, or nobody would see who the animal is.
import { dist, lerp } from '../util.js';
import { INK, PAPER, blob, print, text } from '../ink.js';
import { PETS } from '../pets.js';
export { NUMBER } from '../garden/stars-maths.js';

export const centre = id => { const b = document.getElementById(id).getBoundingClientRect(); return { clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }; };
// G: {n, edges, pos}, drawn for a wide screen. On a tall one it is laid on its side.
export function lay(g, S, G, { node = () => ({}), edge = () => ({}) } = {}) {
  const N = G.pos.map(([u, v], i) => { const spot = () => g.tall ? g.place(v, u) : g.place(u, v), p = spot(); return S.node({ ...p, spot, sx: p.x, sy: p.y, i, r: 36, fixed: true, note: i, seed: i * 7 + 3, ...node(i) }); });
  G.edges.forEach(([a, b], i) => S.edge(N[a], N[b], { i, curve: G.bend?.[i] ?? 0, ...edge(i) })); return N;
}

// An animal on a net. It is always on a dot, or on the way to one. goal: where it will be once it has done everything it was told.
export class Beast {
  constructor(S, id, at, { r = 34, speed = 460, dx = 0 } = {}) { Object.assign(this, { S, id, at, r, speed, dx, x: at.x, y: at.y, face: 1, mood: 'calm', queue: [], leg: null, hop: 0 }); }
  get goal() { return this.queue.at(-1)?.to ?? this.leg?.to ?? this.at; }
  get busy() { return !!this.leg || this.queue.length > 0; }
  // way: dots, the first one is where it is. lines: which lines, if that matters. step(dot, line, k) at every dot, end() at the last one.
  go(way, { lines, step, end } = {}) { if (way.length < 2) return void end?.(); way.slice(1).forEach((to, k) => { const from = way[k], e = lines?.[k] ?? this.S.between(from, to)[0]; this.queue.push({ from, to, e, f: 0, done: () => { step?.(to, e, k + 1); if (k === way.length - 2) end?.(); } }); }); }
  halt() { this.queue = []; this.leg = null; this.x = this.at.x; this.y = this.at.y; }
  update(dt) {
    this.hop = Math.max(0, this.hop - dt); if (!this.leg && this.queue.length) { const L = this.leg = this.queue.shift(); L.P = this.S.pts(L.e); if (L.from === L.e.b) L.P.reverse(); L.len = L.P.reduce((s, p, i) => i ? s + dist(p, L.P[i - 1]) : 0, 0); }
    const L = this.leg; if (!L) { this.x += (this.at.x + this.dx - this.x) * Math.min(1, dt * 14); this.y += (this.at.y - this.y) * Math.min(1, dt * 14); return; }
    L.f = Math.min(1, L.f + dt * this.speed / Math.max(60, L.len)); const q = L.f * 12, i = Math.min(11, Math.floor(q)), x = lerp(L.P[i].x, L.P[i + 1].x, q - i); if (Math.abs(x - this.x) > .4) this.face = x > this.x ? 1 : -1; this.x = x; this.y = lerp(L.P[i].y, L.P[i + 1].y, q - i);
    if (L.f >= 1) { this.at = L.to; this.leg = null; L.done(); }
  }
  draw(c, t) { const y = this.y - this.r * .8 - Math.sin(this.hop / .5 * Math.PI) * 26; c.save(); c.translate(this.x, y); PETS[this.id](c, this.r, t, { face: this.face, mood: this.mood, walking: !!this.leg }); c.restore(); }
  // What it has counted, over its head
  says(c, str, { size = 34, color = INK } = {}) { text(c, str, this.x, this.y - this.r * 2.5, size, { color, weight: 800, outline: PAPER }); }
}
// A number that rises and is gone
export const puff = (S, x, y, str, color = INK) => S.fx.push({ t: 0, life: .9, draw: (c, q) => { c.globalAlpha = 1 - q * q; text(c, str, x, y - 46 * q, 40, { color, weight: 800, outline: PAPER }); } });
export const bread = (c, x, y, k = 1, seed = 1) => { c.save(); c.translate(x, y); c.scale(k, k); print(c, blob(0, 0, 17, { shape: 'egg', sx: 1.15, sy: .8, seed, rot: seed, n: 14 }), { fill: '#e7a95a', lw: 3.5, off: 2 }); print(c, blob(-1, -1, 9, { shape: 'egg', seed: seed + 3, rot: seed, n: 12 }), { fill: '#fff0cf', line: null, off: 0 }); c.restore(); };
// Where distances count: the same shape on every screen, only larger or smaller, and laid on its side on a tall one. P: [-1.5..1.5, -1..1]
export function field(g, S, P, { node = () => ({}), dy = 0, room = 70 } = {}) {
  return P.map(([u, v], i) => { const spot = () => { const k = g.tall ? Math.min((g.hh - room) / 1.5, g.hw - 50) : Math.min((g.hw - 50) / 1.5, g.hh - room); return g.tall ? { x: v * k, y: u * k + dy } : { x: u * k, y: v * k + dy }; }, p = spot(); return S.node({ ...p, spot, sx: p.x, sy: p.y, i, r: 34, fixed: true, note: i, seed: i * 7 + 3, ...node(i) }); });
}
// A bar that gets shorter or longer. f: how full, 1 is where the mark is
export function bar(c, x, y, w, f, { color = '#ffd400', over = '#ff5136', h = 26, mark = true } = {}) {
  const R = new Path2D(); R.roundRect(x, y - h / 2, w, h, h / 2); print(c, R, { fill: '#fffdf6', lw: 4, off: 4 }); const W = (a, b, col) => { if (b <= a) return; const P = new Path2D(); P.roundRect(x + 5 + a, y - h / 2 + 5, b - a, h - 10, (h - 10) / 2); c.fillStyle = col; c.fill(P); }; const one = mark ? (w - 10) / 1.5 : w - 10, q = Math.min(w - 10, one * f); W(0, q, f > 1.0005 && mark ? over : color); if (mark) { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 5 + one, y - h * .8); c.lineTo(x + 5 + one, y + h * .8); c.stroke(); }
}
