// The mathematics, and nothing else. No DOM, no drawing.
// A graph is {n, edges}: dots are 0..n-1, a line is [a, b] or [a, b, weight].
// Every function is pure. All are covered by tests/graph.test.js.
import { cross, ring, rng } from './util.js';

export const adj = (g, directed = false) => {
  const out = Array.from({ length: g.n }, () => []);
  g.edges.forEach(([a, b, w = 1], i) => {
    out[a].push({ to: b, w, i });
    if (!directed && a !== b) out[b].push({ to: a, w, i });
  });
  return out;
};
export const degrees = g => {
  const d = Array(g.n).fill(0);
  for (const [a, b] of g.edges) { d[a]++; d[b]++; }
  return d;
};
// comp[i] = index of the clump dot i belongs to.
export function components(g) {
  const A = adj(g), comp = Array(g.n).fill(-1);
  let count = 0;
  for (let s = 0; s < g.n; s++) if (comp[s] < 0) {
    const st = [s]; comp[s] = count;
    while (st.length) for (const { to } of A[st.pop()]) if (comp[to] < 0) { comp[to] = count; st.push(to); }
    count++;
  }
  const size = Array(count).fill(0);
  comp.forEach(c => size[c]++);
  return { comp, count, size };
}
export const isConnected = g => g.n > 0 && components(g).count === 1;
export const hasCycle = g => g.edges.length > g.n - components(g).count;
export const isTree = g => isConnected(g) && g.edges.length === g.n - 1;
// Dots that hold others together all alone: with one of them away, somebody can no longer reach somebody. (The absent dot itself is one clump more.)
export const cutDots = g => { const was = components(g).count; return Array.from({ length: g.n }, (_, v) => v).filter(v => components({ n: g.n, edges: g.edges.filter(e => e[0] !== v && e[1] !== v) }).count > was + 1); };

// Ripple outwards. dist = Infinity when unreachable. order = visiting order. via = line used to arrive.
export function bfs(g, s, directed = false) {
  const A = adj(g, directed), dist = Array(g.n).fill(Infinity), prev = Array(g.n).fill(-1), via = Array(g.n).fill(-1), order = [s];
  dist[s] = 0;
  for (let k = 0; k < order.length; k++) for (const { to, i } of A[order[k]]) if (dist[to] === Infinity) {
    dist[to] = dist[order[k]] + 1; prev[to] = order[k]; via[to] = i; order.push(to);
  }
  return { dist, prev, via, order };
}
// Burrow. order = visiting order; steps = every move including walking back: {from, to, back}.
export function dfs(g, s, directed = false) {
  const A = adj(g, directed), seen = Array(g.n).fill(false), prev = Array(g.n).fill(-1), order = [], steps = [];
  const go = v => {
    seen[v] = true; order.push(v);
    for (const { to, i } of A[v]) if (!seen[to]) {
      prev[to] = v; steps.push({ from: v, to, i, back: false }); go(to); steps.push({ from: to, to: v, i, back: true });
    }
  };
  go(s);
  return { order, prev, steps };
}
export function dijkstra(g, s, directed = false) {
  const A = adj(g, directed), dist = Array(g.n).fill(Infinity), prev = Array(g.n).fill(-1), via = Array(g.n).fill(-1), done = Array(g.n).fill(false), order = [];
  dist[s] = 0;
  for (;;) {
    let v = -1;
    for (let i = 0; i < g.n; i++) if (!done[i] && dist[i] < Infinity && (v < 0 || dist[i] < dist[v])) v = i;
    if (v < 0) break;
    done[v] = true; order.push(v);
    for (const { to, w, i } of A[v]) if (dist[v] + w < dist[to]) { dist[to] = dist[v] + w; prev[to] = v; via[to] = i; }
  }
  return { dist, prev, via, order };
}
// Dots along the best route, or null. weighted=false counts lines.
export function shortestPath(g, s, t, { weighted = false, directed = false } = {}) {
  const { dist, prev } = weighted ? dijkstra(g, s, directed) : bfs(g, s, directed);
  if (dist[t] === Infinity) return null;
  const out = [t];
  while (out[0] !== s) out.unshift(prev[out[0]]);
  return out;
}
export function distances(g) { return Array.from({ length: g.n }, (_, i) => bfs(g, i).dist); }
export const eccentricity = g => distances(g).map(r => Math.max(...r));
export const diameter = g => g.n ? Math.max(...eccentricity(g)) : 0;
export function averageDistance(g) {
  const D = distances(g); let s = 0, c = 0;
  for (let i = 0; i < g.n; i++) for (let j = i + 1; j < g.n; j++) if (D[i][j] < Infinity) { s += D[i][j]; c++; }
  return c ? s / c : 0;
}

