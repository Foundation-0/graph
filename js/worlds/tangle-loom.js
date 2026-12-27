// Freehand lines that refuse to cross, on a flat sheet or on a doughnut (a sheet whose left meets its right and whose top meets its bottom).
// Everything lives in sheet coordinates, so drawings survive a resize. On a doughnut a line is stored unrolled: it may wander past the edge (x = 1.2 means .2, once around).
import { clamp, rng } from '../util.js';

export class Loom {
  // dots: [{q: {x, y}, side: 0|1, r}]. unit(): how many screen units one sheet unit is, {x, y}. box(): limits of a flat sheet.
  // on: done(line) · block(what, point) · park(pen) · tap(dot) · erase(line) · step(pen)
  constructor({ dots, torus = false, unit, box, on = {}, stride = 7 }) { Object.assign(this, { dots, torus, unit, box, on, stride }); this.lines = []; this.pen = null; this.press = null; }
  R(d) { return d.r * .96; }
  // Lines run a little way into their own dots, to r. Nobody else comes that close, so from there on they are spokes, and spokes never cross.
  r(d) { return this.R(d) * .88; }
  // Which copy of b is nearest to a?
  shift(a, b) { return this.torus ? { x: Math.round(a.x - b.x), y: Math.round(a.y - b.y) } : { x: 0, y: 0 }; }
  near(a, b) { const k = this.shift(a, b); return { x: b.x + k.x, y: b.y + k.y }; }
  far(a, b) { const u = this.unit(); return Math.hypot((a.x - b.x) * u.x, (a.y - b.y) * u.y); }
  gap(a, b) { return this.far(a, this.near(a, b)); }
  linked(a, b) { return this.lines.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)); }
  can(a, b) { return a !== b && a.side !== b.side && !this.linked(a, b); }
  missing() { const o = []; for (const a of this.dots) if (!a.side) for (const b of this.dots) if (this.can(a, b)) o.push([a, b]); return o; }
  whole(l) { return [l.A, ...l.q, l.B]; }
  // First line met by the little step p→q.
  hit(p, q, skip) { for (const l of this.lines) if (l !== skip) { const i = this.meets(p, q, l.q); if (i) return { line: l, ...i }; } return null; }
  meets(p, q, C, from = 0, to = C.length - 1) {
    const rx = q.x - p.x, ry = q.y - p.y, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, T = this.torus;
    for (let i = from; i < to; i++) {
      const a = C[i], b = C[i + 1], kx = T ? Math.round(mx - (a.x + b.x) / 2) : 0, ky = T ? Math.round(my - (a.y + b.y) / 2) : 0, sx = b.x - a.x, sy = b.y - a.y, den = rx * sy - ry * sx; if (!den) continue;
      const wx = a.x + kx - p.x, wy = a.y + ky - p.y, t = (wx * sy - wy * sx) / den, u = (wx * ry - wy * rx) / den; if (t > -1e-7 && t < 1.0000001 && u > -1e-7 && u < 1.0000001) return { i, t, x: p.x + rx * t, y: p.y + ry * t, kx, ky };
    } return null;
  }
  dotAt(p, extra = 0, skip) { for (const d of this.dots) if (d !== skip && this.gap(p, d.q) < this.R(d) + extra) return d; return null; }
  // ── the pen: a ball of yarn that unwinds behind the finger
  start(d, finger) { const k = this.shift(d.q, finger); this.pen = { from: d, A: { ...d.q }, at: { ...d.q }, q: [], off: k, held: true, strain: 0, stuck: null }; return this.pen; }
  grab(finger) { const P = this.pen; P.held = true; P.off = this.shift(P.at, finger); }
  legal(p, n) { const P = this.pen, h = this.hit(p, n) ?? (!P.q.length && this.far(n, P.A) > this.R(P.from) ? this.hit(this.rim(P.from, P.A, n), n) : null); if (h) return h; const d = this.dotAt(n, 0, P.from); if (d) return { dot: d, x: d.q.x, y: d.q.y }; if (this.torus && this.gap(n, P.from.q) < this.R(P.from) && this.far(n, P.A) > this.R(P.from)) return { dot: P.from, x: n.x, y: n.y }; return null; }
  // Roll towards the finger. Walls stop the ball; it slides along them as long as that brings it closer.
  roll(finger) {
    const P = this.pen, u = this.unit(); let wall = null, n = 0; if (!P) return;
    for (; n < 160; n++) {
      const T = { x: finger.x + P.off.x, y: finger.y + P.off.y }; if (this.box) { const B = this.box(); T.x = clamp(T.x, B.x0, B.x1); T.y = clamp(T.y, B.y0, B.y1); }
      const dx = (T.x - P.at.x) * u.x, dy = (T.y - P.at.y) * u.y, D = Math.hypot(dx, dy); if (D < .5) break;
      const s = Math.min(this.stride, D); let moved = false;
      for (const a of [0, .45, -.45, .9, -.9, 1.3, -1.3]) {
        const c = Math.cos(a), z = Math.sin(a), q = { x: P.at.x + (dx * c - dy * z) / D * s / u.x, y: P.at.y + (dx * z + dy * c) / D * s / u.y }; if (a && this.far(q, T) > D - s * .12) continue;
        const h = this.legal(P.at, q);
        if (h) { if (h.dot && this.can(P.from, h.dot)) { const z = this.door(P.at, q, h.dot); if (!this.hit(P.at, z)) { this.push(z); return this.finish(h.dot); } } if (!a) wall = h; continue; }
        this.push(q); moved = true; break;
      }
      if (!moved) break;
    }
    const T = { x: finger.x + P.off.x, y: finger.y + P.off.y }, left = this.far(P.at, T); this.on.step?.(P, n);
    if (wall && left > 24) { P.strain = left; if (!P.stuck || P.stuck.line !== wall.line || P.stuck.dot !== wall.dot) { P.stuck = wall; this.on.block?.(wall, P); } } else { P.strain = 0; if (left < 12) P.stuck = null; }
  }
  push(n) {
    const P = this.pen, Q = P.q; if (this.far(n, P.A) <= this.R(P.from)) { P.q = []; P.at = n; return; }
    if (!Q.length) Q.push(this.rim(P.from, P.A, n));
    const self = Q.length > 4 && this.meets(P.at, n, Q, 0, Q.length - 4); // crossing yourself: the loop falls out
    if (self) { Q.length = self.i + 1; const c = { x: self.x - self.kx, y: self.y - self.ky }; P.off.x -= self.kx; P.off.y -= self.ky; Q.push(c); P.at = c; return; }
    const L = Q.length; if (L > 1 && this.far(Q[L - 2], n) < this.stride * .9 && !this.hit(Q[L - 2], n)) Q[L - 1] = n; else Q.push(n); P.at = n;
  }
  // Finger up. Close to somewhere useful? Then help. Otherwise the ball waits where it was dropped.
  drop(reach = 50) {
    const P = this.pen; if (!P) return; P.held = false; P.strain = 0; P.stuck = null; if (!P.q.length) { this.pen = null; return this.on.tap?.(P.from); }
    const near = this.dots.filter(d => this.can(P.from, d)).map(d => ({ d, g: this.gap(P.at, d.q) - this.R(d) })).filter(o => o.g < reach).sort((a, b) => a.g - b.g);
    for (const { d } of near) { const keep = [P.at, P.q.slice()], c = this.near(P.at, d.q), N = Math.ceil(this.far(P.at, c) / this.stride); let ok = true; for (let i = 1; i <= N && ok; i++) { const q = { x: keep[0].x + (c.x - keep[0].x) * i / N, y: keep[0].y + (c.y - keep[0].y) * i / N }; const h = this.legal(P.at, q); if (h?.dot === d) { const z = this.door(P.at, q, d); if (this.hit(P.at, z)) { ok = false; break; } this.push(z); return this.finish(d); } if (h) ok = false; else this.push(q); } P.at = keep[0]; P.q = keep[1]; }
    this.on.park?.(P);
  }
  finish(d) {
    const P = this.pen, B = this.near(P.at, d.q); this.pen = null; if (P.q.length < 2) P.q.unshift(this.rim(P.from, P.A, P.at));
    const l = this.add(P.from, d, P.A, P.q, B); this.on.done?.(l); return l;
  }
  add(a, b, A, q, B) { const l = { a, b, A, B, q, raw: null }; this.relax(l); this.lines.push(l); return l; }
  erase(l) { const i = this.lines.indexOf(l); if (i >= 0) { this.lines.splice(i, 1); this.on.erase?.(l); } }
  // Where the line from a dot's middle C towards z leaves the dot.
  rim(d, C, z) { const f = this.r(d) / (this.far(C, z) || 1); return { x: C.x + (z.x - C.x) * f, y: C.y + (z.y - C.y) * f }; }
  // Where the way from p into a dot ends.
  door(p, q, d) { const c = this.near(q, d.q); if (this.gap(q, d.q) > this.r(d)) q = this.rim(d, c, q); let a = 0, b = 1; const at = f => ({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (this.gap(at(m), d.q) < this.r(d)) b = m; else a = m; } return at(b); }
  // After a resize the dots cover a different part of the sheet: close the gap between line and dot.
  mend() { for (const l of this.lines) { const Q = l.q; for (const [C, d, i, j, cut] of [[l.A, l.a, 0, 1, 'shift'], [l.B, l.b, -1, -2, 'pop']]) { while (Q.length > 2 && this.far(C, Q.at(j)) < this.r(d)) Q[cut](); if (Q.length > 1 && this.far(C, Q.at(i)) < this.r(d) && this.far(C, Q.at(j)) >= this.r(d)) Q.splice(i, 1, this.door(Q.at(j), Q.at(i), d)); }
    if (this.far(l.A, l.q[0]) > this.r(l.a)) l.q.unshift(this.rim(l.a, l.A, l.q[0])); if (this.far(l.B, l.q.at(-1)) > this.r(l.b)) l.q.push(this.rim(l.b, l.B, l.q.at(-1))); }
    // a line that now runs through somebody else finds itself a new way
    const lost = this.lines.filter(l => this.dots.some(d => (d === l.a || d === l.b ? l.q.slice(3, -3) : l.q).some(q => this.gap(q, d.q) < this.R(d) * .97))); this.lines = this.lines.filter(l => !lost.includes(l));
    for (const l of lost) { const w = this.route(l.a, l.b); if (w) { Object.assign(l, { A: w.A, B: w.B, q: w.q }); this.relax(l); this.lines.push(l); } }
  }
  // Iron the wobbles out and keep a little distance, never touching anything.
  relax(l, rounds = 14) {
    const u = this.unit(), D = this.dots; let Q = this.even(l.q); const clear = (p, own) => D.every(d => this.gap(p, d.q) >= this.R(d) + (own.includes(d) ? 0 : 5));
    for (let k = 0; k < rounds; k++) for (let i = 1; i < Q.length - 1; i++) {
      const a = Q[i - 1], p = Q[i], b = Q[i + 1], n = { x: p.x * .4 + (a.x + b.x) * .3, y: p.y * .4 + (a.y + b.y) * .3 }; let m = 15, fx = 0, fy = 0;
      if (k % 2) { for (const o of this.lines) for (let j = 0; j < o.q.length; j += 2) { const w = this.near(n, o.q[j]), gx = (n.x - w.x) * u.x, gy = (n.y - w.y) * u.y, g = Math.hypot(gx, gy); if (g < m && g > .01) { m = g; fx = gx / g; fy = gy / g; } } n.x += fx * (15 - m) * .3 / u.x; n.y += fy * (15 - m) * .3 / u.y; }
      if (!this.hit(a, n) && !this.hit(n, b) && clear(n, i < 4 || i > Q.length - 5 ? [l.a, l.b] : [])) Q[i] = n;
    } l.q = Q;
  }
  // Same curve, evenly spaced points. Corners it would cut into a neighbour are left alone.
  even(Q) { const out = [Q[0]], step = this.stride * 1.5; for (let i = 1; i < Q.length - 1; i++) { const a = out[out.length - 1]; if (this.far(a, Q[i]) >= step || this.hit(a, Q[i + 1])) { if (this.far(a, Q[i]) > step * 2.5) { const n = Math.ceil(this.far(a, Q[i]) / step); for (let k = 1; k < n; k++) out.push({ x: a.x + (Q[i].x - a.x) * k / n, y: a.y + (Q[i].y - a.y) * k / n }); } out.push(Q[i]); } } out.push(Q[Q.length - 1]); return out; }
  lineAt(p, slop) { const u = this.unit(); let best = null, m = slop; for (const l of this.lines) for (const q of l.q) { const w = this.near(p, q), g = Math.hypot((p.x - w.x) * u.x, (p.y - w.y) * u.y); if (g < m) { m = g; best = l; } } return best; }

  // ── finding a way: for the hint, for the keyboard, and to be sure that the puzzle can be done
  route(a, b, { noise = null, step = 13 } = {}) {
    const u = this.unit(), T = this.torus, B = T ? { x0: 0, x1: 1, y0: 0, y1: 1 } : this.box(), nx = Math.round((B.x1 - B.x0) * u.x / step), ny = Math.round((B.y1 - B.y0) * u.y / step), N = nx * ny, hx = (B.x1 - B.x0) / nx, hy = (B.y1 - B.y0) / ny;
    const P = i => ({ x: B.x0 + (i % nx + .5) * hx, y: B.y0 + (Math.floor(i / nx) + .5) * hy }), D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    const id = (x, y) => { if (T) return ((y % ny + ny) % ny) * nx + (x % nx + nx) % nx; return x < 0 || y < 0 || x >= nx || y >= ny ? -1 : y * nx + x; };
    const shut = new Uint8Array(N), cost = new Float32Array(N).fill(1); // shut: a bit for every direction in which a line is in the way
    for (const l of this.lines) { const C = l.q; for (let i = 0; i < C.length - 1; i++) { const x = Math.floor(((C[i].x + C[i + 1].x) / 2 - B.x0) / hx - .5), y = Math.floor(((C[i].y + C[i + 1].y) / 2 - B.y0) / hy - .5);
      for (let gy = y - 1; gy <= y + 2; gy++) for (let gx = x - 1; gx <= x + 2; gx++) { const k = id(gx, gy); if (k < 0) continue; cost[k] = Math.max(cost[k], 2.6); const p = P(k); for (let d = 0; d < 4; d++) { if (shut[k] >> d & 1) continue; const z = id(gx + D[d][0], gy + D[d][1]); if (z < 0) continue; if (this.meets(p, { x: p.x + D[d][0] * hx, y: p.y + D[d][1] * hy }, C, i, i + 1)) { shut[k] |= 1 << d; shut[z] |= 1 << (d + 4); } } } } }
    const goal = new Uint8Array(N), best = new Float64Array(N).fill(Infinity), via = new Int8Array(N).fill(-1), heap = [], start = {};
    const put = (c, i) => { let k = heap.push([c, i]) - 1; while (k) { const p = k - 1 >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, take = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[k][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return r; };
    const closed = new Uint8Array(N); for (let i = 0; i < N; i++) { const p = P(i); if (noise) cost[i] *= noise(p); for (const d of this.dots) { const g = this.gap(p, d.q); if (g < this.R(d) + 2) closed[i] = 1; else if (g < this.R(d) + step * 1.7 && (d === a || d === b)) { if (this.hit(this.near(p, d.q), p)) continue; if (d === b) goal[i] = 1; else start[i] = g; } else if (g < this.R(d) + step) cost[i] *= 1.7; } }
    for (const i in start) if (!closed[i]) { best[i] = 0; put(0, +i); }
    let end = -1; while (heap.length) { const [c, i] = take(); if (c > best[i]) continue; if (goal[i]) { end = i; break; } const x = i % nx, y = Math.floor(i / nx); for (let d = 0; d < 8; d++) { if (shut[i] >> d & 1) continue; const z = id(x + D[d][0], y + D[d][1]); if (z < 0 || closed[z]) continue; const w = c + (d & 1 ? 1.414 : 1) * cost[z]; if (w < best[z]) { best[z] = w; via[z] = d; put(w, z); } } }
    if (end < 0) return null; const dirs = []; let i = end; while (via[i] >= 0) { const d = via[i]; dirs.push(d); i = id(i % nx - D[d][0], Math.floor(i / nx) - D[d][1]); } dirs.reverse();
    let p = this.near(a.q, P(i)); const q = [p]; for (const d of dirs) q.push(p = { x: p.x + D[d][0] * hx, y: p.y + D[d][1] * hy }); const A = { ...a.q }, E = this.near(p, b.q); q.unshift(this.rim(a, A, q[0])); q.push(this.rim(b, E, p)); return { a, b, A, q, B: E, len: best[end] };
  }
  // Can everything still missing be drawn without erasing? Guess, and guess again. Returns the lines in a good order, or null.
  plan({ ms = 40, seed = 1 } = {}) {
    const end = Date.now() + ms, keep = this.lines; let k = seed * 100; this.tries = 0;
    try { do { const r = rng(k++), W = Array.from({ length: 6 }, () => [Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1, r() * 6.28, r() * 1.4]), bend = noise(W), todo = this.missing().map(p => [r(), p]).sort((x, y) => x[0] - y[0]).map(x => x[1]), out = []; this.lines = keep.slice(); this.tries++; let ok = true;
      for (const [a, b] of todo) { const w = this.route(a, b, { noise: k % 3 ? bend : null }); if (!w) { ok = false; break; } this.lines.push(w); w.q = this.even(w.q); out.push(w); }
      if (ok) return out; } while (Date.now() < end); } finally { this.lines = keep; } return null;
  }
}
const noise = W => p => { let s = 0; for (const [i, j, f, a] of W) s += a * Math.sin((i * p.x + j * p.y) * 6.283 + f); return Math.exp(s * .5); };
