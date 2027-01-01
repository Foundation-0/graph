// A finger that is taken away has not touched anything: what it held goes back, and nobody has won, tried or made anything by it.
import { enter, finger, g, run, said, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import seeds from '../js/garden/seeds.js';
import stars from '../js/garden/stars.js';
import { dig } from '../js/deep/index.js';
import { worlds } from '../js/worlds/index.js';
import * as two from '../js/two.js';
import { save } from '../js/save.js';

seeds.id = 'seeds'; stars.id = 'stars'; seeds.garden = stars.garden = true;

test('in rows: a row that was nearly made is not made', async () => {
  const L = await enter(seeds, 0), [{ from, to }] = L.hint(); assert.equal(g.stage.nodes.length, 8); const before = g.stage.nodes.map(n => [n.hx, n.hy]).join();
  finger.drag(from, to, 'lost'); await run(1.5); assert.doesNotMatch(said(), /left over/); assert.equal(g.stage.nodes.map(n => [n.hx, n.hy]).join(), before); assert.equal(g.stage.nodes.length, 8);
  finger.drag(from, to); assert.match(said(), /no one left over/); // the same, and let go
});
test('a star in pieces: the piece springs back', async () => {
  const L = await enter(stars, 2); finger.drag(g.stage.nodes[0], g.stage.nodes[3]); await run(12, () => /three pieces/.test(said())); assert.match(said(), /three pieces/); await run(1); const [{ from, to }] = L.hint();
  finger.drag(from, to, 'lost'); await run(2); assert.doesNotMatch(said(), /rows/); assert.equal(L.hint().length, 1); for (const n of g.stage.nodes) { assert.equal(n.hx, n.sx); assert.equal(n.hy, n.sy); }
  finger.drag(L.hint()[0].from, to); await run(6, () => /three rows/.test(said())); assert.match(said(), /three rows of four/); assert.equal(world.won, false);
});
test('under the paper: a line the finger was lost on is not cut, and nobody has tried anything', async () => {
  await dig(); const L = await enter(worlds.drum, 2); assert.equal(L.hint().length, 3); await run(.3); const at = () => { const p = L.hint()[0].from; return typeof p === 'function' ? p() : p; };
  finger.down(at()); finger.lost(); await run(.3); assert.doesNotMatch(said(), /slower|belong|counts?\./); assert.equal(L.hint().length, 3); finger.tap(at()); await run(.3); assert.match(said(), /it got slower/); assert.equal(L.hint().length, 2);
});
test('two people: a finger that is taken away does not count there either', async () => {
  two.start(true); const L = await enter(seeds, 0), [{ from, to }] = L.hint(), before = g.stage.nodes.map(n => n.hx).join(); finger.drag(from, to, 'lost'); await run(1.5); two.start(false);
  assert.doesNotMatch(said(), /left over/); assert.equal(g.stage.nodes.map(n => n.hx).join(), before);
});
test('nobody counts touches in the garden: there is no best to remember', async () => {
  await enter(stars, 0); for (const k of [2, 3, 1]) { finger.drag(g.stage.nodes[0], g.stage.nodes[k]); await run(4); } assert.equal(world.won, true); assert.deepEqual(save.best.stars, []); assert(save.marks.stars[0] & 1);
});