// Cross every line once. Dots with no lines are ignored.
export function euler(g) {
  const d = degrees(g), odd = d.map((x, i) => x % 2 ? i : -1).filter(i => i >= 0);
  const used = d.map((x, i) => x ? i : -1).filter(i => i >= 0), { comp } = components(g);
  const oneClump = used.every(i => comp[i] === comp[used[0]]);
  return { odd, path: oneClump && odd.length <= 2, circuit: oneClump && odd.length === 0 };
}
// The walk itself: {dots, lines}, or null. Hierholzer.
export function eulerWalk(g, start) {
  const e = euler(g);
  if (!e.path || !g.edges.length) return null;
  if (start === undefined) start = e.odd[0] ?? g.edges[0][0];
  if (e.odd.length && !e.odd.includes(start)) return null;
  const A = adj(g), used = new Set(), st = [[start, -1]], dots = [], lines = [];
  while (st.length) {
    const [v, came] = st[st.length - 1];
    while (A[v].length && used.has(A[v][A[v].length - 1].i)) A[v].pop();
    if (A[v].length) { const { to, i } = A[v].pop(); used.add(i); st.push([to, i]); }
    else { st.pop(); dots.push(v); if (came >= 0) lines.push(came); }
  }
  return lines.length === g.edges.length ? { dots: dots.reverse(), lines: lines.reverse() } : null;
}
// Visit every dot once. Backtracking, fewest-options-first. prefix = already walked.
export function hamilton(g, { loop = false, prefix = [], limit = 2e6 } = {}) {
  const A = adj(g).map(l => [...new Set(l.map(x => x.to))]), seen = Array(g.n).fill(false), path = [];
  let budget = limit;
  const free = v => A[v].reduce((c, u) => c + !seen[u], 0);
  const go = v => {
    if (--budget < 0) return false;
    seen[v] = true; path.push(v);
    if (path.length === g.n) { if (!loop || g.n < 3 ? true : A[v].includes(path[0])) return true; }
    else for (const u of A[v].filter(u => !seen[u]).sort((a, b) => free(a) - free(b))) if (go(u)) return true;
    seen[v] = false; path.pop();
    return false;
  };
  if (prefix.length) {
    for (const v of prefix.slice(0, -1)) { seen[v] = true; path.push(v); }
    return go(prefix[prefix.length - 1]) ? path : null;
  }
  for (let s = 0; s < (loop ? 1 : g.n); s++) if (go(s)) return path;
  return null;
}

// Paint with k colours so no line joins equals. fixed[i] = colour already chosen, or -1. Returns colours or null.
export function kColour(g, k, fixed = []) {
  const A = adj(g), c = Array.from({ length: g.n }, (_, i) => fixed[i] ?? -1);
  for (const [a, b] of g.edges) if (a === b || (c[a] >= 0 && c[a] === c[b])) return null;
  const options = v => { const no = new Set(A[v].map(x => c[x.to])); return Array.from({ length: k }, (_, i) => i).filter(i => !no.has(i)); };
  const go = () => {
    let v = -1, best = null;
    for (let i = 0; i < g.n; i++) if (c[i] < 0) { const o = options(i); if (!best || o.length < best.length) { v = i; best = o; } }
    if (v < 0) return true;
    for (const o of best) { c[v] = o; if (go()) return true; }
    c[v] = -1; return false;
  };
  return go() ? c : null;
}
export function chromatic(g) { for (let k = g.n ? 1 : 0; ; k++) if (kColour(g, k)) return k; }
export const conflicts = (g, c) => g.edges.map((e, i) => c[e[0]] >= 0 && c[e[0]] === c[e[1]] ? i : -1).filter(i => i >= 0);
// Take the least attached dot off, again and again. Returns the order they left in, and width: the most lines anybody still held on leaving.
// Put back in reverse, every dot meets at most width neighbours, so width + 1 colours are plenty. On flat ground width never passes 5.
export function peel(g) {
  const A = adj(g), d = A.map(l => l.length), gone = Array(g.n).fill(false), order = []; let width = 0;
  while (order.length < g.n) { let v = -1; for (let i = 0; i < g.n; i++) if (!gone[i] && (v < 0 || d[i] < d[v])) v = i; gone[v] = true; order.push(v); width = Math.max(width, d[v]); for (const x of A[v]) d[x.to]--; }
  return { order, width };
}
// Every line becomes a dot; two are joined when the lines met. Painting lines is painting the dots of this.
export const lineGraph = g => ({ n: g.edges.length, edges: pairs(g.edges.length).filter(([i, j]) => { const [a, b] = g.edges[i], [c, d] = g.edges[j]; return a === c || a === d || b === c || b === d; }) });

