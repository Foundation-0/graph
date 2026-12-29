// A net of strings that cannot stretch. Knots and beads are particles; every string is a chain of short rigid links.
// A chain of links settles slowly, so each particle also obeys what the links imply anyway: nobody can be further from a
// fixed knot than the shortest string route to it. Nothing here chooses a path. The path is simply what goes straight.
import { dijkstra } from '../graph.js';

const STEP = 1 / 60;
export class Net {
  // knots: [{x, y}], edges: [a, b, beads, side the spare length bows to], unit: length of one bead
  constructor(knots, edges, unit) {
    this.unit = unit; this.edges = edges; this.left = 0; this.nail = this.held = -1; this.t = 0;
    this.K = knots.map(k => ({ x: k.x, y: k.y, ox: k.x, oy: k.y, hx: k.x, hy: k.y }));
    this.R = edges.map(([a, b, w, side = 1]) => { // two links per bead; the spare length starts as a wave
      const A = this.K[a], B = this.K[b], n = w * 2, d = Math.hypot(B.x - A.x, B.y - A.y), len = w * unit, amp = Math.sqrt(Math.max(0, len * len - d * d)) / Math.PI * 1.15 * side, nx = -(B.y - A.y) / d, ny = (B.x - A.x) / d;
      const P = Array.from({ length: n + 1 }, (_, k) => { if (!k) return A; if (k === n) return B; const f = k / n, s = Math.sin(f * Math.PI) * amp, x = A.x + (B.x - A.x) * f + nx * s, y = A.y + (B.y - A.y) * f + ny * s; return { x, y, ox: x, oy: y }; });
      return { a, b, w, P, seg: unit / 2, len };
    });
    this.free = [...this.K, ...this.R.flatMap(r => r.P.slice(1, -1))];
  }
  from(i) { return dijkstra({ n: this.K.length, edges: this.edges }, i).dist; }
  // How far each particle can be from knot i, in units, by string.
  reach(i) { const D = this.from(i).map(d => d * this.unit), m = new Map(this.K.map((k, j) => [k, D[j]])); for (const r of this.R) r.P.forEach((p, k) => { if (k && k < r.P.length - 1) m.set(p, Math.min(D[r.a] + k * r.seg, D[r.b] + r.len - k * r.seg)); }); return this.free.map(p => m.get(p)); }
  grab(which, i) { if (this[which] === i) return; this[which] = i; this[which + 'Reach'] = i < 0 ? null : this.reach(i); this[which + 'Dist'] = i < 0 ? null : this.from(i); }
  // How straight a string is pulled: 1 is dead straight.
  tight(r) { const A = this.K[r.a], B = this.K[r.b]; return Math.hypot(A.x - B.x, A.y - B.y) / r.len; }
  update(dt, nailAt, heldAt) { this.left = Math.min(.1, this.left + dt); while (this.left > 0) { this.left -= STEP; this.step(nailAt, heldAt); } }
  step(nailAt, heldAt) {
    const { K, R, free } = this, N = K[this.nail], H = K[this.held]; this.t += STEP;
    free.forEach((p, i) => { // water: thick, with a slow current so that slack strings keep breathing
      const vx = (p.x - p.ox) * .93, vy = (p.y - p.oy) * .93; p.ox = p.x; p.oy = p.y;
      p.x += vx + Math.sin(this.t * .7 + p.y * .011 + i) * .035; p.y += vy + Math.cos(this.t * .6 + p.x * .013 + i) * .035;
    });
    if (N && H && heldAt) { const dx = H.x - N.x, dy = H.y - N.y, L = Math.hypot(dx, dy) || 1; if (L > 200) for (const k of K) { const s = ((k.x - N.x) * -dy + (k.y - N.y) * dx) / L; if (Math.abs(s) < 190) { const f = Math.sign(s) * .3; k.x += -dy / L * f; k.y += dx / L * f; } } } // the pull squeezes water out sideways, and the net opens like an eye
    const pin = () => { // the two hands are where they are; the held one no further than its strings allow
      if (N) { const d = Math.hypot(nailAt.x - N.ox, nailAt.y - N.oy) || 1, f = Math.min(1, 16 / d); N.x = N.ox + (nailAt.x - N.ox) * f; N.y = N.oy + (nailAt.y - N.oy) * f; }
      if (H && heldAt) { let { x, y } = heldAt; if (N && N !== H) { const m = this.nailDist[this.held] * this.unit, d = Math.hypot(x - N.x, y - N.y); if (d > m) { x = N.x + (x - N.x) * m / d; y = N.y + (y - N.y) * m / d; } } const d = Math.hypot(x - H.ox, y - H.oy) || 1, f = Math.min(1, 34 / d); H.x = H.ox + (x - H.ox) * f; H.y = H.oy + (y - H.oy) * f; if (N && N !== H) { const m = this.nailDist[this.held] * this.unit, q = Math.hypot(H.x - N.x, H.y - N.y); if (q > m) { H.x = N.x + (H.x - N.x) * m / q; H.y = N.y + (H.y - N.y) * m / q; } } }
    };
    pin(); const px = N?.x, py = N?.y, qx = H?.x, qy = H?.y;
    const leash = (C, reach) => { if (!C) return; for (let i = 0; i < free.length; i++) { const p = free[i], m = reach[i]; if (p === C) continue; const dx = p.x - C.x, dy = p.y - C.y, d = Math.hypot(dx, dy); if (d > m) { p.x = C.x + dx * m / d; p.y = C.y + dy * m / d; } } };
    for (let it = 0; it < 16; it++) {
      for (const { P, seg } of R) {
        const n = P.length - 1;
        for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, wa = i ? 1 : .3, wb = i + 1 < n ? 1 : .3, k = (d - seg) / d / (wa + wb); a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; }
        if (it % 4 === 0) for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, want = seg * 1.62; if (d < want) { const k = (d - want) / d * .12, wa = i > 1 ? 1 : .1, wb = i + 1 < n ? 1 : .1; a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; } } // strings dislike kinks
      }
      if (it % 4 === 0) for (const r of R) { const a = K[r.a], b = K[r.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01; if (d > r.len * .8) { const k = (d - r.len * .8) / d * .05; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; } } // nobody stays straight unless somebody pulls
      if (it % 4 === 0) for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], b = K[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01; if (d < 112) { const k = (d - 112) / d * .3; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; } }
      if (N) { N.x = px; N.y = py; } if (H) { H.x = qx; H.y = qy; }
      if (N) leash(N, this.nailReach); if (H && heldAt) leash(H, this.heldReach);
    }
  }
}
