// The garden under a finger, without a browser: it is wider than a phone, so a finger can touch it or drag it, and somebody may be walking meanwhile.
import { finger, g, run, size } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { garden } from '../js/garden/map.js';
import { sow } from '../js/garden/index.js';

await sow(); size(390, 844); const at = id => garden.put(garden.N[id]), seen = []; garden.touch = (f => function (...a) { seen.push('touch'); return f.apply(this, a); })(garden.touch); garden.visit = (f => function (id, ...a) { seen.push(id); return f.call(this, id, ...a); })(garden.visit);
const begin = async (id = 'stars-1') => { g.go(garden, id); await run(1); seen.length = 0; assert(garden.wide.w > g.full.w, 'wider than the screen'); };

test('a finger that is taken away has not touched a flower', async () => { await begin(); finger.down(at('stars-1')); finger.lost(); await run(.2); assert.deepEqual(seen, []); assert.equal(garden.held, null); finger.tap(at('stars-1')); assert.deepEqual(seen, ['touch', 'stars-1']); });
test('whoever drags decides what is seen, also while somebody is walking', async () => {
  await begin('corners-1'); garden.visit('cubes-1'); await run(.1); const going = () => garden.leg || garden.path.length; assert(going()); const y = g.full.y + g.full.h * .3; finger.down({ x: 60, y }); for (const x of [30, 0, -40]) finger.move({ x, y }); const { x } = garden.cam; await run(.25); assert(going(), 'still on the way'); assert.equal(garden.cam.x, x);
  finger.up({ x: -40, y }); assert(!seen.includes('touch')); await run(.25); assert(going()); assert(garden.cam.x > x + 5, 'and then it follows again');
});
test('a touch means what was under the finger when it landed', async () => { await begin(); const p = at('stars-1'); garden.look('marbles-1'); finger.down(p); await run(.5); assert(Math.abs(at('stars-1').x - p.x) > 40, 'the garden has moved on'); finger.up(p); assert.deepEqual(seen, ['touch', 'stars-1']); });