// Two sides, or the odd loop that forbids it: {side} or {side: null, oddLoop: [dots]}.
export function bipartite(g) {
  const A = adj(g), side = Array(g.n).fill(-1), prev = Array(g.n).fill(-1), depth = Array(g.n).fill(0);
  for (let s = 0; s < g.n; s++) if (side[s] < 0) {
    side[s] = 0; const q = [s];
    for (let k = 0; k < q.length; k++) for (const { to } of A[q[k]]) {
      if (side[to] < 0) { side[to] = 1 - side[q[k]]; prev[to] = q[k]; depth[to] = depth[q[k]] + 1; q.push(to); }
      else if (side[to] === side[q[k]]) {
        let a = q[k], b = to; const L = [a], R = [b];
        while (a !== b) { if (depth[a] >= depth[b]) { a = prev[a]; L.push(a); } else { b = prev[b]; R.push(b); } }
        L.pop();
        return { side: null, oddLoop: [...L, ...R.reverse()] };
      }
    }
  }
  return { side };
}
// Biggest pairing between two sides. Returns mate[i] or -1.
export function matching(g) {
  const { side } = bipartite(g); if (!side) return null;
  const A = adj(g), mate = Array(g.n).fill(-1);
  for (let s = 0; s < g.n; s++) if (side[s] === 0) {
    const seen = new Set();
    const go = v => A[v].some(({ to }) => !seen.has(to) && (seen.add(to), mate[to] < 0 || go(mate[to])) && (mate[to] = v, mate[v] = to, true));
    go(s);
  }
  return mate;
}
// Cheapest way to keep everyone together. Returns indices of lines, in the order greedy takes them.
export function mst(g) {
  const up = Array.from({ length: g.n }, (_, i) => i), find = x => up[x] === x ? x : (up[x] = find(up[x]));
  return g.edges.map((e, i) => i).sort((i, j) => (g.edges[i][2] ?? 1) - (g.edges[j][2] ?? 1) || i - j)
    .filter(i => { const a = find(g.edges[i][0]), b = find(g.edges[i][1]); return a !== b && ((up[a] = b), true); });
}
// Directed pipes with capacity [a,b,c]. Returns {value, flow: per line, cut: line indices, side: dots reachable from s}.
export function maxFlow(g, s, t) {
  const flow = Array(g.edges.length).fill(0); let value = 0, reach;
  for (;;) {
    const from = Array(g.n).fill(null); from[s] = { v: -1 }; const q = [s];
    for (let k = 0; k < q.length; k++) g.edges.forEach(([a, b, c = 1], i) => {
      if (a === q[k] && !from[b] && flow[i] < c) { from[b] = { v: a, i, d: 1, r: c - flow[i] }; q.push(b); }
      if (b === q[k] && !from[a] && flow[i] > 0) { from[a] = { v: b, i, d: -1, r: flow[i] }; q.push(a); }
    });
    if (!from[t]) { reach = from.map(Boolean); break; }
    let r = Infinity;
    for (let v = t; v !== s; v = from[v].v) r = Math.min(r, from[v].r);
    for (let v = t; v !== s; v = from[v].v) flow[from[v].i] += from[v].d * r;
    value += r;
  }
  return { value, flow, side: reach, cut: g.edges.map((e, i) => reach[e[0]] && !reach[e[1]] ? i : -1).filter(i => i >= 0) };
}
// An order in which every arrow points forward, or null if arrows chase their tail.
export function topo(g) {
  const need = Array(g.n).fill(0), A = adj(g, true); g.edges.forEach(e => need[e[1]]++);
  const q = need.map((d, i) => d ? -1 : i).filter(i => i >= 0);
  for (let k = 0; k < q.length; k++) for (const { to } of A[q[k]]) if (!--need[to]) q.push(to);
  return q.length === g.n ? q : null;
}
// Obeying arrows: comp[i] = the group in which everyone can reach everyone, and come back. Groups are numbered so that arrows between them lead from low to high.
export function strongComponents(g) {
  const A = adj(g, true), B = adj({ n: g.n, edges: g.edges.map(([a, b]) => [b, a]) }, true), seen = Array(g.n).fill(false), comp = Array(g.n).fill(-1), done = [];
  const go = v => { seen[v] = true; for (const { to } of A[v]) if (!seen[to]) go(to); done.push(v); }; for (let v = 0; v < g.n; v++) if (!seen[v]) go(v);
  let count = 0; const back = v => { comp[v] = count; for (const { to } of B[v]) if (comp[to] < 0) back(to); }; for (const v of done.reverse()) if (comp[v] < 0) { back(v); count++; }
  return { comp, count };
}
export const isStrong = g => g.n > 0 && strongComponents(g).count === 1;
// Lines with no way round them: without one of these, a clump falls in two.
export const bridges = g => { const was = components(g).count; return g.edges.map((_, i) => i).filter(i => components({ n: g.n, edges: g.edges.filter((_, k) => k !== i) }).count > was); };
// One walk that obeys every arrow, uses every arrow and comes home: {dots, lines}, or null. Short, not shortest.
export function roundTrip(g, start = 0) {
  if (!isStrong(g)) return null; const A = adj(g, true), left = new Set(g.edges.keys()), dots = [start], lines = []; let at = start;
  const goto = t => { const { prev, via } = bfs(g, at, true), P = []; for (let v = t; v !== at; v = prev[v]) P.unshift([via[v], v]); for (const [i, v] of P) { lines.push(i); dots.push(v); left.delete(i); } at = t; };
  while (left.size) { const { dist } = bfs(g, at, true), i = [...left].reduce((b, k) => dist[g.edges[k][0]] < dist[g.edges[b][0]] ? k : b); goto(g.edges[i][0]); if (left.delete(i)) { lines.push(i); at = g.edges[i][1]; dots.push(at); } }
  goto(start); return { dots, lines };
}
// Share of time a wandering dot spends at each place.
export function pagerank(g, damp = .85, rounds = 100) {
  const A = adj(g, true); let p = Array(g.n).fill(1 / g.n);
  for (let r = 0; r < rounds; r++) {
    const q = Array(g.n).fill((1 - damp) / g.n);
    A.forEach((l, i) => l.length ? l.forEach(x => q[x.to] += damp * p[i] / l.length) : q.forEach((_, j) => q[j] += damp * p[i] / g.n));
    p = q;
  }
  return p;
}
// Pairs of straight lines that cross, given pts [{x,y}]. Lines sharing a dot never count.
export function crossings(g, pts) {
  const out = [];
  for (let i = 0; i < g.edges.length; i++) for (let j = i + 1; j < g.edges.length; j++) {
    const [a, b] = g.edges[i], [c, d] = g.edges[j];
    if (a === c || a === d || b === c || b === d) continue;
    const p = cross(pts[a], pts[b], pts[c], pts[d]);
    if (p) out.push({ i, j, x: p.x, y: p.y });
  }
  return out;
}
// Lines sorted into blocks: two lines share a block when some ring uses both. Returns lists of line indices.
export function blocks(g) {
  const A = adj(g), at = Array(g.n).fill(-1), low = [], st = [], out = []; let k = 0;
  const go = (v, came) => { at[v] = low[v] = k++; for (const { to, i } of A[v]) { if (i === came || to === v) continue; if (at[to] < 0) { const mark = st.length; st.push(i); go(to, i); low[v] = Math.min(low[v], low[to]); if (low[to] >= at[v]) out.push(st.splice(mark)); } else if (at[to] < at[v]) { st.push(i); low[v] = Math.min(low[v], at[to]); } } };
  for (let v = 0; v < g.n; v++) if (at[v] < 0) go(v, -1); return out;
}
// Lay a graph flat: its rooms, each a ring of dots (the outside is one of them), or null if every drawing crosses. Asks for one block without doubled lines.
// Start with any ring; whatever is not drawn yet must fit whole into one room, so put the fussiest piece first, one path at a time. (Demoucron, Malgrange and Pertuiset, 1964)
export function flatRooms(g) {
  if (g.edges.length < 3) return null; const A = adj(g), [a, b] = g.edges[0], ringed = shortestPath({ n: g.n, edges: g.edges.slice(1) }, a, b); if (!ringed) return null; if (g.edges.length > 3 * g.n - 6) return null;
  const R = [ringed, ringed.slice()], on = new Set(ringed), key = (x, y) => x < y ? x * g.n + y : y * g.n + x, done = new Set(ringed.map((x, i) => key(x, ringed[(i + 1) % ringed.length])));
  while (done.size < g.edges.length) {
    const bits = g.edges.filter(([x, y]) => on.has(x) && on.has(y) && !done.has(key(x, y))).map(([x, y]) => ({ touch: [x, y], mine: null })), seen = new Set(on);
    for (let s = 0; s < g.n; s++) if (!seen.has(s) && A[s].length) { const mine = new Set([s]), touch = new Set(), q = [s]; seen.add(s); while (q.length) for (const { to } of A[q.pop()]) if (on.has(to)) touch.add(to); else if (!seen.has(to)) { seen.add(to); mine.add(to); q.push(to); } bits.push({ touch: [...touch], mine }); }
    let pick = null; for (const p of bits) { p.fits = R.filter(r => p.touch.every(x => r.includes(x))); if (!p.fits.length || p.touch.length < 2) return null; if (!pick || p.fits.length < pick.fits.length) pick = p; }
    const [x, y] = pick.touch, P = pick.mine ? shortestPath({ n: g.n, edges: g.edges.filter(([u, v]) => [u, v].every(z => pick.mine.has(z) || z === x || z === y) && !(on.has(u) && on.has(v))) }, x, y) : [x, y];
    const r = pick.fits[0], t = r.indexOf(x), turned = [...r.slice(t), ...r.slice(0, t)], c = turned.indexOf(y), mid = P.slice(1, -1); R.splice(R.indexOf(r), 1, [...turned.slice(0, c + 1), ...mid.slice().reverse()], [...turned.slice(c), x, ...mid]);
    P.forEach((v, i) => { on.add(v); if (i) done.add(key(P[i - 1], v)); });
  } return R;
}
// Can it be drawn without crossings? Exactly when every block can.
export function planar(g) {
  const seen = new Set(), E = g.edges.filter(([a, b]) => { const k = Math.min(a, b) + ',' + Math.max(a, b); return a !== b && !seen.has(k) && seen.add(k); });
  return blocks({ n: g.n, edges: E }).every(B => { if (B.length < 9) return true; const id = new Map(), at = v => id.get(v) ?? (id.set(v, id.size), id.size - 1), e = B.map(i => [at(E[i][0]), at(E[i][1])]); return !!flatRooms({ n: id.size, edges: e }); });
}
// Squeeze line i to nothing: its two dots become one, doubled lines become one. was[v] = the new number of old dot v.
export function squeeze(g, i) {
  const [a, b] = g.edges[i], lo = Math.min(a, b), hi = Math.max(a, b), was = Array.from({ length: g.n }, (_, v) => v === hi ? lo : v > hi ? v - 1 : v), seen = new Set();
  return { n: a === b ? g.n : g.n - 1, was: a === b ? was.map((_, v) => v) : was, edges: g.edges.map(([x, y]) => a === b ? [x, y] : [was[x], was[y]]).filter(([x, y]) => { const k = Math.min(x, y) + ',' + Math.max(x, y); return x !== y && !seen.has(k) && seen.add(k); }) };
}
// Is h (in one piece) still inside g, for somebody who may squeeze lines short and drop dots and lines? Returns for each dot of h the dots of g that shrink into it, or null. For small graphs: it tries everything.
export function minor(g, h) {
  const { comp, count } = components(g), want = new Set(h.edges.flatMap(([a, b]) => [a + ',' + b, b + ',' + a])), need = degrees(h);
  for (let c = 0; c < count; c++) {
    const all = comp.map((x, v) => x === c ? v : -1).filter(v => v >= 0), E = g.edges.filter(([a, b]) => comp[a] === c && a !== b), tried = new Set(); if (all.length < h.n || E.length < h.edges.length) continue;
    const inside = (n, own, L) => { const near = Array.from({ length: n }, () => new Set()); for (const [a, b] of L) { near[a].add(b); near[b].add(a); } const map = [], go = i => { if (i === h.n) return true; for (let v = 0; v < n; v++) if (!map.includes(v) && near[v].size >= need[i]) { let ok = true; for (let k = 0; ok && k < i; k++) ok = !want.has(i + ',' + k) || near[v].has(map[k]); if (ok) { map[i] = v; if (go(i + 1)) return true; map.length = i; } } return false; }; return go(0) ? map.map(v => own[v]) : null; };
    const shrink = (own, from) => { // own: clumps of dots. Lines are squeezed in rising order, so no two routes to the same clumps are both walked
      if (own.length === h.n) { const key = own.map(o => o.join()).join('|'); if (tried.has(key)) return null; tried.add(key); const at = new Map(own.flatMap((o, k) => o.map(v => [v, k]))); return inside(own.length, own, E.map(([a, b]) => [at.get(a), at.get(b)]).filter(([a, b]) => a !== b)); }
      for (let i = from; i < E.length; i++) { const x = own.find(o => o.includes(E[i][0])), y = own.find(o => o.includes(E[i][1])); if (x === y) continue; const r = shrink([...own.filter(o => o !== x && o !== y), [...x, ...y].sort((p, q) => p - q)].sort((p, q) => p[0] - q[0]), i + 1); if (r) return r; } return null;
    }; const r = shrink(all.map(v => [v]), 0); if (r) return r;
  } return null;
}
// A renaming that turns g into h (map[i] = dot of h), or null.
export function isomorphism(g, h) {
  if (g.n !== h.n || g.edges.length !== h.edges.length) return null;
  const M = x => { const m = Array.from({ length: x.n }, () => Array(x.n).fill(0)); x.edges.forEach(([a, b]) => { m[a][b]++; if (a !== b) m[b][a]++; }); return m; };
  const P = M(g), Q = M(h), dg = degrees(g), dh = degrees(h), map = Array(g.n).fill(-1), used = Array(g.n).fill(false);
  if ([...dg].sort().join() !== [...dh].sort().join()) return null;
  const go = i => {
    if (i === g.n) return true;
    for (let j = 0; j < g.n; j++) if (!used[j] && dg[i] === dh[j]) {
      let ok = P[i][i] === Q[j][j];
      for (let k = 0; ok && k < i; k++) ok = P[i][k] === Q[j][map[k]];
      if (ok) { map[i] = j; used[j] = true; if (go(i + 1)) return true; used[j] = false; map[i] = -1; }
    }
    return false;
  };
  return go(0) ? map : null;
}
export const triangles = g => {
  const has = new Set(g.edges.map(([a, b]) => a < b ? a + ',' + b : b + ',' + a)), out = [];
  for (let a = 0; a < g.n; a++) for (let b = a + 1; b < g.n; b++) if (has.has(a + ',' + b)) for (let c = b + 1; c < g.n; c++) if (has.has(a + ',' + c) && has.has(b + ',' + c)) out.push([a, b, c]);
  return out;
};

