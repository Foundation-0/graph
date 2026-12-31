// The playground's mathematics. No DOM, no drawing, tested by tests/playground.test.js.
// A graph is {n, edges, dir?}: edges [a, b], dir[i] true when line i is an arrow a → b. No doubled lines, no self-loops.
// Anything that might take long is a generator that yields as it goes, so the caller can spread it over frames; done(gen) runs it to the end.
import { TAU, ring, rng } from '../util.js';
import * as G from '../graph.js';

export const done = gen => { for (;;) { const r = gen.next(); if (r.done) return r.value; } };
export const near = g => { const A = Array.from({ length: g.n }, () => []); for (const [a, b] of g.edges) { A[a].push(b); A[b].push(a); } return A; };
// Where you may go when arrows are obeyed.
export const ways = g => { const A = Array.from({ length: g.n }, () => []); g.edges.forEach(([a, b], i) => { A[a].push(b); if (!g.dir?.[i]) A[b].push(a); }); return A; };
const key = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;
export const clumps = g => { const { comp, count } = G.components(g), out = Array.from({ length: count }, () => []); comp.forEach((c, v) => out[c].push(v)); return out; };
const part = (g, dots) => { const ix = new Map(dots.map((v, i) => [v, i])); return { n: dots.length, edges: g.edges.filter(e => ix.has(e[0])).map(([a, b]) => [ix.get(a), ix.get(b)]) }; };

