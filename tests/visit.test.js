// Home is only a visit: with the real js/main.js, from either map or the garden, and back to where one stood.
import { bubble, g, run } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const gone = []; Object.assign(globalThis, { history: { state: null, pushState(s, _, h) { this.state = s; location.hash = h; }, replaceState(s, _, h) { location.hash = h; }, back() { gone.push(1); location.hash = this.state.from; this.state = null; } } });
const byId = {}, page = globalThis.document; globalThis.document = new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => byId[id] ??= ['c', 'say'].includes(id) ? page.getElementById(id) : new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'getBoundingClientRect' ? () => ({ x: 0, y: 0, width: 40, height: 40 }) : page.getElementById('any')[k] }) : page[k] });
console.log = () => {}; // the game says hello there, and the test runner of Node 22 sometimes stumbles over it
await import('../js/main.js'); const { map, below, garden, home, world } = globalThis.dot, { save, tidy } = await import('../js/save.js'), { ATLAS } = await import('../js/worlds/index.js'), { table } = await import('../js/duet/table.js');
const button = id => document.getElementById(id), press = (id = 'b-home') => { assert.equal(button(id).hidden, false, 'the button is there'); button(id).onclick(); };
const play = s => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, tidy({ v: 2, met: true, fell: true, done: { dot: [true] } /* a point, or there is no home to go to yet */, ...s })); }, still = () => run(4, () => !g.veil), visit = async () => { press(); await still(); assert.equal(g.scene, home); }, back = async () => { home.out(); await still(); };

test('a garden that is still on its way does not come between somebody and their home', async () => {
  play({ at: 'dot' }); g.go(map); await run(.2); location.hash = '#garden'; bubble('hashchange', { x: 0, y: 0 }); press(); await (await import('../js/garden/index.js')).sow(); await new Promise(setImmediate); await still(); assert.equal(g.scene, home);
});
test('above, on another dot than the last world', async () => {
  play({ at: 'dot', done: { dot: [true, true, true] } }); g.go(map); await run(.2); map.at = 1; await visit(); await back(); assert.equal(g.scene, map); assert.equal(map.at, 1); assert.equal(save.at, 'dot', 'and nothing was opened');
});
test('up from the deep, and home: back is up here', async () => {
  play({ at: 'lamps' }); g.go(below); await run(.2); g.climb(); await still(); assert.equal(g.scene, map); assert.equal(map.at, 0); await visit(); await back(); assert.equal(g.scene, map); assert.equal(map.at, 0); assert.equal(save.at, 'lamps');
});
test('down there it goes back to the same dot, also to one without a name', async () => {
  play({ at: 'lamps' }); g.go(below); await run(.2); const seat = below.seat('chase'), odd = Array.from({ length: 40 }, (_, i) => i).find(i => !['lamps', 'chase', 'sand', 'drum', 'doors', 'forever', 'nobody'].some(id => below.seat(id) === i)); for (const at of [seat, odd]) { below.at = at; await visit(); await back(); assert.equal(g.scene, below); assert.equal(below.at, at); }
});
test('from the garden it goes back to the same plant, and a way out that was left halfway is open the next time', async () => {
  await (await import('../js/garden/index.js')).sow(); play({ at: 'dot', sown: true }); for (const at of ['stars-1', 'marbles-1']) { g.go(garden, at); await run(.2); await visit(); await back(); assert.equal(g.scene, garden); assert.equal(garden.at, at); await visit(); location.hash = '#garden'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, garden); assert.equal(garden.at, at, 'also with the back button'); }
  g.go(map); await run(.2); g.go(garden); await run(.2); garden.out(); g.go(map); await run(.2); g.go(garden); await run(.2); garden.out(); await run(3, () => g.scene === map); assert.equal(g.scene, map);
  play({ at: 'cubes', sown: true }); g.go(world, dot.worlds.cubes, 0, { hello: false }); location.hash = '#home'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, home); await back(); assert.equal(g.scene, garden, 'whoever comes by a link goes to where they were last');
});
test('the back button of the browser goes the same way, and a link goes to the last world', async () => {
  play({ at: 'dot', done: { dot: [true, true, true] } }); g.go(map); await run(.2); map.at = 2; await visit(); location.hash = '#map'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, map); assert.equal(map.at, 2);
  play({ at: ATLAS[3].id }); g.go(world, dot.worlds[ATLAS[3].id], 0, { hello: false }); location.hash = '#home'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, home); await back(); assert.equal(g.scene, map); assert.equal(map.at, 3);
});
test('the newest wish counts: whoever presses a button while the paper slides or the dot walks gets there', async () => {
  const late = async what => { press(); await still(); assert.equal(g.scene, home, what); };
  for (const calm of [false, true]) for (const sec of calm ? [0] : [0, .3, .7, .8, 1.05]) { play({ at: 'dot', sown: true }); g.calm = calm; g.go(garden, 'stars-1'); await run(.5); garden.out(); if (sec) await run(sec); assert.equal(g.scene, garden); await late(`${sec} seconds into the slide${calm ? ', without the slide' : ''}`); g.calm = false; await back(); assert.equal(g.scene, garden); assert.equal(garden.at, 'stars-1'); garden.out(); await run(3, () => g.scene === map); assert.equal(g.scene, map, 'and the way out is open again'); }
  play({ sown: true }); g.go(garden, 'stars-1'); await run(.5); garden.out(); await run(.8); button('b-two').onclick(); await still(); assert.equal(g.scene, table, 'and to the table for two'); button('b-two').onclick();
  for (const f of [.3, .9]) { play({ sown: true }); g.go(map); await run(1); map.aside(); await run(5, () => map.leg.f >= f); await late(`on the way to the garden, ${f}`); await back(); assert.equal(g.scene, map); }
  for (const f of [.3, .9]) { play({ fell: false }); g.go(map); await run(1); map.jump(); await run(5, () => map.leg.f >= f); await late(`almost in the hole, ${f}`); assert.equal(save.fell, false); await back(); assert.equal(g.scene, map); }
  play({ sown: true }); g.go(map); await run(1); map.aside(); await run(5, () => g.scene === garden); assert.equal(g.scene, garden); play({ fell: false }); g.go(map); await run(1); map.jump(); await run(5, () => g.scene !== map); assert.equal(g.scene, dot.fall, 'and whoever presses nothing arrives');
});
