// The games against each other, played to the end by somebody who never makes a mistake. Fair means: what decides is who begins, and that changes every round.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crossing, floe, garden, knot, reach, shores, snip } from '../js/duet/rules.js';
import { crossings, degrees, isConnected, planar } from '../js/graph.js';

test('every knot can be undone, is a knot to begin with, and is not the same one twice', () => {
  const all = Array.from({ length: 60 }, (_, i) => knot(i)); for (const g of all) { assert(g); assert(isConnected(g)); assert.equal(g.edges.length, 12); assert(planar(g)); const c = crossings(g, g.pos.map(([x, y]) => ({ x, y }))).length; assert(c >= 9 && c <= 16, `${c}`); assert.equal(g.pos.flat().filter(Number.isFinite).length, g.n * 2); }
  assert(new Set(all.map(g => JSON.stringify(g.edges))).size > 55);
});
test('a way across, or none: never both, never neither, and whoever begins can win', () => {
  const g = shores(3), m = g.edges.length, memo = new Map(); assert.equal(m, 13); assert(isConnected(g));
  const wins = (s, who) => { const e = crossing(g, s); if (e) return (e === 'across') === (who === 1); const key = s.join('') + who; if (memo.has(key)) return memo.get(key); let ok = false; for (let i = 0; i < m && !ok; i++) if (!s[i]) { s[i] = who; ok = !wins(s, 3 - who); s[i] = 0; } memo.set(key, ok); return ok; }; // who: 1 keeps, 2 cuts. Does the one to move win?
  assert.equal(wins(Array(m).fill(0), 1), true); assert.equal(wins(Array(m).fill(0), 2), true);
  const big = shores(4); assert.equal(big.edges.length, 25); let seed = 1; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; let across = 0; for (let k = 0; k < 400; k++) { const s = Array(25).fill(0); let t = k % 2; const L = [...s.keys()].sort(() => r() - .5); for (const i of L) { s[i] = t + 1; t = 1 - t; if (crossing(big, s)) break; } const e = crossing(big, s); assert(e, 'somebody has always won when no line is left'); across += e === 'across'; } assert(across > 120 && across < 280, `${across} of 400`);
});
test('in the garden whoever goes second can always win, by answering in the mirror', () => {
  const seen = new Set(); for (let k = 0; k < 40; k++) {
    const g = garden(k), m = g.edges.length, half = m / 2, memo = new Map(); seen.add(JSON.stringify([g.edges, g.side])); assert.equal(g.side.filter(x => x).length, half, 'the same number for both'); assert.equal(reach(g, g.ground, () => true).size, g.n);
    const wins = (live, who) => { const key = live.map(Number).join('') + who; if (memo.has(key)) return memo.get(key); let ok = false; for (let i = 0; i < m && !ok; i++) if (live[i] && g.side[i] === who) ok = !wins(snip(g, live, i), 1 - who); memo.set(key, ok); return ok; }, all = Array(m).fill(true);
    assert.equal(wins(all, 0), false, `${k}`); assert.equal(wins(all, 1), false, `${k}`); for (let i = 0; i < m; i++) { const a = snip(g, all, i), j = (i + half) % m; assert(a[j], 'the answer is still there'); const b = snip(g, a, j); for (let q = 0; q < half; q++) assert.equal(b[q], b[q + half]); }
  } assert(seen.size > 20);
});
test('the ice is the same from both sides, and nobody starts in a corner without a way out', () => {
  for (let k = 0; k < 60; k++) { const g = floe(k), has = new Set(g.edges.flatMap(([a, b]) => [`${a},${b}`, `${b},${a}`])); assert(isConnected(g)); assert(Math.min(...degrees(g)) > 1); for (const [a, b] of g.edges) assert(has.has(`${g.n - 1 - a},${g.n - 1 - b}`)); assert.equal(g.start[0] + g.start[1], g.n - 1); }
});
