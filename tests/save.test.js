import test from 'node:test';
import assert from 'node:assert/strict';
import { older, shift } from '../js/save.js';
import { DROPS, dayDrops, ink, marksOf, tear } from '../js/score.js';
import { STICKERS } from '../js/stickers.js';

test('rooms built later do not steal the ticks of older ones', () => {
  const o = older({ done: { sixes: [true, true, true, true], tangle: [true, true, true, true, true], trees: [true, false, true], walk: [true, true] }, bells: ['sixes-2', 'sixes-4', 'tangle-4', 'walk-4', 'odd'], words: ['x'] });
  assert.deepEqual(o.done.sixes.map(Boolean), [false, true, true, true, true]);
  assert.deepEqual(o.done.tangle.map(Boolean), [true, true, true, true, false, false, true]);
  assert.deepEqual(o.done.trees.map(Boolean), [true, false, false, true]);
  assert.deepEqual(o.done.walk, [true, true]);
  assert.deepEqual(o.bells, ['sixes-3', 'sixes-5', 'tangle-4', 'walk-4', 'odd']);
  assert.deepEqual(o.words, ['x']);
  for (const id of ['trees', 'tangle', 'sixes']) { const S = [0, 1, 2, 3, 4].map(i => shift(id, i)); assert.equal(new Set(S).size, 5); }
  assert.deepEqual(older({}), { done: {}, bells: [] });
});
const KEY = 'a-dot-went-for-a-walk', wake = async (s, k) => { globalThis.localStorage = { getItem: () => typeof s === 'string' ? s : JSON.stringify(s), setItem() {} }; try { return (await import(`../js/save.js?${KEY}-${k}`)).save; } finally { delete globalThis.localStorage; } };
test('a save from before ink keeps everything, and lacks nothing', async () => {
  const was = { v: 2, done: { dot: [true, true, true, true], walk: [true, null, true] }, words: ['graph', 'connected'], bells: ['walk-3'], woke: ['walk', 'hands'], muted: true, open: false, met: true, at: 'walk' }, s = await wake(was, 'old');
  assert.deepEqual(s.done, { dot: [true, true, true, true], walk: [true, false, true] }); for (const k of ['words', 'bells', 'woke', 'muted', 'open', 'met', 'at']) assert.deepEqual(s[k], was[k], k);
  assert.deepEqual([s.marks, s.best, s.stickers, s.far, s.days, s.tally, s.fell, s.woken, s.look.who, s.look.off], [{}, {}, [], [], [], {}, false, false, 'dot', []]);
});
test('what is written down today is read again tomorrow', async () => {
  const s = await wake({}, 'new'); Object.assign(s, { marks: { dot: [7, 0, 3] }, best: { dot: [4, null, 9] }, stickers: ['line'], trod: ['dot-hands'], far: ['egg'], days: ['2027-01-01:3'], tally: { steps: 9 }, day: '2027-01-01', fell: true, woken: true }); s.look.off.push('walk'); s.look.pet = 'lamps'; assert.deepEqual(await wake(s, 'again'), s);
});
test('nonsense in the drawer does not keep the dot from walking', async () => {
  for (const [i, x] of ['null', '7', '"x"', '[]', '{"v":2,"done":7,"marks":{"dot":5},"look":{"off":null},"tally":{"steps":"many"},"days":[1,2]}', '{"v":2,"look":"red","words":{}}', 'not json'].entries()) { const s = await wake(x, 'odd' + i); assert.deepEqual([s.look.off, s.words, s.days, s.tally, s.look.who], [[], [], [], {}, 'dot'], x); }
});
test('two tries at one page of the day add up, and are still there tomorrow', async () => {
  const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  try {
    const { save, mark, keep } = await import(`../js/save.js?${KEY}-two`), date = '2027-01-05', perfect = STICKERS.find(s => s.id === 'perfect'), won = bits => { mark('day', 0, bits, 1); save.days = tear(save.days, date, marksOf(save, 'day', 0)); keep(); return dayDrops(save.days.find(d => d.startsWith(date))); };
    save.days.push('2027-01-04:1'); let n = won(5); assert.equal(n, 2, 'helped, but right at once'); assert.equal(perfect.when({ drops: n, date }), false);
    n = won(3); assert.equal(n, 3, 'nobody helped, but not right at once'); assert.equal(perfect.when({ drops: n, date }), true); assert.equal(won(1), 3, 'nothing is taken back');
    const { save: again } = await import(`../js/save.js?${KEY}-three`); assert.notEqual(again, save); assert.deepEqual(again.days, ['2027-01-04:1', `${date}:3`]); assert.equal(marksOf(again, 'day', 0), 7); assert.equal(ink(again, {}), 4 * DROPS.day);
  } finally { delete globalThis.localStorage; }
});
