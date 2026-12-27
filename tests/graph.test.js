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
test('six dots cannot avoid a one-coloured triangle; five can', () => {
  const avoid = n => { const E = G.pairs(n); for (let m = 0; m < 2 ** E.length; m++) if (![0, 1].some(c => G.triangles({ n, edges: E.filter((_, i) => (m >> i & 1) === c) }).length)) return true; return false; };
  assert.equal(avoid(5), true); assert.equal(avoid(6), false);
});
