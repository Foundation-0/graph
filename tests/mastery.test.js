import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, aim, all, known, medal, most, pace, points, smooth, swift, tier } from '../js/mastery.js';
import { PAR } from '../js/par.js';
import { merge } from '../js/luggage.js';
import { tidy } from '../js/save.js';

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
test('what has no number has no tier', () => { const s = mem({ done: { day: [true], playground: [true] }, marks: { day: [7] }, best: { day: [1] } }); assert.equal(tier(s, 'day', 0), 0); assert.equal(all(s), 0); assert.equal(pace('day', 0, 1), 0); });
test('two memories on top of each other: nobody loses a point', () => {
  const some = seed => { let x = seed; const r = () => (x = x * 16807 % 2147483647) / 2147483647, o = { done: {}, best: {}, marks: {} }; for (const [id, L] of Object.entries(PAR)) { o.done[id] = L.map(() => r() < .6); o.best[id] = L.map((n, i) => o.done[id][i] && r() < .9 ? 1 + Math.floor(r() * n * 2.4) : null); o.marks[id] = L.map((n, i) => o.done[id][i] ? 1 | (o.best[id][i] && o.best[id][i] <= n ? 4 : 0) : 0); } return mem(o); };
  for (let k = 1; k < 40; k++) { const a = some(k), b = some(k * 77 + 3), m = merge(a, b); for (const [id, i] of rooms) assert.equal(tier(m, id, i), Math.max(tier(a, id, i), tier(b, id, i)), `${id}-${i + 1}`); }
});
test('a line behind the dot for every point', () => { for (const t of [0, 1, 2, 3]) assert.equal(medal(t).match(/<path/g)?.length ?? 0, t); });
