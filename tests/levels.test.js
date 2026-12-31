import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import * as M from '../js/worlds/playground-maths.js';
import { DOTS, GOALS, LINES, POTS, change, christen, crowded, fresh, know, onward, par, place, read, unfit } from '../js/worlds/levels.js';
import { MOST, WRAPPED, anything, fromFile, give, instead, levelsFile, light, merge, pack, rooms, shelve, take, toFile, unpack, welcome } from '../js/luggage.js';
import { SHELF, key, tidy } from '../js/save.js';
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
  const X = g => ({ ...g, dir: [] }), P = n => X({ n, edges: Array.from({ length: n - 1 }, (_, i) => [i, i + 1]) }); assert.match(unfit('walk', null), /two dots/); assert.match(unfit('visits', P(2)), /one more/); assert.match(unfit('trees', P(5)), /no loop/); assert.match(unfit('tangle', X({ n: 4, edges: [[0, 1], [0, 2], [0, 3]] })), /cross/); assert.match(unfit('paint', P(DOTS + 1)), /too many dots/); assert.match(unfit('hands', P(15)), /fourteen dots/); assert.match(unfit('hands', X({ n: 10, edges: G.pairs(10).slice(0, 27) })), /twenty-six lines/); assert.equal(unfit('hands', X({ n: 10, edges: G.pairs(10).slice(0, 26) })), ''); assert.match(unfit('paint', X({ n: 12, edges: G.make.complete(12).edges })), /too many lines/);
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
  assert.deepEqual(T([{ ...g, id: '<img>' }, { ...g, id: 7 }, { ...g, code: 'ü' }, { ...g, code: { a: 1 } }, { ...g, goal: 'Walk' }, null, 'x', [g]]), []); assert.equal(T([g, g, { ...g, id: 'other' }]).length, 2); assert.deepEqual(T('x'), []); assert.equal(T(Array.from({ length: 999 }, (_, i) => ({ ...g, id: 'id' + String(i).padStart(4, '0') }))).length, 999);
  assert.deepEqual(tidy({ v: 2, done: { mine: [true], dot: [true] }, best: { mine: [3] }, marks: { mine: [7] } }).done, { dot: [true] }, 'what is borrowed while playing is not kept');
});
test('two shelves become one: nothing is lost, and twice is the same as once', () => {
  const a = level('walk', S.wheel()), here = [{ ...a, best: 9, marks: 1 }, { ...a, id: 'only1' }], came = [{ ...a, name: 'more soup', rev: 2, best: 6, marks: 3, came: true }, { ...a, id: 'only2' }], m = shelve(here, came);
  assert.deepEqual(m.map(l => l.id), ['abcd1', 'only1', 'only2']); assert.deepEqual([m[0].name, m[0].best, m[0].marks, m[0].came], ['more soup', 6, 3, false]); assert.deepEqual(shelve(m, came), m); assert.deepEqual(shelve(m, here), m);
  const other = { ...change({ ...a, rev: 4 }, { goal: 'visits' }), best: 3, marks: 1 }, M = shelve(here, [other]); assert.deepEqual(M.map(l => [l.goal, l.best]), [['walk', 9], ['walk', null], ['visits', 3]], 'another question is another level: neither counts for the other'); assert.deepEqual(merge(tidy({ v: 2, made: here }), tidy({ v: 2, made: came })).made, m); assert.equal(rooms(tidy({ v: 2, made: here })), 0);
});
// Every way in which some shelves can be laid together: whoever comes first, and whoever is laid together with whom before.
const orders = L => L.length < 2 ? [L] : L.flatMap((x, i) => orders(L.filter((_, k) => k !== i)).map(r => [x, ...r])), ways = L => L.length < 2 ? L : L.slice(1).flatMap((_, i) => ways(L.slice(0, i + 1)).flatMap(p => ways(L.slice(i + 1)).map(q => [p, q]))), lay = t => t.v ? t : merge(lay(t[0]), lay(t[1])), by = M => M.made.map(l => JSON.stringify(l)).sort(), doors = M => new Map(M.made.map(l => [key(l), l])), many = (k, by) => Array.from({ length: k }, (_, i) => ({ ...level('walk', S.wheel()), id: by + String(i).padStart(4, '0') })),
  laid = (shelves, name = '') => { const each = orders(shelves.map(made => tidy({ v: 2, made }))).map(L => ways(L).map(lay)), all = each.flat(), one = by(all[0]); for (const L of each) for (const M of L) assert.deepEqual(M.made, L[0].made, `${name}: the shelf itself, in its order, depends on who was laid together before`); for (const M of all) { assert.equal(doors(M).size, M.made.length); assert.deepEqual(doors(M), doors(all[0]), `${name}: an address leads somewhere else`); assert.deepEqual(by(M), one, `${name}: not in every order`); assert.deepEqual(tidy(M).made, M.made); assert.deepEqual(merge(M, M).made, M.made, 'twice is once'); } return all; };