// ── lying flat ────────────────────────────────────────────────────────────
// Lines grouped so that inside a group there are always two ways round. Each group: list of [a, b].
export function blocks(g) {
  const A = near(g), num = Array(g.n).fill(0), low = Array(g.n).fill(0), out = [], st = []; let c = 0;
  const go = (v, from) => {
    num[v] = low[v] = ++c;
    for (const u of A[v]) if (!num[u]) { st.push([v, u]); go(u, v); low[v] = Math.min(low[v], low[u]); if (low[u] >= num[v]) { const B = []; for (;;) { const e = st.pop(); B.push(e); if (e[0] === v && e[1] === u) break; } out.push(B); } }
      else if (u !== from && num[u] < num[v]) { st.push([v, u]); low[v] = Math.min(low[v], num[u]); }
  };
  for (let v = 0; v < g.n; v++) if (!num[v]) go(v, -1);
  return out;
}
// Demoucron, Malgrange, Pertuiset: start from a loop, and keep laying one more path into a room that can hold it.
// Returns the rooms as dot cycles, every one turning the same way, or null if some piece fits in no room.
function layBlock(B) {
  const N = new Map(); for (const [a, b] of B) { N.has(a) || N.set(a, []); N.has(b) || N.set(b, []); N.get(a).push(b); N.get(b).push(a); }
  if (B.length === 1) return [[B[0][0], B[0][1]]];
  if (B.length > 3 * N.size - 6 && N.size > 2) return null;
  // a first loop
  const up = new Map(), s = B[0][0]; let loop = null;
  const st = [s]; up.set(s, null); // a → b is a line of the block, so removing it leaves another way round
  const b0 = B[0][1]; for (let k = 0; k < st.length && !loop; k++) for (const u of N.get(st[k])) { if (st[k] === s && u === b0) continue; if (!up.has(u)) { up.set(u, st[k]); st.push(u); if (u === b0) { loop = [u]; while (up.get(loop[loop.length - 1]) !== null) loop.push(up.get(loop[loop.length - 1])); break; } } }
  const inH = new Set(loop), laid = new Set(loop.map((v, i) => key(v, loop[(i + 1) % loop.length])));
  const rooms = [loop, loop.slice().reverse()], has = rooms.map(r => new Set(r));
  while (laid.size < B.length) {
    const pieces = [], seen = new Set();
    for (const [a, b] of B) if (inH.has(a) && inH.has(b) && !laid.has(key(a, b))) pieces.push({ feet: [a, b], path: [a, b] });
    for (const v of N.keys()) if (!inH.has(v) && !seen.has(v)) { const q = [v], feet = new Set(); seen.add(v); for (let k = 0; k < q.length; k++) for (const u of N.get(q[k])) if (inH.has(u)) feet.add(u); else if (!seen.has(u)) { seen.add(u); q.push(u); } pieces.push({ feet: [...feet], body: new Set(q) }); }
    let pick = null, room = -1, best = Infinity;
    for (const p of pieces) { let c = 0, at = -1; for (let i = 0; i < rooms.length && c < best; i++) if (p.feet.every(f => has[i].has(f))) { c++; at = i; } if (!c) return null; if (c < best) { best = c; pick = p; room = at; if (c === 1) break; } }
    let path = pick.path;
    if (!path) { // from one foot, through the piece, to another foot
      const a = pick.feet[0], prev = new Map([[a, null]]), q = [a]; let end = null;
      for (let k = 0; k < q.length && end === null; k++) for (const u of N.get(q[k])) { if (prev.has(u) || (q[k] === a && !pick.body.has(u))) continue; prev.set(u, q[k]); if (inH.has(u)) { end = u; break; } q.push(u); }
      path = [end]; while (prev.get(path[0]) !== null) path.unshift(prev.get(path[0]));
    }
    const R = rooms[room], a = path[0], b = path[path.length - 1], i = R.indexOf(a), turned = [...R.slice(i), ...R.slice(0, i)], k = turned.indexOf(b), mid = path.slice(1, -1);
    const one = [...turned.slice(0, k + 1), ...mid.slice().reverse()], two = [b, ...turned.slice(k + 1), a, ...mid];
    rooms[room] = one; has[room] = new Set(one); rooms.push(two); has.push(new Set(two));
    for (let j = 1; j < path.length; j++) { laid.add(key(path[j - 1], path[j])); inH.add(path[j]); }
  }
  return rooms;
}
// The neighbours of every dot in the order they sit around it when the graph lies flat; null if it never can.
export function embed(g) {
  if (g.n > 2 && g.edges.length > 3 * g.n - 6) return null;
  const rot = Array.from({ length: g.n }, () => []);
  for (const B of blocks(g)) {
    const rooms = layBlock(B); if (!rooms) return null;
    const next = new Map(); for (const r of rooms) r.forEach((v, i) => { const u = r[(i + r.length - 1) % r.length], w = r[(i + 1) % r.length]; next.has(v) || next.set(v, new Map()); next.get(v).set(u, w); });
    for (const [v, m] of next) { const s = m.keys().next().value; let u = s; do { rot[v].push(u); u = m.get(u); } while (u !== s); }
  }
  return rot;
}
export const planar = g => embed(g) !== null;
// Walk round every room of a flat graph: arriving from u, leave by the neighbour after u.
export function rooms(rot) {
  const seen = rot.map(() => new Set()), out = [];
  rot.forEach((R, a) => R.forEach(b => { if (seen[a].has(b)) return; const walk = []; let u = a, v = b; do { seen[u].add(v); walk.push(u); const Q = rot[v], w = Q[(Q.indexOf(u) + 1) % Q.length]; u = v; v = w; } while (!seen[u].has(v)); out.push(walk); }));
  return out;
}
// The same, read off a drawing with no crossings. Returns the inside rooms (the outside is the one missing per clump).
export function roomsOf(g, pts) {
  const rot = near(g).map((L, v) => L.slice().sort((a, b) => Math.atan2(pts[a].y - pts[v].y, pts[a].x - pts[v].x) - Math.atan2(pts[b].y - pts[v].y, pts[b].x - pts[v].x)));
  const area = w => w.reduce((s, v, i) => { const p = pts[v], q = pts[w[(i + 1) % w.length]]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;
  return rooms(rot).map(walk => ({ walk, area: -area(walk) })).filter(r => r.area > 1e-9); // the outside walk turns the other way
}
// Why it cannot lie flat: the K5 or K3,3 hiding inside (Kuratowski, 1930).
// {kind: 'five' | 'wells', lines: indices, posts: the 5 or 6 dots (for wells: 3 houses then 3 wells), paths: [[dot, …, dot]]}
export function* culprit(g) {
  const sub = L => ({ n: g.n, edges: L.map(i => g.edges[i]) }); let L = g.edges.map((_, i) => i);
  if (planar(g)) return null;
  // throw away as large a tail as possible first, then try line by line
  for (let turn = 0; turn < 3; turn++) { let lo = 1, hi = L.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (planar(sub(L.slice(0, mid)))) lo = mid + 1; else hi = mid; yield; } L = L.slice(0, lo).reverse(); }
  for (let size = Math.max(1, L.length >> 3); size >= 1; size = size === 1 ? 0 : Math.max(1, size >> 1)) for (let i = 0; i < L.length;) { const T = [...L.slice(0, i), ...L.slice(i + size)]; if (!planar(sub(T))) L = T; else i += size; yield; }
  const K = sub(L), A = near(K), posts = A.map((a, v) => a.length > 2 ? v : -1).filter(v => v >= 0), paths = [];
  for (const s of posts) for (let v of A[s]) { const p = [s, v]; while (A[v].length === 2) { const u = A[v].find(x => x !== p[p.length - 2]); p.push(u); v = u; } if (p[0] < v) paths.push(p); }
  if (posts.length === 5) return { kind: 'five', lines: L, posts, paths };
  const other = new Set(paths.filter(p => p[0] === posts[0] || p[p.length - 1] === posts[0]).map(p => p[0] === posts[0] ? p[p.length - 1] : p[0]));
  return { kind: 'wells', lines: L, posts: [...posts.filter(v => !other.has(v)), ...other], paths };
}
// Straight-line homes for them with the single crossing nobody can remove. In -1..1.
export const STUBBORN = {
  five: [[0, -1], [-1, .9], [1, .9], [-.31, .28], [.31, .28]],
  wells: [[-1, -.95], [.45, -.2], [1, .95], [-.45, -.2], [-1, .95], [1, -.95]],
};

// ── drawing it flat ───────────────────────────────────────────────────────
// Tutte, 1963: nail one room to the wall as a convex ring, let every other dot hang at the average of its neighbours.
// First enough helper lines and helper dots are added that every room is a triangle; then it cannot fail.
function* flatOne(g, w, h) {
  const n = g.n;
  if (n === 1) return [{ x: 0, y: 0 }];
  if (n === 2) return w > h ? [{ x: -w / 3, y: 0 }, { x: w / 3, y: 0 }] : [{ x: 0, y: -h / 3 }, { x: 0, y: h / 3 }];
  const rot = embed(g); if (!rot) return null;
  const joined = new Set(g.edges.map(([a, b]) => key(a, b))); let R = rooms(rot);
  for (;;) { // no dot twice in one room
    let did = false;
    for (const r of R) { const count = new Map(); for (const v of r) count.set(v, (count.get(v) ?? 0) + 1); if (count.size === r.length) continue;
      for (let i = 0; i < r.length && !did; i++) { const v = r[i], a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; if (count.get(v) < 2 || a === b || joined.has(key(a, b))) continue;
        rot[a].splice(rot[a].indexOf(v), 0, b); rot[b].splice(rot[b].indexOf(v) + 1, 0, a); joined.add(key(a, b)); did = true; }
      if (did) break; }
    if (!did) break; R = rooms(rot);
  }
  const wall = R.reduce((a, b) => b.length > a.length ? b : a), W = new Map(wall.map((v, i) => [v, i]));
  const nb = rot.map(r => r.slice()); for (const r of R) if (r !== wall && r.length > 3) { const d = nb.length; nb.push(r.slice()); for (const v of r) nb[v].push(d); }
  const free = nb.map((_, v) => v).filter(v => !W.has(v)), ix = new Map(free.map((v, i) => [v, i])), m = free.length, P = nb.map((_, v) => { const [x, y] = W.has(v) ? ring(wall.length)[W.get(v)] : [0, 0]; return { x: x * w / 2, y: y * h / 2 }; });
  for (let turn = 0; turn < 7; turn++) { // solve; then pull harder on long lines and solve again, so nothing stays squashed. Any positive pull keeps it flat.
    const M = Array.from({ length: m }, () => new Float64Array(m + 2));
    free.forEach((v, i) => { for (const u of nb[v]) { const k = turn ? Math.max(1e-9, Math.hypot(P[u].x - P[v].x, P[u].y - P[v].y)) : 1; M[i][i] += k; if (ix.has(u)) M[i][ix.get(u)] -= k; else { M[i][m] += k * P[u].x; M[i][m + 1] += k * P[u].y; } } });
    for (let c = 0; c < m; c++) for (let r = c + 1; r < m; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < m + 2; k++) M[r][k] -= f * M[c][k]; }
    for (let c = m - 1; c >= 0; c--) { let x = M[c][m], y = M[c][m + 1]; for (let k = c + 1; k < m; k++) if (M[c][k]) { x -= M[c][k] * P[free[k]].x; y -= M[c][k] * P[free[k]].y; } P[free[c]].x = x / M[c][c]; P[free[c]].y = y / M[c][c]; }
    yield;
  }
  // Now shake it loose without ever letting a line touch another.
  const m2 = g.edges.length, A = near(g), k = .95 * Math.sqrt(w * h / n), X = new Float64Array(n), Y = new Float64Array(n), EA = Int32Array.from(g.edges, e => e[0]), EB = Int32Array.from(g.edges, e => e[1]); for (let v = 0; v < n; v++) { X[v] = P[v].x; Y[v] = P[v].y; }
  const rounds = Math.min(220, Math.ceil(9e6 / (m2 * m2 * 4 + n * m2 + 1))), side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const off = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, f = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-30))), x = ax + dx * f - px, y = ay + dy * f - py; return x * x + y * y; };
  // Closest call, squared, if v stood at x, y; -1 for a crossing. Gives up once it is below `least`.
  const room = (v, x, y, least) => {
    let d = Infinity; for (let i = 0; i < m2; i++) { const a = EA[i], b = EB[i]; if (a === v || b === v) continue; d = Math.min(d, off(x, y, X[a], Y[a], X[b], Y[b])); if (d < least) return d;
      for (const u of A[v]) { if (a === u || b === u) continue; const s1 = side(x, y, X[u], Y[u], X[a], Y[a]), s2 = side(x, y, X[u], Y[u], X[b], Y[b]), s3 = side(X[a], Y[a], X[b], Y[b], x, y), s4 = side(X[a], Y[a], X[b], Y[b], X[u], Y[u]); if ((s1 >= 0) !== (s2 >= 0) && (s3 >= 0) !== (s4 >= 0)) return -1; } }
    for (const u of A[v]) d = Math.min(d, off(x, y, X[u], Y[u], X[u], Y[u])); for (const u of A[v]) for (let z = 0; z < n; z++) if (z !== u && z !== v) { d = Math.min(d, off(X[z], Y[z], x, y, X[u], Y[u])); if (d < least) return d; } return d;
  };
  for (let t = 0; t < rounds; t++) {
    const heat = k * .5 * (1 - t / rounds) + .5;
    for (let z = 0; z < n; z++) { const v = t % 2 ? n - 1 - z : z, px = X[v], py = Y[v]; let x = 0, y = 0;
      for (let u = 0; u < n; u++) if (u !== v) { let dx = px - X[u], dy = py - Y[u], q = dx * dx + dy * dy; if (q < 1e-4) { dx = Math.cos(v) * .01; dy = Math.sin(v) * .01; q = 1e-4; } if (q < k * k * 9) { x += dx * k * k / q; y += dy * k * k / q; } }
      for (const u of A[v]) { const dx = X[u] - px, dy = Y[u] - py, d = Math.hypot(dx, dy) / k; x += dx * d; y += dy * d; }
      for (let i = 0; i < m2; i++) { const a = EA[i], b = EB[i]; if (a === v || b === v) continue; const q = off(px, py, X[a], Y[a], X[b], Y[b]); if (q < k * k * .64) { const dx = X[b] - X[a], dy = Y[b] - Y[a], f = Math.max(0, Math.min(1, ((px - X[a]) * dx + (py - Y[a]) * dy) / (dx * dx + dy * dy || 1e-30))), D = Math.sqrt(q) + 1e-6, F = k * (k * .8 / D - 1) / D; x += (px - X[a] - dx * f) * F; y += (py - Y[a] - dy * f) * F; } }
      const L = Math.hypot(x, y); if (!(L > 1e-9)) continue; let f = Math.min(heat, L) / L, least = k * k * .03, now = -1;
      for (let c = 0; c < 4; c++, f *= .35) { const qx = Math.max(-w / 2, Math.min(w / 2, px + x * f)), qy = Math.max(-h / 2, Math.min(h / 2, py + y * f)); let d = room(v, qx, qy, least); if (d < least) { if (now < 0) { now = room(v, px, py, 0); if (now < least) { least = now; d = room(v, qx, qy, least); } } } if (d >= least && d > 0) { X[v] = qx; Y[v] = qy; break; } } }
    if (t % 3 === 2) yield;
  }
  for (let v = 0; v < n; v++) P[v] = { x: X[v], y: Y[v] };
  return P.slice(0, n);
}
// Give every clump its own patch of the page (w × h, centred on 0,0), larger clumps getting more. each(sub, w, h) draws one.
export function* page(g, w, h, each) {
  const C = clumps(g).map(dots => ({ dots, k: dots.length + (dots.length > 1 ? 2.5 : .6) })).sort((a, b) => b.k - a.k), out = Array(g.n);
  const cut = function* (L, x, y, W, H) {
    if (!L.length) return;
    if (L.length === 1) { const sub = part(g, L[0].dots), P = yield* each(sub, W, H, L[0].dots); L[0].dots.forEach((v, i) => { out[v] = { x: P[i].x + x + W / 2, y: P[i].y + y + H / 2 }; }); return; }
    const all = L.reduce((s, c) => s + c.k, 0); let a = 0, i = 0; while (i < L.length - 1 && (i === 0 || a + L[i].k / 2 < all / 2)) a += L[i++].k; const f = a / all;
    if (W > H) { yield* cut(L.slice(0, i), x, y, W * f, H); yield* cut(L.slice(i), x + W * f, y, W * (1 - f), H); } else { yield* cut(L.slice(0, i), x, y, W, H * f); yield* cut(L.slice(i), x, y + H * f, W, H * (1 - f)); }
  };
  yield* cut(C, -w / 2, -h / 2, w, h); return out;
}
const box = P => { const X = P.map(p => p.x), Y = P.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
// Stretch to fill (allowed up to a point), centred. Stretching never makes lines cross.
const fill = (P, w, h, most = 1.45, len = Infinity) => { const b = box(P); let sx = b.w > 1e-6 ? w / b.w : 1e9, sy = b.h > 1e-6 ? h / b.h : 1e9; const m = Math.min(sx, sy, len); sx = Math.min(sx, m * most); sy = Math.min(sy, m * most); return P.map(p => ({ x: (p.x - b.x) * sx, y: (p.y - b.y) * sy })); };
// Positions with no crossing at all, or null.
export function* flatten(g, w, h, pad = 60) {
  if (!planar(g)) return null;
  return yield* page(g, w, h, function* (s, W, H) { const P = yield* flatOne(s, Math.max(40, W - pad), Math.max(40, H - pad)); return fill(P, Math.max(20, W - pad), Math.max(20, H - pad)); });
}
// Shake: every pair wants to be as far apart on paper as it is in steps.
export function relax(g, w, h, { seed = 1, pad = 70, len = 210 } = {}) {
  return done(page(g, w, h, function* (s, W, H) {
    if (s.n === 1) return [{ x: 0, y: 0 }]; const D = G.distances(s), r = rng(seed), ps = G.pairs(s.n); let best = null, bad = Infinity;
    for (let go = 0; go < (s.n < 30 ? 6 : 2); go++) {
      const P = Array.from({ length: s.n }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1 })), rounds = 60;
      for (let t = 0; t < rounds; t++) { const eta = 4 * Math.exp(-6 * t / rounds) * (t < 4 ? 40 : 1); for (let q = ps.length - 1; q > 0; q--) { const z = Math.floor(r() * (q + 1)); [ps[q], ps[z]] = [ps[z], ps[q]]; }
        for (const [a, b] of ps) { const d = D[a][b], mu = Math.min(1, eta / d / d), dx = P[a].x - P[b].x || 1e-3, dy = P[a].y - P[b].y || 1e-3, L = Math.hypot(dx, dy), f = mu * (L - d) / 2 / L; P[a].x -= dx * f; P[a].y -= dy * f; P[b].x += dx * f; P[b].y += dy * f; } }
      let st = 0; for (const [a, b] of ps) st += (Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) / D[a][b] - 1) ** 2; if (st < bad - 1e-6) { bad = st; best = P; }
      yield;
    }
    // turn it to whichever angle fits this patch largest
    let big = 0, out = best; const iw = Math.max(20, W - pad), ih = Math.max(20, H - pad);
    for (let a = 0; a < 24; a++) { const c = Math.cos(a * TAU / 48), z = Math.sin(a * TAU / 48), Q = best.map(p => ({ x: p.x * c - p.y * z, y: p.x * z + p.y * c })), b = box(Q), k = Math.min(iw / Math.max(b.w, .01), ih / Math.max(b.h, .01), len); if (k > big * 1.02) { big = k; out = fill(Q, iw, ih, 1.12, len); } }
    return out;
  }));
}
// Pick it up by one dot and let it dangle. {pts, depth, spare: lines that are not part of the hanging tree}
export function hang(g, w, h, root = -1, pad = 70) {
  const depth = Array(g.n).fill(0), keep = new Set(), at = new Map(g.edges.map(([a, b], i) => [key(a, b), i]));
  const pts = done(page(g, w, h, function* (s, W, H, dots) {
    const deg = G.degrees(s), ecc = G.eccentricity(s); let r = dots.indexOf(root); if (r < 0) r = ecc.reduce((b, e, i) => e < ecc[b] || (e === ecc[b] && deg[i] > deg[b]) ? i : b, 0);
    const { prev, order, dist } = G.bfs(s, r), kids = Array.from({ length: s.n }, () => []); order.forEach(v => { depth[dots[v]] = dist[v]; if (prev[v] >= 0) { kids[prev[v]].push(v); keep.add(at.get(key(dots[v], dots[prev[v]]))); } });
    const x = Array(s.n).fill(0); let leaf = 0; const go = v => { if (!kids[v].length) x[v] = leaf++; else { kids[v].forEach(go); x[v] = (x[kids[v][0]] + x[kids[v][kids[v].length - 1]]) / 2; } }; go(r);
    const loops = s.edges.length >= s.n, deep = Math.max(1, ...dist), iw = Math.max(20, W - pad), ih = Math.max(20, H - pad), dx = leaf > 1 ? Math.min(150, iw / (leaf - 1)) : 0, dy = Math.min(230, ih / (deep + (dx < 52 ? .5 : loops ? .2 : 0))), nth = Array(s.n).fill(0); const row = {}; order.forEach(v => { nth[v] = row[dist[v]] = (row[dist[v]] ?? -1) + 1; });
    return order.reduce((o, v) => { o[v] = { x: (x[v] - (leaf - 1) / 2) * dx, y: dist[v] * dy - ih / 2 + (ih - (deep + .5) * dy > 0 ? (ih - (deep + .5) * dy) * .4 : 0) + (dist[v] && nth[v] % 2 ? dy * (dx < 52 ? .45 : loops ? .2 : 0) : 0) }; return o; }, []); // crowded rows zigzag, so does any row with lines along it
  }));
  return { pts, depth, spare: g.edges.map((_, i) => i).filter(i => !keep.has(i)) };
}