// The same dots with every line gone and every missing line there. A bunch of friends in one is a bunch of strangers in the other.
export function complement(g) { const has = new Set(g.edges.flatMap(([a, b]) => [a + ',' + b, b + ',' + a])); return { ...g, edges: pairs(g.n).filter(([a, b]) => !has.has(a + ',' + b)) }; }
// Every bunch in which all know all and which nobody else could join, biggest first (Bron and Kerbosch). Nobody knows a way that stays quick when g is big.
export function cliques(g) {
  const A = Array.from({ length: g.n }, () => new Set()), out = []; for (const [a, b] of g.edges) if (a !== b) { A[a].add(b); A[b].add(a); }
  const go = (R, P, X) => { // R: chosen, P: could still join, X: could join, but those bunches were counted already
    if (!P.length) { if (!X.length && R.length) out.push(R.sort((a, b) => a - b)); return; }
    const know = (L, v) => L.filter(w => A[v].has(w)), hub = [...P, ...X].reduce((b, v) => know(P, v).length > know(P, b).length ? v : b);
    for (const v of P.filter(w => !A[hub].has(w))) { go([...R, v], know(P, v), know(X, v)); P = P.filter(w => w !== v); X = [...X, v]; } };
  go([], Array.from({ length: g.n }, (_, i) => i), []); return out.sort((a, b) => b.length - a.length);
}

