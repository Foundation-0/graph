// The rooms for two: which of them can be solved, by two, by one, or by nobody. Everything here is computed, nothing is believed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOORS, MEETS, TRAILS, WANT } from '../js/duet/boards.js';
import { everywhere, meet, moves, please, through, twoTrails } from '../js/duet/maths.js';
import { degrees, bipartite, components } from '../js/graph.js';
import { rng } from '../js/util.js';

const odd = g => degrees(g).filter(d => d % 2).length, all = g => g.edges.map(() => true);
const walkOf = (g, from, lines) => { let v = from; for (const i of lines) { const [a, b] = g.edges[i]; assert(v === a || v === b, `line ${i} does not start at ${v}`); v = v === a ? b : a; } return v; };
test('every pink and every blue dot can have what it wants, and a hint keeps the lines that are good', () => {
  const [P, B] = WANT, L = please(P, B); assert(L); P.forEach((w, i) => assert.equal(L.filter(x => x.startsWith(i + '-')).length, w)); B.forEach((w, j) => assert.equal(L.filter(x => x.endsWith('-' + j)).length, w)); assert.equal(new Set(L).size, L.length);
  for (const x of L) assert(please(P, B, new Set([x])).includes(x)); assert.equal(please([4, 1, 1], [2, 2, 2]), null); assert.equal(please([2, 2], [2, 1]), null);
});
test('two walkers can cross every line once exactly when there are at most four odd dots', () => {
  assert.equal(odd(TRAILS.SEVEN), 4); assert.equal(odd(TRAILS.PRISM), 6); assert.equal(twoTrails(TRAILS.PRISM, all(TRAILS.PRISM)), null);
  const ok = (g, r) => { assert.deepEqual([...r.a, ...r.b].sort((x, y) => x - y), g.edges.map((_, i) => i)); walkOf(g, r.from[0], r.a); walkOf(g, r.from[1], r.b); }; ok(TRAILS.SEVEN, twoTrails(TRAILS.SEVEN, all(TRAILS.SEVEN)));
  const rand = rng(7); for (let k = 0; k < 150; k++) { const n = 4 + Math.floor(rand() * 3), edges = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rand() < .5) edges.push([a, b]); const g = { n, edges }; if (!edges.length || components(g).count > 1 || edges.length > 9) continue; const r = twoTrails(g, all(g)); assert.equal(!!r, odd(g) <= 4, JSON.stringify(g)); if (r) ok(g, r); }
});
test('from the middle of a walk the hint says what is still possible, and says so when nothing is', () => {
  const g = TRAILS.SEVEN, live = all(g); live[0] = false; const r = twoTrails(g, live, 1, 2); assert(r); assert.equal(r.a.length + r.b.length, 6); walkOf(g, 1, r.a); walkOf(g, 2, r.b); const bad = { n: 5, edges: [[0, 1], [2, 3], [3, 4]] }; assert.equal(twoTrails(bad, all(bad), 0, 0), null);
});
test('two who step together: one board has a way to meet, the other never does, and the colours say why', () => {
  const { HOUSE, FIELD } = MEETS, w = meet(HOUSE, ...HOUSE.start), near = (g, a, b) => g.edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a)); assert.equal(w.length - 1, 4); w.slice(1).forEach(([a, b], i) => assert(near(HOUSE, w[i][0], a) && near(HOUSE, w[i][1], b))); assert.equal(w.at(-1)[0], w.at(-1)[1]);
  assert.equal(meet(FIELD, ...FIELD.start), null); const { side, oddLoop } = bipartite(FIELD); assert(!oddLoop); assert.notEqual(side[FIELD.start[0]], side[FIELD.start[1]]); assert(bipartite(HOUSE).oddLoop);
  for (let a = 0; a < FIELD.n; a++) for (let b = 0; b < FIELD.n; b++) assert.equal(!!meet(FIELD, a, b), side[a] === side[b]);
});
test('every pair of doors can be passed by two, by nobody alone, and there is no way to get stuck', () => {
  for (const [name, L] of Object.entries(DOORS)) {
    const way = through(L); assert(way, name); let s = L.start; for (const m of way) { assert(moves(L, s).some(x => x.k === m.k && x.i === m.i)); s = m.s; } assert.deepEqual(s, L.goal);
    for (const { s } of everywhere(L).values()) assert(through(L, s), `${name}: stuck at ${s}`);
    for (const k of [0, 1]) { const seen = new Set([L.start[k]]); for (const v of seen) L.edges.forEach(([a, b], i) => { if ((a === v || b === v) && (L.doors[i] === undefined || L.plates[L.start[1 - k]] === L.doors[i])) seen.add(a === v ? b : a); }); assert(!seen.has(L.goal[k]), `${name}: ${k} does not need the other`); }
  }
});