// ── facts ─────────────────────────────────────────────────────────────────
// The smallest loop, as dots; null in a tree.
export function smallestLoop(g) {
  const A = near(g); let best = null;
  for (let s = 0; s < g.n; s++) { const d = Array(g.n).fill(-1), up = Array(g.n).fill(-1), q = [s]; d[s] = 0;
    for (let k = 0; k < q.length; k++) { const v = q[k]; if (best && d[v] * 2 >= best.length) break; for (const u of A[v]) if (d[u] < 0) { d[u] = d[v] + 1; up[u] = v; q.push(u); } else if (u !== up[v] && d[u] >= d[v] && (!best || d[u] + d[v] + 1 < best.length)) { const L = [], R = []; for (let z = v; z >= 0; z = up[z]) L.push(z); for (let z = u; z >= 0; z = up[z]) R.push(z); if (new Set([...L, ...R]).size === L.length + R.length - 1) best = [...L.reverse(), ...R.slice(0, -1)]; } } }
  return best;
}
// Cross every line once, arrows only forwards. {walk: {dots, lines}} or {bad: the dots that spoil it, why: 'odd' | 'apart' | 'arrows'}
// from: only walks that begin there, if it makes a difference where one begins.
export function oneStroke(g, from) {
  const deg = G.degrees(g), odd = deg.map((d, i) => d % 2 ? i : -1).filter(i => i >= 0), e = G.euler(g);
  if (!g.edges.length) return { bad: [], why: 'none' };
  if (odd.length > 2) return { bad: odd, why: 'odd' };
  if (!e.path) return { bad: [], why: 'apart' }; if (odd.length && from !== undefined && !odd.includes(from)) return { bad: odd, why: 'odd' };
  if (!g.dir?.some(Boolean)) return { walk: G.eulerWalk(g, odd.includes(from) ? from : undefined), home: !odd.length };
  let worst = [];
  for (const [s, t] of odd.length ? [odd, [odd[1], odd[0]]].filter(p => from === undefined || p[0] === from) : [[-1, -1]]) { // face the free lines so that everywhere as many leave as arrive
    const E = g.edges.map(([a, b]) => [a, b]), out = Array(g.n).fill(0); for (const [a, b] of E) { out[a]++; out[b]--; } if (s >= 0) { out[s]--; out[t]++; }
    for (;;) { const v = out.findIndex(x => x > 0); if (v < 0) break; const prev = new Map([[v, null]]), q = [v]; let end = -1; for (let k = 0; k < q.length && end < 0; k++) E.forEach(([a, b], i) => { if (end < 0 && a === q[k] && !g.dir[i] && !prev.has(b)) { prev.set(b, i); q.push(b); if (out[b] < 0) end = b; } }); if (end < 0) break; let z = end; while (prev.get(z) !== null) { const i = prev.get(z); z = E[i][0]; E[i].reverse(); } out[v] -= 2; out[end] += 2; }
    if (out.some(Boolean)) { worst = out.map((x, i) => x ? i : -1).filter(i => i >= 0); continue; }
    const L = Array.from({ length: g.n }, () => []); E.forEach(([a, b], i) => L[a].push([b, i])); const st = [[s >= 0 ? s : E[0][0], -1]], dots = [], lines = [];
    while (st.length) { const [v, came] = st[st.length - 1]; if (L[v].length) st.push(L[v].pop()); else { st.pop(); dots.push(v); if (came >= 0) lines.push(came); } }
    if (lines.length === E.length) return { walk: { dots: dots.reverse(), lines: lines.reverse() }, home: s < 0 };
  }
  return { bad: worst, why: 'arrows' };
}
// Fewest colours. {k, paint, sure}; sure is false when time ran out before proving that fewer cannot work.
export function* fewest(g, budget = 120000) {
  const A = near(g).map(l => new Set(l)), n = g.n; if (!n) return { k: 0, paint: [], sure: true };
  let clique = []; for (let s = 0; s < n; s++) { const C = [s]; for (const v of [...A[s]].sort((a, b) => A[b].size - A[a].size)) if (C.every(u => A[v].has(u))) C.push(v); if (C.length > clique.length) clique = C; }
  const run = function* (k, cap) { // most cornered dot first; a brand new colour only ever as the next one in line
    const c = Array(n).fill(-1); clique.forEach((v, i) => { c[v] = i; }); let used = clique.length, steps = 0;
    const go = function* () { if (++steps > cap) return 'late'; if (steps % 400 === 0) yield; let v = -1, bs = -1, no = null; for (let i = 0; i < n; i++) if (c[i] < 0) { const s = new Set(); for (const u of A[i]) if (c[u] >= 0) s.add(c[u]); const q = s.size * 1000 + A[i].size; if (q > bs) { bs = q; v = i; no = s; } } if (v < 0) return true;
      for (let x = 0; x < Math.min(k, used + 1); x++) if (!no.has(x)) { const was = used; used = Math.max(used, x + 1); c[v] = x; const r = yield* go(); if (r) return r; c[v] = -1; used = was; } return false; };
    const r = yield* go(); return r === true ? c : r;
  };
  let paint = yield* run(n, 1e9), k = Math.max(...paint) + 1;
  while (k > clique.length) { const r = yield* run(k - 1, budget); if (r === 'late') return { k, paint, sure: false }; if (!r) break; paint = r; k = Math.max(...r) + 1; }
  return { k, paint, sure: true };
}
// Visit every dot once. {path, loop: does it come home, sure, gap: {cut, pieces}}
// gap is a proof that it cannot be done: take away the `cut` dots and more pieces remain than a walk could string together.
export function* visitAll(g, budget = 60000) {
  const n = g.n, A = near(g), W = ways(g), dir = g.dir?.some(Boolean); if (!n) return { path: null, sure: true };
  if (n === 1) return { path: [0], loop: false, sure: true };
  const pieces = cut => { const off = new Set(cut), seen = Array(n).fill(false); let c = 0; for (let s = 0; s < n; s++) if (!seen[s] && !off.has(s)) { c++; const q = [s]; seen[s] = true; for (let k = 0; k < q.length; k++) for (const u of A[q[k]]) if (!seen[u] && !off.has(u)) { seen[u] = true; q.push(u); } } return c; };
  let gap = null, home = n > 2; const test = cut => { const p = pieces(cut); if (p > cut.length + 1 && (!gap || p - cut.length > gap.pieces - gap.cut.length)) gap = { cut, pieces: p }; if (p > Math.max(1, cut.length)) home = false; };
  test([]); const top = A.map((l, v) => [l.length, v]).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]);
  if (!gap) for (let i = 0; i < n; i++) test([i]);
  if (!gap) for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) { test([top[i], top[j]]); if (!gap && n < 60) for (let k = j + 1; k < Math.min(12, top.length); k++) test([top[i], top[j], top[k]]); } yield;
  if (!gap) { const { side } = G.bipartite(g); if (side) for (const s of [0, 1]) test(side.map((x, v) => x === s ? v : -1).filter(v => v >= 0)); }
  if (gap) return { path: null, loop: false, sure: true, gap };
  let steps = 0, best = [];
  const hunt = function* (s, loop, cap) {
    const seen = Array(n).fill(false), path = []; const stop = steps + cap;
    const go = function* (v) {
      if (++steps > stop) return 'late'; if (steps % 250 === 0) yield; seen[v] = true; path.push(v); if (path.length > best.length) best = path.slice();
      if (path.length === n) { if (!loop || W[v].includes(s)) return true; } else {
        let ends = 0, dead = false; const free = Array(n).fill(0); for (let u = 0; u < n; u++) if (!seen[u]) { let c = 0; for (const x of A[u]) if (!seen[x] || x === v || (loop && x === s)) c++; free[u] = c; if (!c) dead = true; else if (c === 1 && ++ends > (loop ? 0 : 1)) dead = true; }
        if (!dead) { const q = [v], hit = Array(n).fill(false); let c = 0; hit[v] = true; for (let k = 0; k < q.length; k++) for (const u of W[q[k]]) if (!seen[u] && !hit[u]) { hit[u] = true; c++; q.push(u); } dead = c < n - path.length; }
        if (!dead) for (const u of W[v].filter(u => !seen[u]).sort((a, b) => free[a] - free[b])) { const r = yield* go(u); if (r) return r; } }
      seen[v] = false; path.pop(); return false;
    };
    const r = yield* go(s); return r === true ? path : r;
  };
  let knowHome = !home;
  if (home) { const s = A.reduce((b, l, i) => l.length < A[b].length ? i : b, 0), r = yield* hunt(s, true, budget); if (Array.isArray(r)) return { path: r, loop: true, sure: true }; knowHome = r === false; }
  let late = false; const odd = dir ? null : A.map((l, i) => l.length === 1 ? i : -1).filter(i => i >= 0), order = (odd?.length ? odd : A.map((_, i) => i).sort((a, b) => A[a].length - A[b].length));
  for (const s of order) { const r = yield* hunt(s, false, Math.max(1500, budget / order.length)); if (Array.isArray(r)) return { path: r, loop: false, sure: knowHome }; if (r === 'late') late = true; if (steps > budget * 3) { late = true; break; } }
  return { path: null, loop: false, sure: !late, best };
}
// How many ways can the dots trade places so that nobody would notice? {count, sure, swap: the trade that moves most, or null}
export function* twins(g, budget = 250000) {
  const n = g.n, A = near(g), M = Array.from({ length: n }, () => new Uint8Array(n)); if (!n) return { count: 1, sure: true, swap: null };
  g.edges.forEach(([a, b], i) => { if (g.dir?.[i]) { M[a][b] = 2; M[b][a] = 3; } else M[a][b] = M[b][a] = 1; });
  let col = A.map(l => l.length); for (let t = 0; t < 8; t++) { const names = new Map(), sig = col.map((c, v) => c + '|' + A[v].map(u => M[v][u] + ':' + col[u]).sort().join()); [...new Set(sig)].sort().forEach((s, i) => names.set(s, i)); const next = sig.map(s => names.get(s)), was = new Set(col).size; col = next; if (names.size === was && t) break; }
  // rarest look first, then neighbours of what is already placed: mistakes show up early
  const size = {}; col.forEach(c => { size[c] = (size[c] ?? 0) + 1; }); const order = [], inn = Array(n).fill(false);
  while (order.length < n) { let v = -1, b = -Infinity; for (let i = 0; i < n; i++) if (!inn[i]) { const q = A[i].reduce((s, u) => s + (inn[u] ? 1000 : 0), 0) - size[col[i]]; if (q > b) { b = q; v = i; } } inn[v] = true; order.push(v); }
  let steps = 0, late = false; const gens = []; let count = 1;
  const seek = function* (level, w) { // a trade that fixes order[0..level-1] and sends order[level] to w
    const map = Array(n).fill(-1), used = Array(n).fill(false); for (let i = 0; i < level; i++) { map[order[i]] = order[i]; used[order[i]] = true; }
    const go = function* (i, only) { if (i === n) return true; const v = order[i]; const back = A[v].find(u => map[u] >= 0), C = only !== undefined ? [only] : back !== undefined ? A[map[back]] : order;
      for (const x of C) { if (used[x] || col[x] !== col[v]) continue; if (++steps > budget) { late = true; return false; } if (steps % 600 === 0) yield; let ok = true; for (let k = 0; ok && k < i; k++) ok = M[v][order[k]] === M[x][map[order[k]]]; if (!ok) continue; map[v] = x; used[x] = true; if (yield* go(i + 1)) return true; map[v] = -1; used[x] = false; if (late) return false; } return false; };
    return (yield* go(level, w)) ? map : null;
  };
  for (let i = n - 1; i >= 0; i--) { const v = order[i], orb = new Set([v]); const grow = () => { const q = [...orb]; for (let k = 0; k < q.length; k++) for (const p of gens) if (!orb.has(p[q[k]])) { orb.add(p[q[k]]); q.push(p[q[k]]); } };
    grow(); const no = new Set(); for (let j = i + 1; j < n; j++) { const w = order[j]; if (col[w] !== col[v] || orb.has(w) || no.has(w)) continue; const p = yield* seek(i, w); if (late) break; if (p) { gens.push(p); grow(); } else no.add(w); } if (late) break; count *= orb.size; }
  let swap = null, most = 0; const r = rng(n + gens.length); if (gens.length) { let p = Array.from({ length: n }, (_, i) => i); for (let t = 0; t < 160 && most < n; t++) { const q = t < gens.length ? gens[t] : (p = gens[Math.floor(r() * gens.length)].map(x => p[x])); const m = q.reduce((s, x, i) => s + (x !== i), 0); if (m > most) { most = m; swap = q.slice(); } } }
  return { count, sure: !late, swap, moved: most };
}

