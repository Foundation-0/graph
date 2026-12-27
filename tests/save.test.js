import test from 'node:test';
import assert from 'node:assert/strict';
import { older, shift } from '../js/save.js';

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