// ── Famous graphs. Each returns {n, edges, pos}; pos are [x, y] in -1..1.
export const make = {
  complete: n => ({ n, edges: pairs(n), pos: ring(n) }),
  cycle: n => ({ n, edges: ring(n).map((_, i) => [i, (i + 1) % n]), pos: ring(n) }),
  path: n => ({ n, edges: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]), pos: Array.from({ length: n }, (_, i) => [n > 1 ? -1 + 2 * i / (n - 1) : 0, 0]) }),
  star: n => ({ n: n + 1, edges: Array.from({ length: n }, (_, i) => [0, i + 1]), pos: [[0, 0], ...ring(n)] }),
  wheel: n => ({ n: n + 1, edges: [...Array.from({ length: n }, (_, i) => [0, i + 1]), ...Array.from({ length: n }, (_, i) => [i + 1, (i + 1) % n + 1])], pos: [[0, 0], ...ring(n)] }),
  grid: (w, h) => {
    const edges = [], pos = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; pos.push([w > 1 ? -1 + 2 * x / (w - 1) : 0, h > 1 ? -1 + 2 * y / (h - 1) : 0]);
      if (x + 1 < w) edges.push([i, i + 1]); if (y + 1 < h) edges.push([i, i + w]);
    }
    return { n: w * h, edges, pos };
  },
  bipartite: (a, b) => {
    const edges = [], pos = [];
    for (let i = 0; i < a; i++) pos.push([a > 1 ? -1 + 2 * i / (a - 1) : 0, -.7]);
    for (let j = 0; j < b; j++) { pos.push([b > 1 ? -1 + 2 * j / (b - 1) : 0, .7]); for (let i = 0; i < a; i++) edges.push([i, a + j]); }
    return { n: a + b, edges, pos };
  },
  petersen: () => ({ n: 10, edges: [0, 1, 2, 3, 4].flatMap(i => [[i, (i + 1) % 5], [i, i + 5], [i + 5, (i + 2) % 5 + 5]]), pos: [...ring(5), ...ring(5, .5)] }),
  cube: () => ({ n: 8, edges: [0, 1, 2, 3].flatMap(i => [[i, (i + 1) % 4], [i + 4, (i + 1) % 4 + 4], [i, i + 4]]), pos: [...ring(4, 1, .5), ...ring(4, .45, .5)] }),
  dodecahedron: () => ({ // outer 5, two middle fives, inner 5
    n: 20, edges: [0, 1, 2, 3, 4].flatMap(i => [[i, (i + 1) % 5], [i, i + 5], [i + 5, i + 10], [i + 10, (i + 1) % 5 + 5], [i + 10, i + 15], [i + 15, (i + 1) % 5 + 15]]),
    pos: [...ring(5), ...ring(5, .72), ...ring(5, .6, .5), ...ring(5, .3, .5)],
  }),
  octahedron: () => ({ n: 6, edges: pairs(6).filter(([a, b]) => b - a !== 3), pos: [...ring(6)] }),
  random: (n, p, seed = 1) => {
    const r = rng(seed); return { n, edges: pairs(n).filter(() => r() < p), pos: Array.from({ length: n }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + .5) / n); return [Math.cos(a) * q, Math.sin(a) * q]; }) };
  },
  knight: (w, h) => {
    const edges = [], g = make.grid(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of [[1, 2], [2, 1], [-1, 2], [-2, 1]]) {
      const X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y < h) edges.push([y * w + x, Y * w + X]);
    }
    return { n: w * h, edges, pos: g.pos };
  },
};
export function pairs(n) { const o = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) o.push([a, b]); return o; }
