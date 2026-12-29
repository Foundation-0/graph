import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import { rng, shuffle } from '../js/util.js';
const { make } = G;
const rand = (n, p, s) => make.random(n, p, s);

test('hands: the sum of degrees is twice the lines', () => {
  for (let s = 1; s < 40; s++) { const g = rand(9, .4, s); assert.equal(G.degrees(g).reduce((a, b) => a + b, 0), 2 * g.edges.length); }
});
test('famous graphs have the right size', () => {
  const size = g => [g.n, g.edges.length, g.pos.length];
  assert.deepEqual(size(make.petersen()), [10, 15, 10]);
  assert.deepEqual(size(make.cube()), [8, 12, 8]);
  assert.deepEqual(size(make.dodecahedron()), [20, 30, 20]);
  assert.deepEqual(size(make.octahedron()), [6, 12, 6]);
  assert.deepEqual(size(make.knight(3, 4)), [12, 14, 12]);
  for (const g of [make.petersen(), make.cube(), make.dodecahedron()]) assert.ok(G.degrees(g).every(d => d === 3));
});
test('flat drawings really are flat', () => {
  for (const g of [make.cube(), make.dodecahedron(), make.wheel(6), make.grid(4, 4)]) assert.equal(G.crossings(g, g.pos.map(([x, y]) => ({ x, y }))).length, 0);
  assert.ok(G.crossings(make.petersen(), make.petersen().pos.map(([x, y]) => ({ x, y }))).length > 0);
});
test('euler walks use every line exactly once', () => {
  let found = 0;
  for (let s = 1; s < 400; s++) {
    const g = rand(6, .5, s), w = G.eulerWalk(g), can = G.euler(g).path && g.edges.length > 0;
    assert.equal(!!w, can);
    if (!w) continue;
    found++;
    assert.equal(new Set(w.lines).size, g.edges.length);
    w.lines.forEach((l, i) => assert.deepEqual([...g.edges[l]].sort(), [w.dots[i], w.dots[i + 1]].sort()));
  }
  assert.ok(found > 20);
  const konigsberg = { n: 4, edges: [[0, 1], [0, 1], [1, 2], [1, 2], [0, 3], [1, 3], [2, 3]] };
  assert.equal(G.eulerWalk(konigsberg), null);
  assert.equal(G.euler(konigsberg).odd.length, 4);
});
test('hamilton agrees with trying every order', () => {
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const all = perms([0, 1, 2, 3, 4, 5]);
  for (let s = 1; s < 60; s++) {
    const g = rand(6, .4, s), has = (a, b) => g.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const good = all.filter(p => p.every((v, i) => !i || has(p[i - 1], v)));
    assert.equal(!!G.hamilton(g), good.length > 0);
    assert.equal(!!G.hamilton(g, { loop: true }), good.some(p => has(p[0], p[5])));
  }
  assert.equal(G.hamilton(make.petersen(), { loop: true }), null);
  assert.ok(G.hamilton(make.petersen()));
  assert.ok(G.hamilton(make.dodecahedron(), { loop: true }));
  assert.ok(G.hamilton(make.knight(3, 4)));
});
test('colouring', () => {
  assert.equal(G.chromatic(make.cycle(5)), 3);
  assert.equal(G.chromatic(make.cycle(6)), 2);
  assert.equal(G.chromatic(make.complete(5)), 5);
  assert.equal(G.chromatic(make.petersen()), 3);
  assert.equal(G.chromatic(make.wheel(5)), 4);
  for (let s = 1; s < 30; s++) { const g = rand(8, .5, s), k = G.chromatic(g); assert.equal(G.conflicts(g, G.kColour(g, k)).length, 0); assert.equal(G.kColour(g, k - 1), null); }
});
test('two sides exactly when two colours suffice; otherwise an odd loop is shown', () => {
  for (let s = 1; s < 200; s++) {
    const g = rand(7, .3, s), b = G.bipartite(g);
    assert.equal(!!b.side, !!G.kColour(g, 2));
    if (!b.side) {
      assert.equal(b.oddLoop.length % 2, 1); assert.equal(new Set(b.oddLoop).size, b.oddLoop.length);
      b.oddLoop.forEach((v, i) => { const u = b.oddLoop[(i + 1) % b.oddLoop.length]; assert.ok(g.edges.some(e => e.includes(u) && e.includes(v))); });
    }
  }
});
test('matching equals flow', () => {
  const r = rng(3);
  for (let k = 0; k < 60; k++) {
    const edges = []; for (let a = 0; a < 5; a++) for (let b = 5; b < 10; b++) if (r() < .3) edges.push([a, b]);
    const g = { n: 10, edges }, m = G.matching(g), size = m.filter(x => x >= 0).length / 2;
    m.forEach((x, i) => x >= 0 && assert.equal(m[x], i));
    const f = G.maxFlow({ n: 12, edges: [...edges, ...[0, 1, 2, 3, 4].map(i => [10, i, 1]), ...[5, 6, 7, 8, 9].map(i => [i, 11, 1])] }, 10, 11);
    assert.equal(size, f.value);
  }
});
test('the biggest flow equals the smallest cut', () => {
  const r = rng(9);
  for (let k = 0; k < 60; k++) {
    const edges = []; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if (a !== b && r() < .4) edges.push([a, b, 1 + Math.floor(r() * 5)]);
    const g = { n: 6, edges }, f = G.maxFlow(g, 0, 5);
    assert.equal(f.value, f.cut.reduce((s, i) => s + edges[i][2], 0));
    let best = Infinity;
    for (let m = 0; m < 64; m++) if (m & 1 && !(m & 32)) best = Math.min(best, edges.reduce((s, [a, b, c]) => s + ((m >> a & 1) && !(m >> b & 1) ? c : 0), 0));
    assert.equal(f.value, best);
  }
});
test('cheapest tree is cheapest', () => {
  const r = rng(4);
  for (let k = 0; k < 30; k++) {
    const g = { n: 5, edges: G.pairs(5).map(([a, b]) => [a, b, 1 + Math.floor(r() * 9)]) }, cost = l => l.reduce((s, i) => s + g.edges[i][2], 0);
    let best = Infinity;
    for (let m = 0; m < 1024; m++) { const l = g.edges.map((_, i) => i).filter(i => m >> i & 1); if (l.length === 4 && G.isTree({ n: 5, edges: l.map(i => g.edges[i]) })) best = Math.min(best, cost(l)); }
    assert.equal(cost(G.mst(g)), best);
  }
});
test('dijkstra with equal weights is a ripple; paths are real', () => {
  for (let s = 1; s < 30; s++) { const g = rand(9, .3, s); assert.deepEqual(G.dijkstra(g, 0).dist, G.bfs(g, 0).dist); }
  const g = { n: 4, edges: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 9]] };
  assert.deepEqual(G.shortestPath(g, 0, 3, { weighted: true }), [0, 1, 2, 3]);
  assert.deepEqual(G.shortestPath(g, 0, 3), [0, 3]);
});
test('disguises', () => {
  for (let s = 1; s < 30; s++) {
    const g = rand(8, .4, s), p = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rng(s)), h = { n: 8, edges: g.edges.map(([a, b]) => [p[a], p[b]]) }, m = G.isomorphism(g, h);
    assert.ok(m);
    g.edges.forEach(([a, b]) => assert.ok(h.edges.some(e => e.includes(m[a]) && e.includes(m[b]))));
  }
  const prism = { n: 6, edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]] };
  assert.equal(G.isomorphism(prism, make.bipartite(3, 3)), null);
});
test('arrows', () => {
  const g = { n: 4, edges: [[3, 1], [1, 0], [3, 2], [2, 0]] }, o = G.topo(g);
  g.edges.forEach(([a, b]) => assert.ok(o.indexOf(a) < o.indexOf(b)));
  assert.equal(G.topo({ n: 3, edges: [[0, 1], [1, 2], [2, 0]] }), null);
  assert.ok(Math.abs(G.pagerank(g).reduce((a, b) => a + b) - 1) < 1e-9);
});
test('one-way streets trap nobody exactly when no line is a bridge', () => {
  let yes = 0, no = 0;
  for (let s = 1; s < 60; s++) {
    const g = rand(6, .42, s), m = g.edges.length; if (!G.isConnected(g) || m > 9) continue; let can = false;
    for (let k = 0; k < 2 ** m; k++) {
      const h = { n: 6, edges: g.edges.map(([a, b], i) => k >> i & 1 ? [b, a] : [a, b]) }, D = h.edges.length ? Array.from({ length: 6 }, (_, i) => G.bfs(h, i, true).dist) : [], all = D.every(r => r.every(x => x < Infinity)), { comp } = G.strongComponents(h), w = G.roundTrip(h, k % 6);
      assert.equal(G.isStrong(h), all); assert.ok(h.edges.every(([a, b]) => comp[a] <= comp[b])); for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) assert.equal(comp[a] === comp[b], D[a][b] < Infinity && D[b][a] < Infinity);
      assert.equal(!!w, all); if (w) { assert.equal(new Set(w.lines).size, m); assert.equal(w.dots[0], w.dots.at(-1)); w.lines.forEach((l, i) => assert.deepEqual(h.edges[l].slice(0, 2), [w.dots[i], w.dots[i + 1]])); } can ||= all;
    }
    assert.equal(can, G.bridges(g).length === 0); can ? yes++ : no++;
  }
  assert.ok(yes > 3 && no > 3);
});
test('everyone dances with everyone: an odd crowd needs as many songs as one more guest would', () => {
  for (const [n, songs] of [[2, 1], [3, 3], [4, 3], [5, 5], [6, 5]]) assert.equal(G.chromatic(G.lineGraph(make.complete(n))), songs);
  for (let s = 1; s < 40; s++) { const g = rand(6, .5, s), L = G.lineGraph(g), d = G.degrees(g), most = Math.max(...d), k = G.chromatic(L); assert.equal(L.edges.length, d.reduce((x, y) => x + y * (y - 1) / 2, 0)); if (g.edges.length) assert.ok(k === most || k === most + 1); } // Vizing, 1964
});
test('six dots cannot avoid a one-coloured triangle; five can', () => {
  const avoid = n => { const E = G.pairs(n); for (let m = 0; m < 2 ** E.length; m++) if (![0, 1].some(c => G.triangles({ n, edges: E.filter((_, i) => (m >> i & 1) === c) }).length)) return true; return false; };
  assert.equal(avoid(5), true); assert.equal(avoid(6), false);
});
test('weak points: a line is a bridge exactly when it is on no loop; a cut dot stands between two others', () => {
  for (let s = 1; s < 120; s++) {
    const g = rand(8, .3, s), B = G.bridges(g), C = G.cutDots(g), D = G.distances(g);
    g.edges.forEach(([a, b], i) => assert.equal(B.includes(i), G.shortestPath({ n: 8, edges: g.edges.filter((_, j) => j !== i) }, a, b) === null));
    for (let v = 0; v < 8; v++) { const h = G.distances({ n: 8, edges: g.edges.filter(e => !e.includes(v)) }); assert.equal(C.includes(v), G.pairs(8).some(([a, b]) => a !== v && b !== v && D[a][b] < Infinity && h[a][b] === Infinity)); }
  }
  assert.equal(G.bridges(make.path(5)).length, 4); assert.deepEqual(G.cutDots(make.path(4)), [1, 2]); assert.deepEqual(G.bridges({ n: 2, edges: [[0, 1], [0, 1]] }), []); assert.deepEqual(G.cutDots(make.cycle(5)), []);
});
test('flat or not: laying flat, counting rooms, and the two culprits all agree', () => {
  const K5 = make.complete(5), K33 = make.bipartite(3, 3); let flat = 0, not = 0;
  for (const [g, yes] of [[K5, false], [K33, false], [make.petersen(), false], [make.complete(4), true], [make.cube(), true], [make.dodecahedron(), true], [make.octahedron(), true], [make.grid(4, 4), true], [make.knight(4, 4), false], [make.wheel(7), true], [make.path(6), true], [{ n: 3, edges: [] }, true]]) assert.equal(G.planar(g), yes);
  for (const g of [K5, K33]) g.edges.forEach((_, i) => { assert.ok(G.planar({ n: g.n, edges: g.edges.filter((_, k) => k !== i) })); assert.ok(G.planar(G.squeeze(g, i))); });
  for (let s = 1; s < 260; s++) { const g = rand(7, .35 + s % 6 * .07, s), f = G.planar(g); assert.equal(f, !G.minor(g, K5) && !G.minor(g, K33), 'seed ' + s); f ? flat++ : not++; }
  assert.ok(flat > 60 && not > 60);
});
test('rooms of a flat drawing: every line has two sides, and dots - lines + rooms is 2', () => {
  let n = 0; for (let s = 1; s < 200; s++) { const g = rand(8, .42, s); if (G.blocks(g).length !== 1 || G.degrees(g).includes(0)) continue; const R = G.flatRooms(g); assert.equal(!!R, G.planar(g)); if (!R) continue; n++; assert.equal(g.n - g.edges.length + R.length, 2);
    const side = {}; for (const r of R) { assert.equal(new Set(r).size, r.length); r.forEach((v, i) => { const w = r[(i + 1) % r.length], k = Math.min(v, w) + ',' + Math.max(v, w); side[k] = (side[k] ?? 0) + 1; }); } assert.deepEqual(Object.keys(side).sort(), g.edges.map(e => e.join()).sort()); assert.ok(Object.values(side).every(x => x === 2)); } assert.ok(n > 20);
  for (let s = 1; s < 80; s++) { const g = rand(8, .3, s), B = G.blocks(g); assert.deepEqual(B.flat().sort((a, b) => a - b), g.edges.map((_, i) => i)); assert.deepEqual(B.filter(b => b.length === 1).flat().sort((a, b) => a - b), G.bridges(g)); }
});
test('squeeze and snip whatever you like while it still will not lie flat: one of two culprits is left, always', () => {
  const K5 = make.complete(5), K33 = make.bipartite(3, 3), P = make.petersen(), ends = { K5: 0, K33: 0 }, r = rng(8);
  for (let s = 0; s < 60; s++) {
    let g = s % 3 ? rand(9, .5, s) : { n: P.n, edges: P.edges }; if (G.planar(g)) continue;
    for (let more = true; more;) { more = false; for (const k of shuffle([...g.edges.keys()].flatMap(i => [[i, 0], [i, 1]]), r)) { const h = k[1] ? G.squeeze(g, k[0]) : { n: g.n, edges: g.edges.filter((_, i) => i !== k[0]) }; if (!G.planar(h)) { g = h; more = true; break; } } }
    const d = G.degrees(g), keep = d.map((x, i) => x ? i : -1).filter(i => i >= 0), h = { n: keep.length, edges: g.edges.map(([a, b]) => [keep.indexOf(a), keep.indexOf(b)]) }, five = G.isomorphism(h, K5); assert.ok(five || G.isomorphism(h, K33)); ends[five ? 'K5' : 'K33']++;
  }
  assert.ok(ends.K5 && ends.K33);
  const parts = G.minor(P, K5); assert.deepEqual(parts.flat().sort((a, b) => a - b), [...P.edges.keys()].slice(0, 10)); for (const [a, b] of K5.edges) assert.ok(P.edges.some(([x, y]) => (parts[a].includes(x) && parts[b].includes(y)) || (parts[a].includes(y) && parts[b].includes(x))));
  assert.equal(G.minor({ n: 10, edges: P.edges.slice(1) }, K5), null); assert.ok(G.minor({ n: 10, edges: P.edges.slice(1) }, K33)); // the five need every one of the fifteen lines
});
test('peeling: on flat ground somebody always holds five lines or fewer, so six colours never run out', () => {
  assert.equal(G.peel(make.complete(6)).width, 5); assert.equal(G.peel(make.cycle(7)).width, 2); assert.equal(G.peel(make.path(6)).width, 1); assert.deepEqual(G.peel({ n: 0, edges: [] }), { order: [], width: 0 });
  let flat = 0; for (let s = 1; s < 160; s++) {
    const g = rand(9, .2 + s % 7 * .08, s), { order, width } = G.peel(g), c = Array(9).fill(-1), A = G.adj(g); assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    for (const v of [...order].reverse()) { const no = new Set(A[v].map(x => c[x.to])); c[v] = 0; while (no.has(c[v])) c[v]++; assert.ok(c[v] <= width); }
    assert.equal(G.conflicts(g, c).length, 0); assert.ok(G.chromatic(g) <= width + 1); if (G.planar(g)) { flat++; assert.ok(width <= 5); }
  }
  assert.ok(flat > 20);
});
test('bunches where all know all, and the negative', () => {
  for (let s = 1; s < 40; s++) {
    const g = rand(9, .5, s), h = G.complement(g), key = x => new Set(x.edges.map(String)), E = key(g), C = G.cliques(g); assert.equal(g.edges.length + h.edges.length, 36); assert.deepEqual(key(G.complement(h)), E);
    const all = m => { const I = [...Array(9).keys()].filter(i => m >> i & 1); return I.every((a, i) => I.slice(i + 1).every(b => E.has(a + ',' + b))) ? I : null; }, brute = []; // by trying everything
    for (let m = 1; m < 512; m++) if (all(m) && [...Array(9).keys()].every(i => m >> i & 1 || !all(m | 1 << i))) brute.push(all(m));
    assert.deepEqual(new Set(C.map(String)), new Set(brute.map(String))); assert.equal(C.length, brute.length); assert.equal(C[0].length, Math.max(...brute.map(b => b.length)));
  }
  assert.equal(G.cliques(make.petersen())[0].length, 2); assert.equal(G.cliques(G.complement(make.petersen()))[0].length, 4);
});
