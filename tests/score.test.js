import test from 'node:test';
import assert from 'node:assert/strict';
import { DROPS, drops, dayDrops, ink, level, marksOf, owns } from '../js/score.js';
import { STICKERS } from '../js/stickers.js';
import { KINDS, LOOKS, STEPS, key } from '../js/looks.js';
import { GLASSES, HATS, THINGS, covered } from '../js/closet.js';
import { PETS } from '../js/pets.js';
import * as G from '../js/graph.js';

const blank = (o = {}) => ({ done: {}, marks: {}, best: {}, words: [], bells: [], stickers: [], far: [], days: [], look: { who: 'dot', trail: 'none', off: [], pet: null }, tally: {}, trod: [], ...o });
const worlds = { a: { rooms: [{}, {}], words: [{ id: 'one' }], bells: 1 }, b: { rooms: [{}], words: [{ id: 'two' }], bells: 0, deep: true } };

test('ink is counted from what is remembered', () => {
  assert.equal(ink(blank(), worlds), 0);
  assert.equal(ink(blank({ done: { a: [true] } }), worlds), DROPS.room, 'a room solved before anybody counted');
  assert.equal(ink(blank({ done: { a: [true] }, marks: { a: [7] } }), worlds), DROPS.room + DROPS.own + DROPS.neat);
  assert.equal(ink(blank({ done: { a: [true, true] } }), worlds), 2 * DROPS.room + DROPS.world);
  assert.equal(ink(blank({ done: { b: [true] }, words: ['two'], bells: ['b-1'] }), worlds), 2 * (DROPS.room + DROPS.world + DROPS.word + DROPS.bell), 'twice as much down there');
  assert.equal(ink(blank({ days: ['2027-01-01:3', '2027-01-02:9', '2027-01-03:x'], far: ['egg'] }), worlds), 6 * DROPS.day + DROPS.far, 'at most three drops a day');
  assert.equal(ink(blank({ words: ['gone'], bells: ['gone-1'], done: { gone: [true] } }), worlds), 0, 'what is no longer in the game counts for nothing');
});
test('marks only ever add up', () => { assert.equal(marksOf(blank({ done: { a: [true] }, marks: { a: [2] } }), 'a', 0), 3); assert.equal(marksOf(blank(), 'a', 4), 0); assert.equal(drops(1), 10); assert.equal(drops(7), 20); assert.equal(dayDrops('2027-01-01:-4'), 0); });
test('the bottle', () => { assert.deepEqual(level(0, [60, 90]), { from: 0, to: 60, f: 0 }); assert.deepEqual(level(75, [60, 90]), { from: 60, to: 90, f: .5 }); assert.deepEqual(level(90, [60, 90]), { from: 90, to: null, f: 1 }); });
test('looks: one of each, all of them can be had', () => {
  assert.equal(new Set(LOOKS.map(key)).size, LOOKS.length); assert.equal(new Set(STEPS).size, STEPS.length, 'one present at a time');
  const have = new Set(STICKERS.map(s => s.id)); for (const l of LOOKS) { assert(KINDS[l.kind], l.kind); assert(l.name && l.say, key(l)); if (l.by.sticker) assert(have.has(l.by.sticker), key(l)); assert(l.name === l.name.toLowerCase()); }
  for (const k of ['who', 'hat', 'nose', 'hand', 'trail', 'pen', 'paper', 'voice']) assert(LOOKS.some(l => l.kind === k && owns(l.by, blank(), 0, () => false)), `${k}: something to begin with`);
});
test('the closet: a picture for every name, and a name for every picture', () => {
  for (const [kind, all] of Object.entries({ hat: HATS, nose: GLASSES, hand: THINGS, pet: PETS })) assert.deepEqual(LOOKS.filter(l => l.kind === kind && l.id !== 'none').map(l => l.id).sort(), Object.keys(all).sort(), kind);
  assert(!covered('dot', {})); assert(!covered('dot', { hat: 'none' })); assert(covered('dot', { hat: 'duck' })); assert(!covered('walk', { hat: 'duck' })); assert(covered('disguises', { hand: 'net' }));
});
test('stickers: one of each, and each says how', () => {
  assert.equal(new Set(STICKERS.map(s => s.id)).size, STICKERS.length);
  for (const s of STICKERS) { assert(s.id && s.name && s.say && s.how && s.on && typeof s.when === 'function', s.id); assert(!/!/.test(s.say + s.how), s.id); }
});
test('drawings are recognised however they are drawn, and only by hand', () => {
  const get = id => STICKERS.find(s => s.id === id).when, P = G.make.petersen(), mix = [3, 7, 1, 9, 0, 4, 8, 2, 6, 5], Q = { n: 10, edges: P.edges.map(([a, b]) => [mix[b], mix[a]]) };
  assert(get('peter')({ own: true, graph: Q })); assert(!get('peter')({ own: false, graph: Q })); assert(!get('peter')({ own: true, graph: { n: 10, edges: Q.edges.slice(1) } })); assert(!get('cube')({ own: true, graph: Q }));
});
test('stickers about everything wait until everything is here, and come late to those who were early', () => {
  const get = id => STICKERS.find(s => s.id === id), atlas = [{ id: 'a' }, { id: 'playground' }], deep = [{ id: 'b' }], all = blank({ words: ['one', 'two'], bells: ['a-1', 'b-1'] }), W = { ...worlds, b: { ...worlds.b, bells: 1 } }, x = { save: all, worlds: W, atlas, deep, links: [], done: () => true };
  for (const [id, gone] of [['chorus', 'a'], ['dictionary', 'a'], ['deepbells', 'b'], ['lexicon', 'b']]) { const s = get(id), { [gone]: _, ...rest } = { playground: { rooms: null }, ...W }; assert(s.on.split(' ').includes('map'), id); assert(s.when({}, { ...x, worlds: { playground: {}, ...W } }), id); assert(!s.when({}, { ...x, worlds: rest }), `${id} while somebody is missing`); assert(!s.when({}, { ...x, save: blank(), worlds: { playground: {}, ...W } }), `${id} for nothing`); }
});
test('the page of the day is a guest: it is not one of the neat rooms', () => {
  const s = STICKERS.find(s => s.id === 'feather'), few = { a: Array(24).fill(7) }; assert(!s.when({}, { save: blank({ marks: { ...few, day: [7] } }), worlds })); assert(s.when({}, { save: blank({ marks: { a: Array(25).fill(4) } }), worlds }));
});
