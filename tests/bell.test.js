// Some rooms are won by ringing the bell and touching nothing at all. That is swift, and it stays swift.
import { enter, finger, g, run, said, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import arrows from '../js/worlds/arrows.js';
import { known, points, tier } from '../js/mastery.js';
import { merge } from '../js/luggage.js';
import { save, tidy } from '../js/save.js';

arrows.id = 'arrows';
const ring = async () => { world.nope(); await run(90, () => world.won); assert(world.won, said()); };
test('the bell, at once: nought touches, three points, and no worse walk changes that', async () => {
  await enter(arrows, 3); assert.equal(world.touches, 0); await ring(); assert.equal(save.best.arrows[3], 0); assert.equal(tier(save, 'arrows', 3), 3);
  await enter(arrows, 3); for (let i = 0; i < 99; i++) finger.tap({ x: g.full.x + 20, y: g.full.y + 20 }); assert.equal(world.touches, 99); await ring(); assert.equal(save.best.arrows[3], 0, 'the best is still nothing at all'); assert.equal(points(save, 'arrows'), 3);
  const later = tidy(JSON.parse(JSON.stringify(save))); assert.equal(later.best.arrows[3], 0); assert.equal(merge(later, tidy({ v: 2, done: { arrows: [false, false, false, true] }, best: { arrows: [null, null, null, 99] } })).best.arrows[3], 0); assert(!known(later, 'arrows'));
});
test('and ringing after many touches is only steady', async () => {
  Object.assign(save, tidy({ v: 2 })); await enter(arrows, 3); for (let i = 0; i < 40; i++) finger.tap({ x: g.full.x + 20, y: g.full.y + 20 }); await ring(); assert.equal(save.best.arrows[3], 40); assert.equal(tier(save, 'arrows', 3), 1);
  await enter(arrows, 3); await ring(); assert.equal(save.best.arrows[3], 0); assert.equal(tier(save, 'arrows', 3), 3);
});