test('changed on several machines: whatever anybody made stays, and it makes no difference who meets whom first', () => {
  const a = level('walk', S.wheel()), L = change(a, { goal: 'visits' }), R = change(a, { goal: 'paint', pots: 4 }), goals = all => all[0].made.map(l => l.goal).sort(); assert.equal(L.rev, R.rev); assert.deepEqual(goals(laid([[L], [R]])), ['paint', 'visits']); assert.deepEqual(goals(laid([[a], [L]])), ['visits', 'walk'], 'changed on one of them: as it was, and as it is');
  // changed into two different ones, and one of these only got another name on a third machine: that one is the same level there and here
  const A = { ...L, marks: 7, best: 4 }, B = { ...R, marks: 7, best: 5 }, C = { ...change({ ...L, marks: 1, best: 9 }, { name: 'more soup' }) }; assert.equal(C.rev, 2); const all3 = laid([[A], [B], [C]]); assert.equal(all3.length, 12); for (const M of all3) { assert.equal(M.made.length, 2); const v = M.made.find(l => l.goal === 'visits'); assert.deepEqual([v.name, v.rev, v.best, v.marks], ['more soup', 2, 4, 7]); assert.equal(M.made.find(l => l.goal === 'paint').best, 5); }
  assert.equal(shelve([a], [change(a, { name: 'x' })])[0].name, 'x'); assert.deepEqual(goals(laid([[change(change(a, { goal: 'hands' }), { goal: 'trees' })], [L], [a], [a]])), ['trees', 'visits', 'walk']);
  // and with shelves full of anything
  let seed = 7; const r = n => (seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 >>> 0) % n, any = () => { const marks = r(8); return { id: ['abcd1', 'abcd2'][r(2)], name: ['soup', 'sock', ''][r(3)], ...[{ goal: 'walk' }, { goal: 'visits' }, { goal: 'paint', pots: 3 }, { goal: 'paint', pots: 4 }][r(4)], code: [a.code, level('walk', S.cube()).code][r(2)], rev: r(3), marks, best: r(3) ? r(9) : null, came: !r(2) }; };
  for (let k = 0; k < 60; k++) { const shelves = Array.from({ length: 3 + (k % 10 === 0) }, () => Array.from({ length: r(5) }, any)), had = new Set(shelves.flat().map(key)); for (const M of laid(shelves, `shelves ${k}`)) assert.deepEqual(new Set(M.made.map(key)), had, 'nobody is missing, nobody is there twice'); }
});
test('a memory from anybody cannot say that a level which is here is out of date', () => {
  const mine = { ...level('walk', S.wheel()), code: '0123456789abcdef', rev: 5, best: 4, marks: 7 }, thumbs = L => { let a = 0x9e3779b9, b = 0x41c6ce57; for (const ch of ['', L.goal, L.pots ?? '', L.code].join('|')) { const k = ch.charCodeAt(0); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); a ^= b >>> 15; b ^= a >>> 13; } return [a, b].map(x => (x >>> 0).toString(36).padStart(7, '0').slice(-7)).join('').slice(0, 14); }; // what a level once wrote down about where it came from
  for (const rev of [0, 5, 1e6]) for (const was of [undefined, [thumbs(mine)], [thumbs(mine), mine.id, key(mine), 'abcd1']]) { const evil = { ...mine, code: 'fedcba9876543210', rev, best: 0, marks: 7, was, of: mine.id, old: [key(mine)] }; for (const M of laid([[mine], [evil]])) { assert.equal(M.made.length, 2); assert.deepEqual(M.made.find(l => l.code === mine.code), mine, 'as it was'); assert.equal(M.made.find(l => l.code === evil.code).was, undefined); } for (const M of laid([[mine], [evil], [mine]])) assert.equal(M.made.length, 2); }
});
test('nobody gets a number for something nobody did: solved without one here, a number without solving there', () => {
  const a = level('walk', S.wheel()), done = { ...a, best: null, marks: 1 }, odd = { ...a, best: 5, marks: 0 }; for (const M of [shelve([done], [odd]), shelve([odd], [done]), merge({ v: 2, made: [done] }, { v: 2, made: [odd] }).made]) assert.deepEqual([M[0].marks, M[0].best], [1, null]); assert.deepEqual(tidy({ v: 2, made: [{ ...odd, marks: 6 }] }).made, [a]);
  const s = o => ({ v: 2, ...o }); for (const [p, q] of [[s({ done: { dot: [true] }, marks: { dot: [1] } }), s({ marks: { dot: [0] }, best: { dot: [5] } })]]) for (const M of [merge(p, q), merge(q, p)]) assert.deepEqual([M.done.dot, M.marks.dot, M.best.dot], [[true], [1], [null]]);
});
test('no touches at all is the best there is, and is not lost on the way', async () => {
  const a = { ...level('walk', S.wheel()), best: 0, marks: 7 }; assert.equal(tidy({ v: 2, made: [a] }).made[0].best, 0); assert.equal((await unpack(await pack(tidy({ v: 2, made: [a] })))).made[0].best, 0); for (const M of [shelve([a], [{ ...a, best: 9 }]), shelve([{ ...a, best: 9 }], [a])]) assert.equal(M[0].best, 0);
});
test('how much a shelf holds: no new ones after sixty, but nothing is thrown away when two of them meet', () => {
  const n = many, T = L => tidy({ v: 2, made: L }).made; assert.equal(T(n(SHELF * 2, 'a')).length, SHELF * 2); const M = merge({ v: 2, made: n(SHELF, 'a') }, { v: 2, made: n(SHELF, 'b') }); assert.equal(M.made.length, SHELF * 2); assert.deepEqual(tidy(M).made, M.made, 'and it is all still there tomorrow');
});
// However many there are: if one were dropped after the first two were laid together, what was reached in it would be missing when the third one brings it back.
test('no number of levels is too many, so nothing is missing when the third shelf comes', async () => {
  const x = level('walk', S.wheel()), A = { ...x, name: 'A', best: 9, marks: 1 }, C = { ...x, name: 'C', best: 2, marks: 3 }; for (const B of [many(200, 'b'), [...many(150, 'b'), ...many(150, 'c')]]) for (const M of laid([[A], B, [C]], 'one, many, the same one')) { assert.equal(M.made.length, B.length + 1); const m = M.made.find(l => key(l) === key(x)); assert.deepEqual([m.best, m.marks, m.name], [2, 3, 'C']); }
  for (const M of laid([many(150, 'a'), many(150, 'b'), [...many(150, 'c'), ...many(20, 'a').map(l => ({ ...l, best: 4, marks: 1 }))]], 'three full ones')) { assert.equal(M.made.length, 450); assert.equal(M.made.filter(l => l.best === 4).length, 20); }
  const through = async s => unpack(await pack(s)), s = made => tidy({ v: 2, made }), B = many(200, 'b'), one = await through(merge(await through(merge(s([A]), s(B))), s([C]))), two = await through(merge(s([A]), await through(merge(s(B), s([C]))))); assert.deepEqual(one.made, two.made, 'also packed and unpacked on the way'); assert.equal(one.made.length, 201);
});
test('a memory that nobody could carry any more is not made', async () => {
  const heavy = by => tidy({ v: 2, made: many(300, by).map(l => ({ ...l, code: '0'.repeat(1900) })) }), a = heavy('a'), b = heavy('b'); for (const s of [a, b, merge(a, a)]) { assert.equal(light(s), s); assert.equal((await unpack(await pack(s))).made.length, 300); }
  const both = merge(a, b); assert.equal(both.made.length, 600); assert.throws(() => light(both), { why: 'heavy' }); await assert.rejects(pack(both), { why: 'heavy' }, 'nor packed');
});
// Every way out, and in again through the same door. plain: a browser that cannot squeeze.
const plain = async f => { const C = globalThis.CompressionStream; globalThis.CompressionStream = undefined; try { return await f(); } finally { globalThis.CompressionStream = C; } }, size = x => Buffer.byteLength(typeof x === 'string' ? x : JSON.stringify(x)), weight = s => size({ ...s, muted: undefined, open: undefined }),
  opened = async text => { assert(size(text) <= WRAPPED, `${size(text)} bytes are turned away at the door`); return anything(text); }, WAYS = { link: s => pack(s).then(c => 'https://example.org/#take-' + c), 'link, not squeezed': s => plain(() => pack(s)).then(c => 'https://example.org/#take-' + c), file: async s => toFile(s, '2027-01-02') }, GIFTS = { link: L => give(L).then(c => 'https://example.org/#level-' + c), 'link, not squeezed': L => plain(() => give(L)).then(c => 'https://example.org/#level-' + c), file: async L => levelsFile(L, '2027-01-02') },
  travels = async (s, name) => { light(s); for (const [way, out] of Object.entries(WAYS)) assert.deepEqual((await opened(await out(s))).save, s, `${name}: ${way}`); if (s.made.length) for (const [way, out] of Object.entries(GIFTS)) assert.deepEqual((await opened(await out(s.made))).levels.map(key), s.made.map(key), `${name}: levels as a ${way}`); },
  stays = async (s, name) => { assert.throws(() => light(s), { why: 'heavy' }, name); for (const [way, out] of Object.entries(WAYS)) await assert.rejects(out(s), { why: 'heavy' }, `${name}: ${way}`); await assert.rejects(fromFile(JSON.stringify(s)), { why: 'heavy' }, `${name}: as it lies in the drawer`); },
  upTo = (s, n) => { const w = { ...s, words: [...s.words, ''] }; w.words[w.words.length - 1] = 'a'.repeat(n - weight(w)); assert.equal(weight(w), n); return w; };