// ── a graph as a word ─────────────────────────────────────────────────────
// Letters and digits only: five bits a sign. dots: [{x, y, seed}] in units (±1024), lines: [a, b, arrow].
const ABC = '0123456789abcdefghijklmnopqrstuv', wide = n => Math.max(1, Math.ceil(Math.log2(Math.max(2, n * (n - 1) / 2))));
export function encode({ dots, lines }) {
  const bits = [], put = (v, k) => { while (k--) bits.push((v >> k) & 1); }, n = dots.length, any = lines.some(l => l[2]), w = wide(n);
  put(1, 3); put(n, 8); for (const d of dots) { put(Math.max(0, Math.min(1023, Math.round(d.x / 2) + 512)), 10); put(Math.max(0, Math.min(1023, Math.round(d.y / 2) + 512)), 10); put((d.seed ?? 1) & 63, 6); }
  put(lines.length, 13); put(any ? 1 : 0, 1); for (const [a, b, arrow] of lines) { const lo = Math.min(a, b), hi = Math.max(a, b); put(hi * (hi - 1) / 2 + lo, w); if (any) put(arrow ? (a < b ? 1 : 2) : 0, 2); }
  let sum = 7; for (let i = 0; i < bits.length; i++) sum = (sum * 31 + bits[i] + 1) % 1021; put(sum, 10); while (bits.length % 5) bits.push(0);
  let out = ''; for (let i = 0; i < bits.length; i += 5) out += ABC[bits.slice(i, i + 5).reduce((s, b) => s * 2 + b, 0)]; return out;
}
export function decode(str) { // null for anything that is not one of ours
  if (typeof str !== 'string' || !/^[0-9a-v]+$/i.test(str)) return null; const bits = []; for (const c of str.toLowerCase()) { const v = ABC.indexOf(c); for (let k = 4; k >= 0; k--) bits.push((v >> k) & 1); }
  let i = 0, bad = false; const get = k => { let v = 0; while (k--) { if (i >= bits.length) bad = true; v = v * 2 + (bits[i++] ?? 0); } return v; };
  if (get(3) !== 1) return null; const n = get(8), dots = []; for (let k = 0; k < n; k++) dots.push({ x: (get(10) - 512) * 2, y: (get(10) - 512) * 2, seed: get(6) });
  const m = get(13), any = get(1), lines = [], w = wide(n), had = new Set(); if (bad || m > n * (n - 1) / 2) return null;
  for (let k = 0; k < m; k++) { const p = get(w), hi = Math.floor((1 + Math.sqrt(1 + 8 * p)) / 2), lo = p - hi * (hi - 1) / 2, z = any ? get(2) : 0; if (hi >= n || had.has(p) || z === 3) return null; had.add(p); lines.push(z === 2 ? [hi, lo, true] : [lo, hi, z === 1]); }
  let sum = 7; for (let k = 0; k < i; k++) sum = (sum * 31 + bits[k] + 1) % 1021; if (get(10) !== sum || bad || bits.length - i > 4) return null;
  return { dots, lines };
}

