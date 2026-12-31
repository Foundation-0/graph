// The garden: do the questions hold together, and is the arithmetic behind the plants true?
import './nopage.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ASKS, BEDS, PLOT, asked, asks, kind, known, part, trail, wonder } from '../js/garden/index.js';
import { ATLAS } from '../js/worlds/index.js';
import { NOTES } from '../js/notes.js';
import { save, tidy } from '../js/save.js';
import { merge } from '../js/luggage.js';
import { ink } from '../js/score.js';
import * as M from '../js/garden/stars-maths.js';
import * as G from '../js/garden/shapes.js';
import * as Q from '../js/garden/cube-maths.js';
import * as Y from '../js/garden/ways-maths.js';

const W = Object.fromEntries(await Promise.all(BEDS.map(async b => [b.id, (await import(`../js/garden/${b.id}.js`)).default]))), all = BEDS.flatMap(b => W[b.id].rooms.map((_, i) => `${b.id}-${i + 1}`)), words = s => s.split(/\s+/).length, forget = () => { save.done = {}; save.marks = {}; save.dug = []; save.open = false; };

test('every room has a place in the ground, and every place a room', () => { assert.deepEqual(Object.keys(PLOT).sort(), [...all].sort()); for (const b of BEDS) { assert.equal(NOTES[b.id].length, W[b.id].rooms.length); assert.equal(W[b.id].signs.length, W[b.id].rooms.length, `${b.id}: what does it look like from outside?`); } });
test('things in the ground do not lie on top of each other', () => { const L = Object.entries(PLOT); for (const [a, p] of L) for (const [b, q] of L) if (a < b && kind(a) !== 'flower' && kind(b) !== 'flower') assert(Math.hypot((p.x - q.x) * 5, p.down - q.down) > .26, `${a} and ${b}`); });
test('every question leads somewhere that exists', () => { for (const e of ASKS) { assert(PLOT[e.from], e.from); const [w, i] = part(e.to); if (!PLOT[e.to]) { assert(ATLAS.some(a => a.id === w) && NOTES[w][i], e.to); assert.equal(kind(e.from), 'seed', 'only seeds point back at the map'); } } assert.equal(new Set(ASKS.map(e => `${e.from}>${e.to}`)).size, ASKS.length); });
test('there is always more than one question, and three are enough', () => { for (const id of all) { const n = asks(id).length; assert(n >= 2 && n <= 3, `${id}: ${n}`); } });
test('whoever keeps asking gets everywhere, and always down to a seed', () => {
  const next = id => asks(id).map(e => e.to).filter(to => PLOT[to]), reach = (from, ok = () => true) => { const seen = new Set(from), Q = [...from]; for (const a of Q) for (const b of next(a)) if (!seen.has(b) && ok(b)) { seen.add(b); Q.push(b); } return seen; }, flowers = all.filter(id => kind(id) === 'flower');
  assert.deepEqual([...reach(flowers)].sort(), [...all].sort()); for (const f of all) assert([...reach([f])].some(id => kind(id) === 'seed'), `${f} has no bottom`);
});
test('a “because” only ever leads down, so that every explanation has an end', () => { // that is what makes it one: no reason may rest on itself
  const down = ASKS.filter(e => e.because), depth = (id, on = []) => { assert(!on.includes(id), `goes round in a circle: ${[...on, id].join(' > ')}`); for (const e of down.filter(e => e.from === id)) depth(e.to, [...on, id]); }; for (const id of all) { depth(id); if (kind(id) === 'seed') assert(!down.some(e => e.from === id), `${id} is a seed. nothing is below it`); else assert(down.some(e => e.from === id), `${id}: but why?`); }
  for (const id of all.filter(id => kind(id) === 'seed')) { assert(down.some(e => e.to === id), `nothing grows from ${id}`); assert(asks(id).length > 0); }
});
test('questions sound like questions, answers like answers, and a child can read them', () => {
  for (const { ask, because } of ASKS) { assert.match(ask, /\?$/); assert(ask.length <= 48 && words(ask) <= 10, ask); if (because) { assert.match(because, /\.$/); assert(because.length <= 60 && words(because) <= 12, because); } for (const s of [ask, because ?? '.']) { assert.equal(s, s.toLowerCase()); assert.doesNotMatch(s, /!|—|'/); } }
  const { truths, rooms } = W.seeds; assert.equal(truths.length, rooms.length); for (const s of truths) assert(s === s.toLowerCase() && s.endsWith('.') && words(s) <= 12, s);
});
test('flowers are open from the start, everything else once somebody asks, and asking is worth a drop', () => {
  forget(); for (const id of all) assert.equal(known(id), kind(id) === 'flower', id); save.done.stars = [true]; for (const e of asks('stars-1')) { assert(known(e.to)); assert(!asked(e)); } assert(!known('stars-3'));
  const worlds = { stars: W.stars }, before = ink(save, worlds), [e, f] = asks('stars-1'); assert.deepEqual(wonder(e), { fresh: true, drop: 4 }); assert(asked(e)); assert.equal(ink(save, worlds) - before, 5); assert.deepEqual(wonder(e), { fresh: false, drop: 0 }); assert.deepEqual(wonder(f), { fresh: true, drop: 0 }, 'one drop a room'); forget();
});
test('the way back up is the way somebody came down', () => {
  forget(); save.done.stars = [true, true, true]; save.done.seeds = [true]; for (const [a, b] of [['stars-1', 'stars-2'], ['stars-2', 'stars-3'], ['stars-3', 'seeds-1']]) wonder(ASKS.find(e => e.from === a && e.to === b)); assert.deepEqual(trail('seeds-1').map(e => e.from), ['stars-3', 'stars-2', 'stars-1']);
  forget(); save.done.stars = [true, true, true]; assert.equal(kind(trail('seeds-1').at(-1).from), 'flower', 'also for those who came through an open door'); forget();
});
test('questions travel in the suitcase', () => { const A = tidy({ v: 2, dug: ['stars-1>stars-2'] }), B = tidy({ v: 2, dug: ['stars-1>seeds-2', 7], sown: true }), C = merge(A, B); assert.deepEqual(C.dug.sort(), ['stars-1>seeds-2', 'stars-1>stars-2']); assert.equal(C.sown, true); assert.deepEqual(merge(C, B).dug.sort(), C.dug); assert.equal(tidy({}).sown, false); });

// ── stars
test('a thread that always jumps equally far comes home, and what is left over has the same shape', () => {
  for (let n = 3; n < 40; n++) for (let k = 1; k < n; k++) { const T = M.threads(n, k); assert.equal(T.flat().length, n); assert.equal(new Set(T.flat()).size, n); assert(T.every(L => L.length === T[0].length)); for (const L of T) L.forEach((v, i) => assert.equal((v + k) % n, L[(i + 1) % L.length])); }
  const same = (a, b) => { const E = T => new Set(T.flatMap(L => L.map((v, i) => [v, L[(i + 1) % L.length]].sort((p, q) => p - q).join())).values()); assert.deepEqual([...E(a)].sort(), [...E(b)].sort()); }; for (let n = 5; n < 20; n++) for (let k = 1; k < n; k++) same(M.threads(n, k), M.threads(n, n - k)); // jumping k on is jumping n - k back
});
test('rings that never break are exactly the numbers that only make a line', () => { const prime = n => n > 1 && !Array.from({ length: n - 2 }, (_, i) => i + 2).some(d => n % d === 0); for (let n = 5; n < 200; n++) { assert.equal(M.whole(n), prime(n), n); assert.equal(M.widths(n).length === 0, prime(n), n); } assert.deepEqual([5, 6, 7, 8, 9, 10, 11, 12].filter(M.whole), [5, 7, 11]); assert.deepEqual(M.widths(12), [2, 3, 4, 6]); });

// ── corners
test('what closes round a dot, what folds, and that there is nothing else', () => {
  assert.deepEqual(G.WAYS.map(G.key).sort(), ['333333', '33336', '33344', '3366', '3446', '4444', '666']); assert.deepEqual(G.SOLIDS.map(({ n, k, faces }) => [n, k, faces]), [[3, 3, 4], [3, 4, 8], [3, 5, 20], [4, 3, 6], [5, 3, 12]]);
  for (let n = 7; n < 99; n++) assert(3 * G.corner(n) > G.FULL, 'three of anything bigger are already too much'); const near = (a, b) => assert(Math.abs(a - b) < 1e-6, `${a} ${b}`), len = (a, b) => Math.hypot(...a.map((x, j) => x - b[j]));
  for (const { n, k } of G.SOLIDS) { const F = G.solid(n, k), R = Math.hypot(...F[0][0]); for (const P of F) P.forEach((p, i) => { near(Math.hypot(...p), R); near(len(p, P[(i + 1) % n]), 1); }); const V = new Set(F.flat().map(p => p.map(x => Math.round(x * 1e3) + 0).join())); assert.equal(V.size, F.length * n / k); assert.equal(V.size - F.length * n / 2 + F.length, 2, 'euler'); }
  for (const n of [3, 4, 6]) { const F = G.floor(n, 5), area = n / 4 / Math.tan(Math.PI / n), full = Math.PI * 25 / area; assert(Math.abs(F.length / full - 1) < .06, `${n}: ${F.length} of ${full}`); }
});
test('six lie flat, seven can not', () => {
  const grow = k => { const L = new G.Leaf(k); if (k > 6) L.P.forEach((p, i) => { p[2] = i ? Math.sin(i / 7 * Math.PI * 4) * .16 : 0; }); L.relax(200); for (const v of [...L.rim]) { L.close(v, k); L.relax(60); } L.relax(400); return L; }, flat = grow(6), wavy = grow(7), high = L => Math.max(...L.P.map(p => Math.abs(p[2])));
  assert.equal(flat.P.length, 19); assert.equal(wavy.P.length, 29); for (const [L, k] of [[flat, 6], [wavy, 7]]) { assert(L.strain() < .12, `${k}: ${L.strain()}`); for (let v = 0; v <= k; v++) assert.equal(L.count(v), k); assert.equal(L.P.length - L.E.length + L.T.length, 1, 'one piece without holes'); } assert(high(flat) < .01); assert(high(wavy) > .3);
});
test('once round any fence is one whole turn', () => { let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 300; k++) { const n = 3 + k % 7, Q = Array.from({ length: n }, (_, i) => { const a = (i + rnd() * .8) / n * Math.PI * 2, r = .3 + rnd(); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; }); const wide = Q.every((q, i) => { const p = Q[(i + 1) % n]; return q.x * p.y - q.y * p.x > 0; }); if (wide) assert(Math.abs(G.turns(Q).reduce((a, b) => a + b, 0) - 1) < 1e-9); } });

// ── cubes
test('every pull doubles the dots, and hung up by any corner the rows are the same', () => {
  for (let d = 0; d < 6; d++) { const E = Q.edges(d); assert.equal(E.length, Q.lines(d)); for (const [a, b] of E) assert.equal(Q.bits(a ^ b), 1); if (d) assert.equal(Q.lines(d), 2 * Q.lines(d - 1) + Q.dots(d - 1), 'twice the old lines, and one for every dot'); for (let t = 0; t < 2 ** d; t++) { const R = Q.rows(d, t).map(r => r.length); assert.equal(R.reduce((a, b) => a + b), 2 ** d); assert.deepEqual(R, Q.rows(d).map(r => r.length)); } }
  assert.deepEqual([2, 3, 4].map(d => Q.rows(d).map(r => r.length).join()), ['1,2,1', '1,3,3,1', '1,4,6,4,1']);
});

// ── marbles
test('ways: counted by walking, and by adding the two above', () => {
  const T = Y.triangle(12), O = Y.odd(64); for (let n = 0; n < 9; n++) { const H = Array(n + 1).fill(0); for (const w of Y.falls(n)) H[w.reduce((a, b) => a + b, 0)]++; assert.deepEqual(H, T[n]); } T.forEach((r, j) => r.forEach((x, i) => assert.equal(x % 2 === 1, O[j][i]))); assert.deepEqual(T[4], Q.rows(4).map(r => r.length), 'the cube with sixteen corners hangs in the same rows');
  assert.equal(O.flat().filter(Boolean).length, 3 ** 6, 'three small copies in every large one'); assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => Y.climbs(n).length), [1, 2, 3, 5, 8, 13]); for (const w of Y.climbs(6)) assert.equal(w.reduce((a, b) => a + b), 6); assert.equal(new Set(Y.climbs(6).map(String)).size, 13);
});