test('whatever can be packed can be unpacked, up to the last byte, whichever way it leaves', async () => {
  const code = '426e6e0cp370acicg6pp6840082qt', tiny = Array.from({ length: 8010 }, (_, i) => ({ id: 'x' + i.toString(36).padStart(4, '0'), name: '', goal: 'walk', code })), shapes = { 'very many small levels': { made: tiny }, 'big ones': { made: many(450, 'b').map(l => ({ ...l, code: '0'.repeat(2000), name: '🐌'.repeat(12) })) }, 'words of brackets': { words: Array.from({ length: 9e4 }, (_, i) => '[' + i) }, 'names from elsewhere': { words: Array.from({ length: 3e4 }, (_, i) => '点は散歩' + i) }, 'many small numbers': { tally: Object.fromEntries(Array.from({ length: 6e4 }, (_, i) => ['t' + i, i])) }, 'very many worlds': { done: Object.fromEntries(Array.from({ length: 4e4 }, (_, i) => ['w' + i, [true, false]])) } };
  for (const [name, o] of Object.entries(shapes)) { const s = tidy({ v: 2, done: {}, ...o }); await travels(upTo(s, MOST), `${name}, full`); await stays(upTo(s, MOST + 1), `${name}, one byte more`); }
});
test('a full suitcase that grows heavier by playing says so, and is not packed until something is thrown away', async () => {
  const s = upTo(tidy({ v: 2, done: {}, made: many(3000, 'x') }), MOST); await travels(s, 'full'); assert.equal(light(merge(s, s)).made.length, 3000, 'and itself once more is nothing new'); light(instead(tidy({}), s));
  const later = structuredClone(s); later.words.push('loop'); await stays(later, 'one word learned'); later.made.pop(); await travels(later, 'one thrown away');
});
test('what comes in is weighed as it is and as it will be: nobody gets a memory here that could never leave again', async () => {
  const short = many(9000, 's').map(l => ({ id: l.id, goal: 'walk', code: '0000' })), lean = JSON.stringify({ v: 2, done: {}, made: short }); assert(size(lean) < MOST); assert(weight(tidy(JSON.parse(lean))) > MOST / 2);
  const more = JSON.stringify({ v: 2, done: {}, made: Array.from({ length: 16000 }, (_, i) => ({ id: 's' + String(i).padStart(5, '0'), goal: 'walk', code: '0000' })) }); assert(size(more) < MOST); assert(weight(tidy(JSON.parse(more))) > MOST); await assert.rejects(fromFile(more), { why: 'heavy' });
  // somebody may have written the look of the dot as a very deep hole. it is not one
  const deep = tidy({ v: 2, done: { dot: [true] }, look: { who: 'cat', hat: JSON.parse('['.repeat(3000) + ']'.repeat(3000)), nose: { a: 1 }, pet: null } }); assert.deepEqual([deep.look.who, deep.look.hat, deep.look.nose, deep.look.pet], ['cat', 'none', 'none', null]); assert(toFile(deep, '2027-01-02').length < 2000);
});
test('a level from somebody else never takes the place of one that is here', () => {
  const a = level('walk', S.wheel()), b = { ...a, goal: 'visits', rev: 9, came: true }, w = welcome([a], [a, b, { ...a, id: 'new01' }]); assert.deepEqual(w.map(l => [l.id, l.goal]), [['abcd1', 'visits'], ['new01', 'walk']]); assert.deepEqual(welcome([a, ...w], [a, b, { ...a, id: 'new01' }]), [], 'and not twice');
});
test('changing it, naming it', () => {
  const a = { ...level('walk', S.wheel()), best: 4, marks: 7 }; assert.deepEqual([change(a, { name: 'x' }).best, change(a, { name: 'x' }).rev], [4, 1]); assert.deepEqual([change(a, { goal: 'visits' }).best, change(a, { goal: 'visits' }).marks], [null, 0]); assert.equal(christen([], 0), 'the long way round'); assert.notEqual(christen(['the long way round'], 0), 'the long way round'); const had = []; for (let i = 0; i < 40; i++) had.push(christen(had, .5)); assert.equal(new Set(had).size, 40); assert.match(fresh(), /^[a-z0-9]{10}$/); assert(POTS === 6);
});