// ── specimens. {n, edges, pos} with pos in -1..1 ──────────────────────────
const KARATE = '1 2 3 4 5 6 7 8 10 11 12 13 17 19 21 31|2 3 7 13 17 19 21 30|3 7 8 9 13 27 28 32|7 12 13|6 10|6 10 16|16||30 32 33|33||||33|32 33|32 33|||32 33|33|32 33||32 33|25 27 29 32 33|25 27 31|31|29 33|33|31 33|32 33|32 33|32 33|33';
const unit = P => { const b = box(P), k = 2 / Math.max(b.w, b.h, .01); return P.map(p => [(p.x - b.x) * k, (p.y - b.y) * k]); };
const drawn = (g, seed = 1) => ({ ...g, pos: unit(relax(g, 1000, 760, { seed, pad: 0, len: 1e9 })) });
export const specimens = {
  path: () => ({ ...G.make.path(6), pos: G.make.path(6).pos.map(([x], i) => [x, i % 2 ? .22 : -.22]) }),
  ring: () => G.make.cycle(9),
  star: () => G.make.star(8),
  wheel: () => G.make.wheel(7),
  'complete five': () => G.make.complete(5),
  'three wells': () => G.make.bipartite(3, 3),
  cube: () => ({ ...G.make.cube(), pos: [[-1, -.5], [.4, -.5], [.4, .9], [-1, .9], [-.4, -.9], [1, -.9], [1, .5], [-.4, .5]] }),
  octahedron: () => G.make.octahedron(),
  dodecahedron: () => G.make.dodecahedron(),
  petersen: () => G.make.petersen(),
  heawood: () => ({ n: 14, edges: ring(14).flatMap((_, i) => i % 2 ? [[i, (i + 1) % 14]] : [[i, (i + 1) % 14], [i, (i + 5) % 14]]), pos: ring(14, 1, .5) }),
  grid: () => G.make.grid(6, 4),
  'binary tree': () => { const g = { n: 15, edges: Array.from({ length: 14 }, (_, i) => [i >> 1, i + 1]) }; g.edges = Array.from({ length: 14 }, (_, i) => [Math.floor(i / 2), i + 1]); return { ...g, pos: unit(hang(g, 1000, 700, 0, 0).pts) }; },
  'karate club': () => drawn({ n: 34, edges: KARATE.split('|').flatMap((l, a) => l ? l.split(' ').map(b => [a, +b]) : []) }, 4),
  random: (seed = 1) => { // scattered dots, joined to whoever is close, with a few long shots
    const r = rng(seed), n = 9 + Math.floor(r() * 12), P = []; while (P.length < n) { let best = null, far = -1; for (let k = 0; k < 9; k++) { const q = [r() * 2 - 1, r() * 2 - 1], d = Math.min(9, ...P.map(p => Math.hypot(p[0] - q[0], p[1] - q[1]))); if (d > far) { far = d; best = q; } } P.push(best); }
    const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), E = G.pairs(n).sort((x, y) => d(...x) - d(...y)), reach = .9 + r() * .7; return { n, edges: E.filter(([a, b], i) => i < n * reach || r() < .025), pos: P };
  },
};
