// Some rooms are won by ringing the bell and touching nothing at all. That is swift, and it stays swift.
import { enter, finger, g, heard, run, said, told, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import arrows from '../js/worlds/arrows.js';
import { known, points, smooth, swift, tier } from '../js/mastery.js';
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
test('whoever only listens is told how it went, also where there are no tiers', async () => {
  Object.assign(save, tidy({ v: 2 })); const win = async (w, i, touches, help) => { await enter(w, i); assert.equal(heard(), ''); world.touches = touches; world.help = help; world.win({ say: 'yes.' }); told(); await run(1.5); const [s, ...more] = told(); assert.deepEqual(more, [], 'once'); assert.equal(heard(), s); world.leave(); assert.equal(heard(), '', 'and then no more'); return s; };
  const room = () => ({ par: 5 }), day = { id: 'day', name: '', guest: true, pal: arrows.pal, words: [], rooms: [room] }; assert.equal(await win(day, 0, 4), 'found it, by yourself, 4 touches'); assert.equal(await win(day, 0, 1), 'found it, by yourself, 1 touch'); assert.equal(await win(day, 0, 9, true), 'found it, with a hand, 9 touches. neat is 5'); assert.match(await win(arrows, 0, 40), /^steady \+1, by yourself, 40 touches\. smooth is \d+$/);
});
test('whoever comes back and only listens hears each tier as it goes by, once, and not every touch', async () => {
  Object.assign(save, tidy({ v: 2 })); const at = { x: g.full.x + 20, y: g.full.y + 20 }, all = swift('arrows', 3), some = smooth(all), listen = async () => { const L = []; for (let n = 1; n <= some + 9; n++) { finger.tap(at); assert.equal(world.touches, n); L.push(...told().map(s => [n, s])); } await run(.5); L.push(...told()); return L; }; // everything that is said, not only what is new: the same words again are heard again
  await enter(arrows, 3); assert.equal(heard(), ''); told(); assert.deepEqual(await listen(), [], 'the first time nobody is told that anybody counts'); await ring(); told();
  await enter(arrows, 3); assert.deepEqual(told().filter(Boolean), [`swift: up to ${all} touches`]); assert.deepEqual(await listen(), [[all + 1, `smooth: up to ${some} touches`], [some + 1, 'steady']]);
});
