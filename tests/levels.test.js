import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import * as M from '../js/worlds/playground-maths.js';
import { DOTS, GOALS, POTS, change, christen, crowded, fresh, know, onward, par, place, read, unfit } from '../js/worlds/levels.js';
import { anything, give, levelsFile, merge, pack, rooms, shelve, take, toFile, unpack, welcome } from '../js/luggage.js';
import { tidy } from '../js/save.js';
import { rng } from '../js/util.js';

const draw = (g, dir = []) => { const r = rng(g.n * 7 + g.edges.length); return M.encode({ dots: Array.from({ length: g.n }, (_, i) => ({ x: Math.round(r() * 500 - 250) * 2, y: Math.round(r() * 300 - 150) * 2, seed: i % 60 + 1 })), lines: g.edges.map(([a, b], i) => [a, b, !!dir[i]]) }); };
const level = (goal, g, o = {}) => ({ id: 'abcd1', name: 'soup', goal, code: draw(g, o.dir), rev: 0, best: null, marks: 0, came: false, ...o.pots ? { pots: o.pots } : {} }), S = M.specimens, all = n => { const ps = G.pairs(n); return Array.from({ length: 1 << ps.length }, (_, m) => ({ n, edges: ps.filter((_, i) => m >> i & 1) })); };

test('a level is its drawing: nothing gets lost on the way', () => {
  for (const g of [S.petersen(), S.cube(), S.wheel()]) { const X = read(level('visits', g)); assert.equal(X.n, g.n); assert.deepEqual(X.edges.map(e => [...e].sort((a, b) => a - b)).sort(), g.edges.map(e => [...e].sort((a, b) => a - b)).sort()); assert.equal(X.dots.length, g.n); }
  const g = { n: 3, edges: [[0, 1], [1, 2]] }; assert.deepEqual(read(level('walk', g, { dir: [1, 0] })).dir, [true, false]); assert.deepEqual(read(level('paint', g, { dir: [1, 0] })).dir, [false, false], 'arrows are for walking'); assert.equal(read({ goal: 'walk', code: 'zzz' }), null);
});
test('whether it can be done is judged by the same mathematics as everywhere: every graph on five dots', () => {
  for (const g of all(5)) { const X = { ...g, dir: [] }; if (g.edges.length < 2) continue;
    assert.equal(know('walk', X).truth, G.euler(g).path); assert.equal(know('visits', X).truth, !!G.hamilton(g)); assert.equal(know('tangle', X).truth, G.planar(g)); const K = know('paint', X); assert.equal(K.truth, true); assert.equal(K.pots, Math.max(2, G.chromatic(g))); assert.equal(know('paint', X, 2).truth, G.chromatic(g) <= 2);
    if (!unfit('trees', X)) assert(G.hasCycle(g)); else assert(!G.hasCycle(g)); }
});
test('what does not suit a drawing says why, briefly', () => {
  const X = g => ({ ...g, dir: [] }), P = n => X({ n, edges: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]) }); assert.match(unfit('walk', null), /two dots/); assert.match(unfit('visits', P(2)), /one more/); assert.match(unfit('trees', P(5)), /no loop/); assert.match(unfit('tangle', X({ n: 4, edges: [[0, 1], [0, 2], [0, 3]] })), /cross/); assert.match(unfit('paint', P(DOTS + 1)), /too many dots/); assert.match(unfit('hands', P(15)), /fourteen/); assert.match(unfit('paint', X({ n: 12, edges: G.make.complete(12).edges })), /too many lines/);
  for (const k of Object.keys(GOALS)) { assert.equal(unfit(k, X(S.cube())), '', k); assert(GOALS[k].ask.length <= 72 && !/[A-Z!—]/.test(GOALS[k].ask + GOALS[k].why + GOALS[k].name), k); assert(GOALS[k].why.split(/\s+/).length <= 54, k); }
});
test('onward: from anywhere on a good way there is a way on, and it is the whole rest', () => {
  for (let s = 1; s < 60; s++) { const g = G.make.random(5 + s % 6, .5, s), X = { ...g, dir: g.edges.map((_, i) => s % 3 === 0 && i % 4 === 0) }, w = M.oneStroke(X).walk; if (!w) continue; const spent = new Set();
    for (let k = 0; k < w.lines.length; k++) { const on = onward(X, w.dots[k], spent); assert(on, `seed ${s}, step ${k}`); assert.equal(on.dots[0], w.dots[k]); assert.equal(new Set([...on.lines, ...spent]).size, g.edges.length); on.lines.forEach((l, i) => { const [a, b] = X.edges[l], [p, q] = [on.dots[i], on.dots[i + 1]]; assert(a === p && b === q || (!X.dir[l] && a === q && b === p)); }); spent.add(w.lines[k]); }
    assert.equal(onward(X, 0, spent), null); }
  const X = { n: 4, edges: [[0, 1], [1, 2], [2, 0], [2, 3]], dir: [] }; assert.equal(onward(X, 0, new Set()), null, 'begun in the wrong place'); assert(onward(X, 3, new Set())); assert(onward(X, 2, new Set()));
});
test('neat is never less than it takes', () => { for (const g of all(5)) { const X = { ...g, dir: [] }; for (const goal of Object.keys(GOALS)) if (!unfit(goal, X)) { const K = know(goal, X), p = par(goal, X, K); assert(p >= 2 && Number.isInteger(p)); if (goal === 'paint') { const c = [0, 0, 0, 0, 0]; K.paint.forEach(k => c[k]++); assert(p > c.sort((a, b) => b - a).reduce((s, n, i) => s + n * (i + 1), 0)); } if (goal === 'trees') assert(p > g.edges.length - g.n + G.components(g).count); } } });
test('a drawing finds its place on any screen, and is not squeezed', () => {
  for (const g of [S.petersen(), S.grid(), S.path()]) { const D = read(level('walk', g)).dots; for (const box of [{ x: 0, y: 0, w: 1100, h: 560 }, { x: 0, y: -58, w: 584, h: 990 }, { x: 62, y: 0, w: 900, h: 300 }]) { const P = place(D, box); for (const p of P) { assert(Math.abs(p.x - box.x) <= box.w / 2 + .01 && Math.abs(p.y - box.y) <= box.h / 2 + .01); assert(Number.isFinite(p.x + p.y)); } assert(crowded(P) > 0); assert.equal(G.crossings(g, P).length, G.crossings(g, D).length, 'turned and stretched, but the same drawing'); } }
  assert.deepEqual(place([{ x: 5, y: 5 }], { x: 1, y: 2, w: 9, h: 9 }), [{ x: 1, y: 2 }].map(p => p));
});
test('a level goes out as a link or a file and comes back the same, without what was reached in it', async () => {
  const L = [{ ...level('walk', S.wheel()), best: 4, marks: 7 }, { ...level('paint', S.cube(), { pots: 2 }), id: 'abcd2', name: 'grüße, fisch' }], bare = L.map(l => ({ ...l, best: null, marks: 0, came: true })), code = await give(L);
  assert.deepEqual(await take(code), bare); assert.deepEqual((await anything(`look: https://x.y/graph/#level-${code} (from me)`)).levels, bare); assert.deepEqual((await anything(levelsFile(L, '2027-01-01'))).levels, bare);
  const save = tidy({ v: 2, done: { dot: [true] }, made: L }); assert.deepEqual((await anything(toFile(save, '2027-01-01'))).save.made, L); assert.deepEqual((await anything('#take-' + await pack(save))).save.made, L); assert.deepEqual((await unpack(await pack(save))).made, L);
  for (const bad of [code.slice(0, -9), '1' + code.slice(5)]) await assert.rejects(take(bad), { why: 'torn' }); await assert.rejects(anything('hello'), { why: 'strange' }); await assert.rejects(anything('{"levels":[]}'), { why: 'strange' }); await assert.rejects(anything('{"levels":[{"id":"x"}]}'), { why: 'strange' }); await assert.rejects(take(await pack(save)), { why: 'strange' });
});
test('links are written by anybody: only what makes sense gets in', () => {
  const g = level('walk', S.wheel()), T = L => tidy({ v: 2, made: L }).made; assert.deepEqual(T([{ ...g, name: ' a\u202e b\n c ' + 'x'.repeat(99), best: -4, marks: 99, rev: 1.5, pots: 77, came: 'yes', evil: 1 }]), [{ id: g.id, name: ('a b c ' + 'x'.repeat(99)).slice(0, 24), goal: 'walk', code: g.code, rev: 0, best: null, marks: 0, came: false }]);
  assert.deepEqual(T([{ ...g, id: '<img>' }, { ...g, id: 7 }, { ...g, code: 'ü' }, { ...g, code: { a: 1 } }, { ...g, goal: 'Walk' }, null, 'x', [g]]), []); assert.equal(T([g, g, { ...g, id: 'other' }]).length, 2); assert.deepEqual(T('x'), []); assert.equal(T(Array.from({ length: 999 }, (_, i) => ({ ...g, id: 'id' + String(i).padStart(4, '0') }))).length, 200);
  assert.deepEqual(tidy({ v: 2, done: { mine: [true], dot: [true] }, best: { mine: [3] }, marks: { mine: [7] } }).done, { dot: [true] }, 'what is borrowed while playing is not kept');
});
test('two shelves become one: nothing is lost, and twice is the same as once', () => {
  const a = level('walk', S.wheel()), here = [{ ...a, best: 9, marks: 1 }, { ...a, id: 'only1' }], came = [{ ...a, name: 'more soup', rev: 2, best: 6, marks: 2, came: true }, { ...a, id: 'only2' }], m = shelve(here, came);
  assert.deepEqual(m.map(l => l.id), ['abcd1', 'only1', 'only2']); assert.deepEqual([m[0].name, m[0].best, m[0].marks, m[0].came], ['more soup', 6, 3, false]); assert.deepEqual(shelve(m, came), m); assert.deepEqual(shelve(m, here), m);
  const other = { ...a, goal: 'visits', rev: 5, best: 3 }; assert.equal(shelve(here, [other])[0].best, 3, 'another question: what was reached in the old one does not count'); const M2 = merge(tidy({ v: 2, made: here }), tidy({ v: 2, made: came })); assert.deepEqual(M2.made, m); assert.equal(rooms(tidy({ v: 2, made: here })), 0);
});
test('a level from somebody else never takes the place of one that is here', () => {
  const a = level('walk', S.wheel()), b = { ...a, goal: 'visits', rev: 9, came: true }, w = welcome([a], [a, b, { ...a, id: 'new01' }], () => 'fresh1'); assert.deepEqual(w.map(l => [l.id, l.goal]), [['fresh1', 'visits'], ['new01', 'walk']]); assert.deepEqual(welcome([a, ...w], [a, b, { ...a, id: 'new01' }], () => 'fresh2'), [], 'and not twice');
});
test('changing it, naming it', () => {
  const a = { ...level('walk', S.wheel()), best: 4, marks: 7 }; assert.deepEqual([change(a, { name: 'x' }).best, change(a, { name: 'x' }).rev], [4, 1]); assert.deepEqual([change(a, { goal: 'visits' }).best, change(a, { goal: 'visits' }).marks], [null, 0]); assert.equal(christen([], 0), 'the long way round'); assert.notEqual(christen(['the long way round'], 0), 'the long way round'); const had = []; for (let i = 0; i < 40; i++) had.push(christen(had, .5)); assert.equal(new Set(had).size, 40); assert.match(fresh(), /^[a-z0-9]{10}$/); assert(POTS === 6);
});
