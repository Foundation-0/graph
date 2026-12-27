import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import * as M from '../js/worlds/playground-maths.js';
import { cross, rng } from '../js/util.js';

const { done } = M, all = n => { const ps = G.pairs(n); return Array.from({ length: 1 << ps.length }, (_, m) => ({ n, edges: ps.filter((_, i) => m >> i & 1) })); };
// Scatter dots, add lines that cross nothing, then shuffle the names so that no trace of the drawing is left.
function flatGraph(n, m, seed) {
  const r = rng(seed), P = Array.from({ length: n }, () => ({ x: r(), y: r() })), E = [];
  for (const [, [a, b]] of G.pairs(n).map(p => [r() + 2 * Math.hypot(P[p[0]].x - P[p[1]].x, P[p[0]].y - P[p[1]].y), p]).sort((a, b) => a[0] - b[0])) { if (E.length >= m) break; if (E.every(([c, d]) => a === c || a === d || b === c || b === d || !cross(P[a], P[b], P[c], P[d]))) E.push([a, b]); }
  const name = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [name[i], name[j]] = [name[j], name[i]]; }
  return { n, edges: E.map(([a, b]) => [name[a], name[b]]).sort((x, y) => x[0] * 7919 % 101 - y[0] * 7919 % 101) };
}
// The certificate really is five or three-and-three, joined by separate paths inside the graph.
function checkKnot(g) {
  const k = done(M.culprit(g)), has = new Set(g.edges.flatMap(([a, b]) => [a + ',' + b, b + ',' + a])), used = new Set(), pairs = new Set(); assert.equal(k.posts.length, k.kind === 'five' ? 5 : 6); assert.equal(k.paths.length, k.kind === 'five' ? 10 : 9);
  for (const p of k.paths) { for (let i = 1; i < p.length; i++) assert.ok(has.has(p[i - 1] + ',' + p[i])); for (const v of p.slice(1, -1)) { assert.ok(!used.has(v) && !k.posts.includes(v)); used.add(v); } const a = k.posts.indexOf(p[0]), b = k.posts.indexOf(p[p.length - 1]); assert.ok(a >= 0 && b >= 0 && a !== b); if (k.kind === 'wells') assert.ok(a < 3 !== b < 3); pairs.add(Math.min(a, b) * 10 + Math.max(a, b)); }
  assert.equal(pairs.size, k.paths.length); assert.equal(k.lines.length, k.paths.reduce((s, p) => s + p.length - 1, 0));
}

