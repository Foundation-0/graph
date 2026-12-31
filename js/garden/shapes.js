// Tiles, solids and leaves, no drawing. All tiles have equal sides. A tile is known by how many corners it has.
import { TAU } from '../util.js';

export const TILES = [3, 4, 5, 6], FULL = 360;
export const corner = n => 180 - 360 / n; // how much of a whole turn one of its corners takes, in degrees
export const total = L => L.reduce((s, n) => s + corner(n), 0), gap = L => FULL - total(L), key = L => [...L].sort().join('');
// Every handful of tiles that closes round a dot.
export function closings(kinds = TILES) { const out = []; (function add(L, from) { const left = gap(L); if (left === 0) out.push(L); else kinds.forEach((n, i) => { if (i >= from && corner(n) <= left) add([...L, n], i); }); })([], 0); return out; }
export const WAYS = closings();
// The other corners of a tile with one corner at 0,0 and its first side along x.
export function outline(n) { const P = [[0, 0]]; for (let i = 0, a = 0; i < n - 1; i++, a += TAU / n) { const [x, y] = P.at(-1); P.push([x + Math.cos(a), y + Math.sin(a)]); } return P; }

// k tiles hang down from a point. open: how wide each of them stands, seen from above: its own corner when they lie flat, a k-th of a turn when they have closed.
const add = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => add(a, b, -1), unit = a => { const L = Math.hypot(...a); return a.map(x => x / L); };
export const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function tent(n, k, f, from = 0) {
  const th = corner(n) / 360 * TAU, ph = th + (TAU / k - th) * f, s = Math.min(1, Math.sin(th / 2) / Math.sin(ph / 2)), c = Math.sqrt(Math.max(0, 1 - s * s)), O = outline(n);
  return Array.from({ length: k }, (_, i) => { const e = a => [Math.cos(a) * s, Math.sin(a) * s, -c], a = e(from + i * ph), b = e(from + (i + 1) * ph), q = unit(sub(b, a.map(x => x * dot(a, b)))); return O.map(([x, y]) => a.map((_, j) => a[j] * x + q[j] * y)); });
}
// The rest follows by itself: next to every tile lies its mirror picture, and the mirror goes through the middle.
export function solid(n, k) {
  const F = tent(n, k, 1), e = F[0][1], mid = [0, 0, dot(e, e) / (2 * e[2])], heart = P => P.reduce((s, p) => add(s, p, 1 / n), [0, 0, 0]), same = (a, b) => Math.hypot(...sub(a, b)) < 1e-3, H = F.map(heart);
  for (const f of F) for (let i = 0; i < n && F.length < 99; i++) { const a = sub(f[i], mid), b = sub(f[(i + 1) % n], mid), m = unit(cross3(a, b)), M = f.map(p => add(p, m, -2 * dot(sub(p, mid), m))).reverse(), h = heart(M); if (!H.some(q => same(q, h))) { H.push(h); F.push(M); } }
  return F.map(P => P.map(p => sub(p, mid))); // round its middle
}
// The solids: at least three of one kind, and something left open to fold.
export const SOLIDS = TILES.flatMap(n => [3, 4, 5, 6].filter(k => k * corner(n) < FULL).map(k => ({ n, k, faces: solid(n, k).length })));

// The same with a mirror on every side, on the table: a floor. Middle tiles first.
export function floor(n, reach) {
  const k = FULL / corner(n), O = outline(n), start = Array.from({ length: k }, (_, i) => { const a = i * TAU / k; return O.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); }), at = P => [0, 1].map(j => P.reduce((s, p) => s + p[j], 0) / n), id = ([x, y]) => `${Math.round(x * 50)},${Math.round(y * 50)}`, seen = new Set(start.map(P => id(at(P)))), F = [...start];
  for (const f of F) for (let i = 0; i < n; i++) { const [ax, ay] = f[i], [bx, by] = f[(i + 1) % n], dx = bx - ax, dy = by - ay, M = f.map(([x, y]) => { const s = 2 * ((x - ax) * -dy + (y - ay) * dx); return [x + s * dy, y - s * dx]; }), c = at(M), h = id(c); if (Math.hypot(...c) < reach && !seen.has(h)) { seen.add(h); F.push(M); } }
  return F.map(P => ({ P, d: Math.hypot(...at(P)) })).sort((a, b) => a.d - b.d);
}

