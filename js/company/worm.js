// How the long one is drawn and how it moves: a body along the lines, with one bead on every dot it lies on.
import { lerp } from '../util.js';
import { INK, PAPER, blob, print } from '../ink.js';
import { critter } from '../critter.js';

const SKIN = ['#86d63f', '#ffd400'];
export class Worm {
  constructor(N, L) { this.N = N; this.L = [...L]; this.old = null; this.lag = 0; this.mood = 'calm'; this.spin = 0; }
  get head() { return this.L.at(-1); } get tail() { return this.L[0]; } get n() { return this.L.length; }
  // M: how it lies after one step. Whatever it left is remembered for a moment, so that it can be seen to slide.
  slide(M) { this.old = M.length > this.L.length ? undefined : this.L[0]; this.L = M; this.lag = 1; }
  update(dt) { this.lag = Math.max(0, this.lag - dt * 7); if (this.spin) { this.spin += dt; if (!this.lag) this.slide([...this.L.slice(1), this.L[0]]); } }
  at(f) { const T = this.old === undefined || this.old === null ? this.L : [this.old, ...this.L], k = Math.max(0, Math.min(T.length - 1, f)), i = Math.min(T.length - 2, Math.floor(k)); if (T.length < 2) return this.N[T[0]]; const a = this.N[T[i]], b = this.N[T[i + 1]]; return { x: lerp(a.x, b.x, k - i), y: lerp(a.y, b.y, k - i) }; }
  get beads() { const n = this.n, grown = this.old === undefined; return Array.from({ length: n }, (_, i) => this.at(this.old === null ? i : grown ? i === n - 1 ? i - this.lag : i : i + 1 - this.lag)); }
  draw(c, t, { r = 25, look, closed = false } = {}) {
    const B = this.beads, w = i => Math.sin(t * 3 - i * 1.2) * 1.6, line = (W, col) => { c.strokeStyle = col; c.lineWidth = W; c.lineCap = c.lineJoin = 'round'; c.beginPath(); B.forEach((p, i) => { const q = this.old !== null && i && this.lag && this.old !== undefined ? this.at(i) : null; /* round the corner, not across it */ if (q) c.lineTo(q.x, q.y); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); if (closed) c.closePath(); c.stroke(); };
    line(r * 1.5 + 14, PAPER); line(r * 1.5, INK); line(r * 1.5 - 9, SKIN[0]); B.forEach((p, i) => { if (i < B.length - 1) print(c, blob(p.x, p.y + w(i), r * .92, { seed: i + 3, n: 14 }), { fill: SKIN[i % 2], lw: 4, off: 0 }); });
    const h = B.at(-1), q = B.at(-2) ?? { x: h.x - 1, y: h.y }, d = h.x >= q.x ? 1 : -1; for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(h.x + s * r * .4, h.y - r * .8); c.quadraticCurveTo(h.x + s * r * .5, h.y - r * 1.6, h.x + s * r * .9 + Math.sin(t * 2 + s) * 2, h.y - r * 1.75); c.stroke(); print(c, blob(h.x + s * r * .9 + Math.sin(t * 2 + s) * 2, h.y - r * 1.8, 5, { n: 8 }), { fill: '#ff4f9a', lw: 2.5, off: 0 }); }
    critter(c, { x: h.x, y: h.y, r: r * 1.14, color: SKIN[(this.n - 1) % 2], seed: 2, shape: 'dot', mood: this.mood, face: d }, t, { look });
  }
}
export const leaf = (c, x, y, k = 1, a = 0, lit = true) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); const P = new Path2D('M0 16C-20 4-16-16 0-26C16-16 20 4 0 16Z'); c.lineJoin = 'round'; print(c, P, { fill: lit ? '#57bf6d' : '#b9d6b4', lw: 3.5, off: 2 }); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 22); c.lineTo(0, -12); c.stroke(); c.restore(); };