test('flat or not: every graph on up to six dots', () => { // 1, 2, 8, 64, 1023, 32071: the known count of flat graphs
  assert.equal(all(4).filter(M.planar).length, 64);
  const five = all(5).filter(g => !M.planar(g)); assert.equal(five.length, 1); assert.equal(five[0].edges.length, 10);
  assert.equal(all(6).filter(M.planar).length, 32071);
});
test('flat or not: the famous ones', () => {
  const S = M.specimens, flat = ['path', 'ring', 'star', 'wheel', 'cube', 'octahedron', 'dodecahedron', 'grid', 'binary tree'], not = ['complete five', 'three wells', 'petersen', 'heawood', 'karate club'];
  for (const k of flat) assert.ok(M.planar(S[k]()), k); for (const k of not) { assert.ok(!M.planar(S[k]()), k); checkKnot(S[k]()); }
});
test('every knot is a real K5 or K3,3', () => {
  let five = 0; for (let s = 1; s < 120; s++) { const g = G.make.random(7 + s % 14, .25 + s % 5 * .12, s); if (M.planar(g)) { assert.equal(done(M.culprit(g)), null); assert.equal(G.crossings(g, done(M.flatten(g, 900, 600))).length, 0); } else checkKnot(g); }
  const K = G.make.complete(5); assert.equal(done(M.culprit(K)).kind, 'five'); // and with every line split in two
  const split = { n: 15, edges: K.edges.flatMap(([a, b], i) => [[a, 5 + i], [5 + i, b]]) }; const k = done(M.culprit(split)); five += k.kind === 'five'; checkKnot(split); assert.equal(five, 1);
});
test('one crossing is all the stubborn two need', () => {
  for (const [k, g] of [['five', G.make.complete(5)], ['wells', G.make.bipartite(3, 3)]]) assert.equal(G.crossings(g, M.STUBBORN[k].map(([x, y]) => ({ x, y }))).length, 1);
});
test('a flat drawing has no crossing and nobody on top of anybody', () => {
  for (let s = 1; s <= 70; s++) {
    const n = 3 + s * 5 % 62, g = flatGraph(n, Math.floor(n * (.8 + s % 6 * .4)), s), P = done(M.flatten(g, 1000, 700)); assert.ok(P, `n ${n} seed ${s}`); assert.equal(G.crossings(g, P).length, 0, `n ${n} seed ${s}`);
    for (const p of P) assert.ok(Math.abs(p.x) <= 501 && Math.abs(p.y) <= 351); for (const [i, j] of G.pairs(n)) assert.ok(Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) > 1e-3);
    // and Euler agrees about the rooms, whether counted from the plan or from the picture
    const c = G.components(g).count; if (c === 1 && n > 1) { const f = g.edges.length - n + 2; assert.equal(M.rooms(M.embed(g)).length, f); assert.equal(M.roomsOf(g, P).length + 1, f); }
  }
  for (const n of [100, 120]) { const g = flatGraph(n, 260, n); assert.equal(G.crossings(g, done(M.flatten(g, 700, 1100))).length, 0); }
});
test('forty triangles, each inside the last, still come out flat', () => {
  const E = []; for (let i = 0; i < 40; i++) { E.push([3 * i, 3 * i + 1], [3 * i + 1, 3 * i + 2], [3 * i, 3 * i + 2]); if (i) for (let k = 0; k < 3; k++) E.push([3 * i + k, 3 * i - 3 + k], [3 * i + k, 3 * i - 3 + (k + 1) % 3]); }
  const g = { n: 120, edges: E }; assert.equal(G.crossings(g, done(M.flatten(g, 1000, 700))).length, 0);
});
test('fewest colours agrees with brute force, and the painting is good', () => {
  for (let s = 1; s < 200; s++) { const g = G.make.random(4 + s % 7, .2 + s % 8 * .1, s), r = done(M.fewest(g)); assert.ok(r.sure); assert.equal(r.k, G.chromatic(g)); assert.equal(G.conflicts(g, r.paint).length, 0); assert.ok(r.paint.every(c => c >= 0 && c < r.k)); }
});
test('visiting everyone once agrees with brute force; every gap is a proof', () => {
  let gaps = 0;
  for (let s = 1; s < 400; s++) { const g = G.make.random(3 + s % 7, .2 + s % 7 * .1, s), r = done(M.visitAll(g)), path = G.hamilton(g), loop = g.n > 2 && G.hamilton(g, { loop: true }), has = new Set(g.edges.flatMap(([a, b]) => [a + ',' + b, b + ',' + a]));
    assert.ok(r.sure); assert.equal(!!r.path, !!path, `seed ${s}`); if (r.path) { assert.equal(r.loop, !!loop, `loop, seed ${s}`); assert.equal(new Set(r.path).size, g.n); for (let i = 1; i < g.n; i++) assert.ok(has.has(r.path[i - 1] + ',' + r.path[i])); if (r.loop) assert.ok(has.has(r.path[g.n - 1] + ',' + r.path[0])); }
    if (r.gap) { gaps++; const off = new Set(r.gap.cut), keep = [...Array(g.n).keys()].filter(v => !off.has(v)), ix = new Map(keep.map((v, i) => [v, i])); assert.equal(G.components({ n: keep.length, edges: g.edges.filter(([a, b]) => ix.has(a) && ix.has(b)).map(([a, b]) => [ix.get(a), ix.get(b)]) }).count, r.gap.pieces); assert.ok(r.gap.pieces > r.gap.cut.length + 1); } }
  assert.ok(gaps > 50); assert.ok(done(M.visitAll(M.specimens.cube())).loop); assert.ok(done(M.visitAll(M.specimens.dodecahedron())).loop); const p = done(M.visitAll(M.specimens.petersen())); assert.ok(p.path && !p.loop && p.sure);
});
test('ways to trade places agrees with trying them all', () => {
  const perms = n => n ? perms(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]], P = [0, 1, 2, 3, 4, 5, 6].map(perms);
  for (let s = 1; s < 160; s++) { const g = G.make.random(2 + s % 5, .2 + s % 7 * .11, s); if (s % 3 === 0) g.dir = g.edges.map((_, i) => (i * s) % 2 === 0);
    const has = new Set(g.edges.flatMap(([a, b], i) => g.dir?.[i] ? [a + '>' + b] : [a + '-' + b, b + '-' + a])), good = p => g.edges.every(([a, b], i) => has.has(p[a] + (g.dir?.[i] ? '>' : '-') + p[b])), r = done(M.twins(g)); assert.equal(r.count, P[g.n].filter(good).length, `seed ${s}`); if (r.swap) assert.ok(good(r.swap)); else assert.equal(r.count, 1); }
  for (const [k, c] of [['petersen', 120], ['heawood', 336], ['dodecahedron', 120], ['cube', 48], ['karate club', 480], ['ring', 18]]) assert.equal(done(M.twins(M.specimens[k]())).count, c, k);
});
test('one stroke, with arrows obeyed, agrees with trying every walk', () => {
  let yes = 0; for (let s = 1; s < 500; s++) { const g = G.make.random(3 + s % 4, .6, s); g.edges = g.edges.slice(0, 8); g.dir = g.edges.map((_, i) => Math.sin(s * 13.7 + i * 7.1) > (s % 3) * .5 - .2); if (!g.edges.length) continue;
    const go = (v, left) => !left.length || left.some((i, k) => { const [a, b] = g.edges[i], to = a === v ? b : b === v && !g.dir[i] ? a : -1; return to >= 0 && go(to, left.filter((_, j) => j !== k)); }), can = [...Array(g.n).keys()].some(v => go(v, g.edges.map((_, i) => i))), r = M.oneStroke(g); assert.equal(!!r.walk, can, `seed ${s}`);
    if (r.walk) { yes++; assert.equal(new Set(r.walk.lines).size, g.edges.length); r.walk.lines.forEach((l, i) => { const [a, b] = g.edges[l], u = r.walk.dots[i], v = r.walk.dots[i + 1]; assert.ok((a === u && b === v) || (!g.dir[l] && b === u && a === v)); }); } }
  assert.ok(yes > 60);
});
test('the smallest loop is a loop, and no loop is smaller', () => {
  for (let s = 1; s < 200; s++) { const g = G.make.random(9, .1 + s % 6 * .06, s), L = M.smallestLoop(g); if (!L) { assert.ok(!G.hasCycle(g)); continue; } const has = new Set(g.edges.flatMap(([a, b]) => [a + ',' + b, b + ',' + a])); assert.equal(new Set(L).size, L.length); L.forEach((v, i) => assert.ok(has.has(v + ',' + L[(i + 1) % L.length])));
    const girth = Math.min(...g.edges.map(([a, b], i) => G.bfs({ n: g.n, edges: g.edges.filter((_, j) => j !== i) }, a).dist[b] + 1)); assert.equal(L.length, girth); }
});
test('shaken and hung drawings put everybody on the page', () => {
  for (const k in M.specimens) { const g = M.specimens[k](3); for (const [w, h] of [[1200, 600], [600, 1100]]) for (const P of [M.relax(g, w, h), M.hang(g, w, h).pts]) { assert.equal(P.length, g.n); for (const p of P) assert.ok(Math.abs(p.x) <= w / 2 && Math.abs(p.y) <= h / 2, k); } assert.equal(M.hang(g, 900, 600).spare.length, g.edges.length - g.n + G.components(g).count); }
});
test('the karate club is the real one', () => { // Zachary 1977: 34 people, 78 friendships, 45 triangles
  const g = M.specimens['karate club'](), d = G.degrees(g); assert.equal(g.n, 34); assert.equal(g.edges.length, 78); assert.equal(G.triangles(g).length, 45); assert.equal(G.diameter(g), 5); assert.deepEqual([d[33], d[0], d[32], d[2], d[1]], [17, 16, 12, 10, 9]);
});
test('a link remembers everything and survives nonsense', () => {
  for (let s = 0; s < 120; s++) { const g = G.make.random(s, s < 40 ? .3 : .04, s + 1), r = rng(s + 5), dots = Array.from({ length: g.n }, () => ({ x: (Math.round(r() * 1000) - 500) * 2, y: (Math.round(r() * 1000) - 500) * 2, seed: 1 + Math.floor(r() * 63) })), lines = g.edges.map(([a, b]) => r() < .3 && s % 2 ? [a, b, true] : [a, b, false]).map(l => s % 4 === 1 && l[2] ? [l[1], l[0], true] : l), w = M.encode({ dots, lines });
    assert.match(w, /^[0-9a-z]+$/); assert.deepEqual(M.decode(w), { dots, lines }); assert.deepEqual(M.decode(w.toUpperCase()), { dots, lines }); }
  const w = M.encode({ dots: [{ x: 0, y: 0, seed: 1 }, { x: 50, y: 90, seed: 2 }], lines: [[0, 1, false]] }); for (const bad of ['', '1', 'zzz', 'hello-there', w.slice(1), w.slice(0, -2), w + 'aa', w.replace(/.$/, c => c === '0' ? 'g' : '0'), null, undefined, '<b>']) assert.equal(M.decode(bad), null, String(bad)); let caught = 0; for (let i = 0; i < w.length; i++) { const q = w.slice(0, i) + (w[i] === 'a' ? 'b' : 'a') + w.slice(i + 1); caught += M.decode(q) === null; } assert.ok(caught >= w.length - 1);
});