// A leaf of triangles. Every dot on its rim can be closed with as many triangles as one likes: six stay flat, with seven it has to crinkle.
export class Leaf {
  constructor(k = 6) { this.P = [[0, 0, 0]]; this.T = []; this.E = []; this.born = []; for (let i = 0; i < k; i++) { const a = i / k * TAU; this.P.push([Math.cos(a), Math.sin(a), 0]); this.E.push([0, i + 1]); } for (let i = 0; i < k; i++) this.tri(0, i + 1, (i + 1) % k + 1); this.rim = Array.from({ length: k }, (_, i) => i + 1); for (let i = 0; i < k; i++) this.E.push([i + 1, (i + 1) % k + 1]); }
  tri(a, b, c) { this.T.push([a, b, c]); }
  count(v) { return this.T.filter(t => t.includes(v)).length; }
  close(v, k) { // round v there are k triangles from now on, and v is inside
    const i = this.rim.indexOf(v), m = k - this.count(v); if (i < 0 || m < 1) return 0; const R = this.rim, a = R[(i + R.length - 1) % R.length], b = R[(i + 1) % R.length], p = this.P[v], A = sub(this.P[a], p), B = sub(this.P[b], p), way = [a];
    const out = unit(add(p, [0, 0, 0])), up = this.normal(v); for (let j = 1; j < m; j++) { const f = j / m, w = unit(add(add(A.map(x => x * (1 - f)), B, f), out, 2.4 * Math.sin(f * Math.PI))); this.P.push(add(add(p, w), up, k > 6 ? j % 2 ? .25 : -.25 : 0)); way.push(this.P.length - 1); } way.push(b);
    for (let j = 0; j < m; j++) this.tri(v, way[j], way[j + 1]); for (let j = 1; j < m; j++) this.E.push([v, way[j]]); for (let j = 0; j < m; j++) this.E.push([way[j], way[j + 1]]); R.splice(i, 1, ...way.slice(1, -1)); return m;
  }
  normal(v) { let N = [0, 0, 0]; for (const t of this.T) if (t.includes(v)) { const [a, b, c] = t.map(i => this.P[i]); N = add(N, cross3(sub(b, a), sub(c, a))); } const L = Math.hypot(...N); return L > 1e-6 ? N.map(x => x / L) : [0, 0, 1]; }
  relax(steps = 1) { // every side wants to be one long, and nobody wants to be too near to anybody
    const { P, E } = this, near = new Set(E.map(([a, b]) => a < b ? `${a},${b}` : `${b},${a}`)); for (let s = 0; s < steps; s++) {
      for (const [a, b] of E) { const d = sub(P[b], P[a]), L = Math.hypot(...d) || 1e-6, f = (L - 1) / L * .24; P[a] = add(P[a], d, f); P[b] = add(P[b], d, -f); }
      for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { if (near.has(`${a},${b}`)) continue; const d = sub(P[b], P[a]), L = Math.hypot(...d) || 1e-6; if (L < 1.7) { const f = (L - 1.7) / L * .03; P[a] = add(P[a], d, f); P[b] = add(P[b], d, -f); } }
    }
  }
  strain() { return Math.max(...this.E.map(([a, b]) => Math.abs(Math.hypot(...sub(this.P[a], this.P[b])) - 1))); }
}

// A walk round a fence: how far one turns at every corner, in turns. Left is less than nothing.
export function turns(Q) { const n = Q.length; return Q.map((q, i) => { const a = Q[(i + n - 1) % n], b = Q[(i + 1) % n], x = (q.x - a.x) * (b.y - q.y) - (q.y - a.y) * (b.x - q.x), y = (q.x - a.x) * (b.x - q.x) + (q.y - a.y) * (b.y - q.y); return Math.atan2(x, y) / TAU; }); }
