import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, aim, all, known, least, medal, most, pace, points, smooth, swift, tier } from '../js/mastery.js';
import { PAR } from '../js/par.js';
import { fromFile, merge, pack, toFile, unpack } from '../js/luggage.js';
import { finish, mark, save, tidy } from '../js/save.js';
import { BEDS } from '../js/garden/index.js';

const mem = (o = {}) => tidy({ v: 2, ...o }), rooms = Object.entries(PAR).flatMap(([id, L]) => L.map((n, i) => [id, i, n]));

test('every room has three tiers, and they lie apart', () => {
  assert.deepEqual(TIERS.slice(1), ['steady', 'smooth', 'swift']);
  for (const [id, i, n] of rooms) {
    assert.equal(swift(id, i), n); assert(smooth(n) >= n + 2, `${id}-${i + 1}: something between swift and steady`);
    const L = [1, n, n + 1, smooth(n), smooth(n) + 1, 999].map(k => pace(id, i, k)); assert.deepEqual(L, [3, 3, 2, 2, 1, 1], `${id}-${i + 1}`);
    for (let k = 1, was = 3; k < 120; k++) { const t = pace(id, i, k); assert(t <= was && t >= 1, 'one touch more is never worth more'); was = t; }
    assert.equal(pace(id, i, aim(id, i, 1)), 2); assert.equal(pace(id, i, aim(id, i, 2)), 3); assert.equal(aim(id, i, 3), 0, 'nothing above the top');
  }
});
test('one, two, three points, counted from what is remembered', () => {
  const [a, b, c] = PAR.hands, s = mem({ done: { hands: [true, true, true, true] }, best: { hands: [a, b + 1, smooth(c) + 1, null] }, marks: { hands: [5, 1, 1, 1] } });
  assert.deepEqual([0, 1, 2, 3, 4].map(i => tier(s, 'hands', i)), [3, 2, 1, 1, 0]); assert.equal(points(s, 'hands'), 7); assert.equal(all(s), 7); assert.equal(most('hands'), 15); assert.equal(all(mem()), 0);
});
test('whoever played before there were tiers has them already', () => {
  assert.equal(tier(mem({ done: { dot: [true] } }), 'dot', 0), 1, 'solved before anybody counted touches');
  assert.equal(tier(mem({ done: { dot: [true] }, marks: { dot: [4] }, best: { dot: [99] } }), 'dot', 0), 3, 'neat once, when the number was another one');
  assert.equal(tier(mem({ done: { dot: [true] }, marks: { dot: [3] }, best: { dot: [PAR.dot[0]] } }), 'dot', 0), 3); assert.equal(tier(mem({ best: { dot: [1] } }), 'dot', 0), 0, 'touched, but not solved');
});
test('a world is known when every room of it is swift, and not before', () => {
  const s = mem({ done: { walk: PAR.walk.map(() => true) }, best: { walk: [...PAR.walk] } }); assert(known(s, 'walk')); s.best.walk[2]++; assert(!known(s, 'walk')); assert.equal(points(s, 'walk'), most('walk') - 1); assert(!known(s, 'day')); assert(!known(s, 'nowhere'));
});
test('what has no number has no tier', () => { const s = mem({ done: { day: [true], playground: [true] }, marks: { day: [7] }, best: { day: [1] } }); assert.equal(tier(s, 'day', 0), 0); assert.equal(all(s), 0); assert.equal(pace('day', 0, 1), 0); assert.equal(most('day'), 0); assert(!known(s, 'day'), 'nought of nought is not by heart'); });
test('a number without a solved room is worth nothing, also on top of somebody who solved it', () => {
  const A = { done: { dot: [true] }, best: { dot: [null] } }; assert.equal(tier(mem(A), 'dot', 0), 1);
  for (const B of [{ done: { dot: [false] }, best: { dot: [5] } }, { best: { dot: [0] } }, { marks: { dot: [6] } }, { marks: { dot: [4] }, best: { dot: [1] } }]) { assert.equal(tier(mem(B), 'dot', 0), 0); for (const [x, y] of [[A, B], [B, A]]) for (const f of [mem, o => ({ v: 2, ...o })]) { const m = merge(f(x), f(y)); assert.equal(tier(m, 'dot', 0), 1, JSON.stringify(B)); assert.equal(m.best.dot[0], null); } }
  assert.equal(tier(merge(mem({ done: { dot: [true] }, best: { dot: [99] } }), mem({ best: { dot: [5] } })), 'dot', 0), 1, 'and it does not pass for a better walk');
});
test('the first win after such a number came along counts for what it was', () => {
  for (const B of [{ best: { dot: [5] } }, { best: { dot: [5] }, marks: { dot: [4] } }]) { Object.assign(save, mem(B)); assert.equal(tier(save, 'dot', 0), 0); finish('dot', 0); assert.equal(mark('dot', 0, 1, 99), 1); assert.equal(save.best.dot[0], 99); assert.equal(tier(save, 'dot', 0), 1); assert.equal(points(save, 'dot'), 1); } Object.assign(save, mem());
});
test('nought touches are a number: whoever rings the bell at once has touched nothing', async () => {
  const s = mem({ done: { arrows: [false, false, false, true] }, best: { arrows: [null, null, null, 0] } }); assert.equal(s.best.arrows[3], 0); assert.equal(tier(s, 'arrows', 3), 3); assert.equal(pace('arrows', 3, 0), 3);
  assert.equal((await unpack(await pack(s))).best.arrows[3], 0); assert.equal((await fromFile(toFile(s, '2027-01-01'))).best.arrows[3], 0);
  for (const b of [null, 0, 7, 99]) { const o = mem({ done: { arrows: [false, false, false, true] }, best: { arrows: [null, null, null, b] } }); assert.equal(merge(s, o).best.arrows[3], 0); assert.equal(merge(o, s).best.arrows[3], 0); }
  for (const bad of [-1, '4', NaN, 'x', true, undefined]) assert.equal(mem({ done: { dot: [true] }, best: { dot: [bad] } }).best.dot[0], null, String(bad));
});
test('two memories on top of each other: nobody loses a point', () => {
  const some = seed => { let x = seed; const r = () => (x = x * 16807 % 2147483647) / 2147483647, o = { done: {}, best: {}, marks: {} }; for (const [id, L] of Object.entries(PAR)) { o.done[id] = L.map(() => r() < .6); o.best[id] = L.map((n, i) => (o.done[id][i] ? r() < .9 : r() < .3) ? Math.floor(r() * n * 2.4) : null); o.marks[id] = L.map((n, i) => o.done[id][i] ? 1 | (o.best[id][i] !== null && o.best[id][i] <= n ? 4 : 0) : r() < .1 ? 6 : 0); /* some numbers and marks have no room to go with them */ } return mem(o); };
  for (let k = 1; k < 40; k++) { const a = some(k), b = some(k * 77 + 3), m = merge(a, b); for (const [id, i] of rooms) assert.equal(tier(m, id, i), Math.max(tier(a, id, i), tier(b, id, i)), `${id}-${i + 1}`); }
});
test('in the garden there is nothing to hurry for: no tiers, no points, and nobody writes down a best', () => {
  for (const { id } of BEDS) { assert.equal(most(id), 0, id); finish(id, 0); mark(id, 0, 7, null); assert.equal(save.best[id][0], undefined); assert.equal(tidy(JSON.parse(JSON.stringify(save))).best[id][0] ?? null, null); assert.equal(tier(save, id, 0), 0); assert.equal(known(save, id), false); assert.equal(pace(id, 0, 0), 0); assert.equal(aim(id, 0, 0), 0); }
});
test('a best that somebody carried into the garden is shown to nobody, and a bell rung at once keeps its 0', () => {
  const there = tidy({ v: 2, done: { seeds: [true], arrows: [0, 0, 0, true] }, marks: { seeds: [7], arrows: [0, 0, 0, 7] }, best: { seeds: [0], arrows: [0, 0, 0, 0] } }), here = tidy({ v: 2, done: { seeds: [true, true] }, marks: { seeds: [3, 3] } });
  for (const s of [merge(here, there), merge(there, here)].map(s => tidy(JSON.parse(JSON.stringify(s))))) { assert.equal(least(s, { id: 'seeds', garden: true }, 0), undefined); assert.equal(least(s, { id: 'seeds', garden: true }, 1), undefined, 'not null either: null is less than one touch'); assert.equal(least(s, { id: 'arrows' }, 3), 0); assert.equal(least(s, { id: 'walk' }, 0), undefined); }
});
test('a line behind the dot for every point', () => { for (const t of [0, 1, 2, 3]) assert.equal(medal(t).match(/<path/g)?.length ?? 0, t); });
