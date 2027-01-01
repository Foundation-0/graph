// Touching whoever comes along: with the real js/main.js, from both maps, the garden and from home, and back to where one stood.
import { bubble, g, run } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';

Object.assign(globalThis, { history: { state: null, pushState(s, _, h) { this.state = s; location.hash = h; }, replaceState(s, _, h) { location.hash = h; }, back() { location.hash = this.state.from; this.state = null; } } });
const byId = {}, page = globalThis.document; globalThis.document = new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => byId[id] ??= ['c', 'say'].includes(id) ? page.getElementById(id) : new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'getBoundingClientRect' ? () => ({ x: 0, y: 0, width: 40, height: 40 }) : page.getElementById('any')[k] }) : page[k] });
console.log = () => {}; // the game says hello there, and the test runner of Node 22 sometimes stumbles over it
await import('../js/main.js'); const { map, below, garden, home, world, worlds } = globalThis.dot, { save, tidy } = await import('../js/save.js'), { gather } = await import('../js/company/index.js'), { meet, petted, stands } = await import('../js/company/meet.js'), { wear } = await import('../js/world.js'); await gather(); await (await import('../js/garden/index.js')).sow(); await (await import('../js/deep/index.js')).dig();
const play = s => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, tidy({ v: 2, met: true, fell: true, sown: true, done: { dot: [true] }, look: { pet: 'duckling' }, ...s })); wear(); }, still = () => run(4, () => !g.veil);
// Where the animal is, as far as the picture goes: whoever draws it tells. Without a picture it is told here
const pet = async (x = 120, y = 90) => { stands(x, y, 20); assert(petted({ x: x + 5, y })); assert(!petted({ x: x + 200, y })); g.scene.down({ x, y }); g.scene.up?.({ x, y }); await still(); }, leave = async () => { world.key('Escape'); await still(); };

test('on the map: it plays, and afterwards one stands where one stood, and lives where one lived', async () => {
  play({ at: 'hands' }); g.go(map); await run(.2); map.at = 2; await pet(); assert.equal(g.scene, world); assert.equal(world.w.id, 'duckling'); assert.equal(world.i, 0); assert.equal(location.hash, '#duckling-1'); assert.equal(save.at, 'hands', 'nobody lives with a duckling'); await leave(); assert.equal(g.scene, map); assert.equal(map.at, 2); assert.equal(save.at, 'hands');
});
test('it goes on with the first room that is new', async () => { play({ at: 'dot', done: { dot: [true], duckling: [true] } }); g.go(map); await run(.2); await pet(); assert.equal(world.i, 1); await leave(); });
test('in the garden, under the paper, and at home', async () => {
  play({ at: 'dot' }); g.go(garden, 'stars-1'); await run(3); await pet(); assert.equal(world.w?.id, 'duckling'); await leave(); assert.equal(g.scene, garden); assert.equal(garden.at, 'stars-1');
  play({ at: 'lamps' }); g.go(below); await run(.2); below.at = below.seat('chase'); await pet(); assert.equal(g.scene, world); await leave(); assert.equal(g.scene, below); assert.equal(below.at, below.seat('chase'));
  play({ at: 'dot' }); g.go(map); await run(.2); map.at = 3; document.getElementById('b-home').onclick(); await still(); assert.equal(g.scene, home); await pet(); assert.equal(g.scene, world); await leave(); assert.equal(g.scene, home, 'back home, and not on the map'); home.out(); await still(); assert.equal(g.scene, map); assert.equal(map.at, 3, 'and from there to where one was before');
});
test('whoever does not know a game yet says hello, and without anybody there is nobody to touch', async () => {
  play({ look: { pet: 'kitten' } }); g.go(map); await run(.2); const said = []; stands(0, 0, 20); assert.equal(meet(s => said.push(s)), true); await still(); assert.equal(g.scene, map); assert.deepEqual(said, ['it had its fish, its milk and its sun.']); play({ look: { pet: null } }); stands(0, 0, 20); assert(!petted({ x: 0, y: 0 })); assert.equal(meet(), false);
  for (const id of ['__proto__', 'constructor', 'nobodyatall']) { play({ look: { pet: id } }); g.go(map); await run(.2); stands(0, 0, 20); assert.doesNotThrow(() => meet(() => {})); await still(); assert.equal(g.scene, map); }
});
test('whoever has not played with it yet is asked, once per visit, and nobody else is', async () => {
  const idle = async s => { play(s); g.go(map); await run(.2); stands(120, 90, 20); const said = [], say = g.say; g.say = s => { if (s) said.push(s); }; try { for (let k = 0; k < 3; k++) { map.idle = 6; g.ghost(null); await run(.3); } } finally { g.say = say; } return said.filter(s => /would like to play/.test(s)); };
  assert.deepEqual(await idle({ look: { pet: 'caterpillar' } }), ['the long friend would like to play. touch it.']); for (const s of [{ look: { pet: 'caterpillar' }, done: { dot: [true], caterpillar: [true] } }, { look: { pet: 'kitten' } }, { look: { pet: null } }]) assert.deepEqual(await idle(s), []);
  const helps = async s => { play(s); g.go(map); await run(.2); const said = [], say = g.say; g.say = s => { if (s) said.push(s); }; try { for (let k = 0; k < 3; k++) { map.idle = 6; g.ghost(null); await run(.3); } } finally { g.say = say; } return said.filter(s => /helps now/.test(s)); };
  assert.deepEqual(await helps({ look: { pet: 'mouse' }, done: { dot: [true], mouse: [true] } }), ['the mouse helps now. touch it when you are in a room.']); assert.deepEqual(await helps({ look: { pet: 'mouse' }, done: { dot: [true], mouse: [true] }, tally: { trick: 2 } }), [], 'whoever has found that out needs not be told'); assert.deepEqual(await helps({ look: { pet: 'kitten' }, done: { dot: [true], kitten: [true] } }), []);
});
test('whoever touches it before its rooms are here still gets to play, unless they have gone on', async () => {
  const late = worlds.duckling; play({ at: 'dot' }); g.go(map); await run(.2); delete worlds.duckling; stands(0, 0, 20); assert.equal(meet(() => assert.fail('no hello instead')), true); assert.equal(g.scene, map); worlds.duckling = late; await new Promise(setImmediate); await still(); assert.equal(world.w?.id, 'duckling'); assert.equal(g.scene, world); await leave();
  delete worlds.duckling; stands(0, 0, 20); meet(); g.go(garden, 'stars-1'); worlds.duckling = late; await new Promise(setImmediate); await still(); assert.equal(g.scene, garden); g.go(map); await run(.2);
});
test('a link leads there too, also before they have come, and the end is worth what other rooms are worth', async () => {
  play({ at: 'walk' }); g.go(map); await run(.2); location.hash = '#mouse-1'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(world.w.id, 'mouse'); await leave(); assert.equal(g.scene, map); assert.equal(save.at, 'walk');
  play({ look: { pet: 'kitten' }, done: { dot: [true], mouse: [true, true] } }); g.go(world, worlds.mouse, 2, { hello: false }); await run(.2); g.win({ say: 'yes.' }); await run(1); assert.deepEqual(save.done.mouse, [true, true, true]); assert.equal(save.look.pet, 'kitten', 'whoever comes along is not sent away'); assert.equal(save.marks.mouse[2] & 1, 1); world.next?.(); await run(3); g.layer?.up?.(); await still(); assert.notEqual(g.scene, null);
});
