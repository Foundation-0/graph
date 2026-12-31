// The drum by calculation: everything its rooms claim about songs has to be so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRIO, chords, football, hoops, lovers, net, songs, songsOf, springs, wrong } from '../js/deep/drum-maths.js';
import { BEDS, lulls } from '../js/deep/drum-plate.js';
import { THINGS } from '../js/deep/drum-choir.js';
import { make } from '../js/graph.js';

const close = (a, b, e = 1e-8) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), notes = G => songsOf(G).map(s => s.note), pieces = (n, E) => { const p = Array.from({ length: n }, (_, i) => i), f = i => p[i] === i ? i : f(p[i]); for (const [a, b] of E) p[f(a)] = f(b); return new Set(p.map((_, i) => f(i))).size; };
const things = { fish: TRIO[0], kite: TRIO[1], ladder: TRIO[2], ball: football(), ring: hoops(12, 8), board: net(8, 6), lovers: lovers(), plate: make.grid(5, 5) };

test('real songs: M v = note v, all at right angles to each other, and as many as there are dots', () => {
  for (const [name, G] of Object.entries(things)) {
    const M = springs(G), S = songs(M); assert.equal(S.length, G.n, name); for (const s of S) assert.ok(wrong(M, s) < 1e-8, `${name} sings out of tune`); close(S[0].note, 0); assert.ok(S[1].note > 1e-6, `${name} is in one piece`); close(S.reduce((x, s) => x + s.note, 0), 2 * G.edges.length, 1e-7);
    for (let i = 0; i < G.n; i++) for (let j = i; j < G.n; j++) close(S[i].move.reduce((x, y, k) => x + y * S[j].move[k], 0), +(i === j)); }
});
test('three beads on a string: slow, middle, fast. the middle one of them stands still in the second song', () => {
  const S = songsOf(make.path(3), [1, 0, 1]); [2 - Math.SQRT2, 2, 2 + Math.SQRT2].forEach((w, i) => close(S[i].note, w)); close(S[1].move[1], 0);
});
test('the plate: thirteen notes, and for each bed something that wakes nobody in it', () => {
  assert.equal(chords(songsOf(things.plate)).length - 1, 13); assert.deepEqual(BEDS.map(b => b.length), [5, 9, 15]); for (const b of BEDS) assert.ok(lulls(b).length > 0);
});
test('two crowds: the slowest song tells them apart, and of all 29260 ways to cut three lines only one does it', () => {
  const G = lovers(), v = songsOf(G)[1].move, side = i => Math.sign(v[i]); for (const [e, [a, b]] of G.edges.entries()) assert.equal(side(a) !== side(b), G.waist.includes(e), 'torn lines are the waist'); let ways = 0; const E = G.edges, m = E.length; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) for (let c = b + 1; c < m; c++) if (pieces(G.n, E.filter((_, i) => i !== a && i !== b && i !== c)) > 1) ways++; assert.equal(ways, 1);
  for (let m = 0; m < 7; m++) { const gone = G.waist.filter((_, i) => m >> i & 1), rest = E.filter((_, i) => !gone.includes(i)), s = songsOf({ n: G.n, edges: rest })[1].move; assert.deepEqual(rest.filter(([a, b]) => s[a] * s[b] < 0), G.waist.filter(i => !gone.includes(i)).map(i => E[i]), 'with some of them cut, the song still shows the others'); }
});
test('fish and kite sing the same notes and are not the same; the ladder sings others', () => {
  const [f, k, l] = TRIO.map(notes), deg = G => { const d = Array(G.n).fill(0); G.edges.forEach(e => e.forEach(i => d[i]++)); return Math.max(...d); }; f.forEach((x, i) => close(x, k[i])); assert.ok(f.some((x, i) => Math.abs(x - l[i]) > .1)); assert.equal(deg(TRIO[0]), 4); assert.equal(deg(TRIO[1]), 3);
});
test('the ball: three slowest songs on one note, and they put every dot equally far from the middle', () => {
  const [, c] = chords(songsOf(things.ball)), r = Array.from({ length: 60 }, (_, i) => Math.hypot(...c.moves.map(m => m[i]))); assert.equal(c.moves.length, 3); r.forEach(x => close(x, r[0]));
});
test('the ring: with three voices some hide behind others, with four nobody does', () => {
  const G = THINGS.ring(), spots = k => new Set(Array.from({ length: G.n }, (_, i) => G.way.slice(0, k).map(w => Math.round(w.v[i] * 1e5)).join())).size; assert.equal(G.n, 96); assert.ok(spots(3) < 96, 'some are hidden'); assert.equal(spots(4), 96); close(G.way[0].note, G.way[1].note); close(G.way[2].note, G.way[3].note);
  const p = Array.from({ length: 96 }, (_, i) => G.way.map(w => w.v[i])); p.forEach(([a, b, c, d]) => { close(Math.hypot(a, b), Math.SQRT1_2, 1e-6); close(Math.hypot(c, d), Math.SQRT1_2, 1e-6); });
});
