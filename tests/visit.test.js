// Home is only a visit: with the real js/main.js, from either map and back to the dot one stood on.
import { bubble, g, run } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const gone = []; Object.assign(globalThis, { history: { state: null, pushState(s, _, h) { this.state = s; location.hash = h; }, replaceState(s, _, h) { location.hash = h; }, back() { gone.push(1); location.hash = this.state.from; this.state = null; } } });
const byId = {}, page = globalThis.document; globalThis.document = new Proxy({}, { get: (_, k) => k === 'getElementById' ? id => byId[id] ??= ['c', 'say'].includes(id) ? page.getElementById(id) : new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'getBoundingClientRect' ? () => ({ x: 0, y: 0, width: 40, height: 40 }) : page.getElementById('any')[k] }) : page[k] });
await import('../js/main.js'); const { map, below, home, world } = globalThis.dot, { save, tidy } = await import('../js/save.js'), { ATLAS } = await import('../js/worlds/index.js');
const play = s => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, tidy({ v: 2, met: true, fell: true, ...s })); }, still = () => run(4, () => !g.veil), visit = async () => { document.getElementById('b-home').onclick(); await still(); assert.equal(g.scene, home); }, back = async () => { home.out(); await still(); };

test('above, on another dot than the last world', async () => {
  play({ at: 'dot', done: { dot: [true, true, true] } }); g.go(map); await run(.2); map.at = 1; await visit(); await back(); assert.equal(g.scene, map); assert.equal(map.at, 1); assert.equal(save.at, 'dot', 'and nothing was opened');
});
test('up from the deep, and home: back is up here', async () => {
  play({ at: 'lamps' }); g.go(below); await run(.2); g.climb(); await still(); assert.equal(g.scene, map); assert.equal(map.at, 0); await visit(); await back(); assert.equal(g.scene, map); assert.equal(map.at, 0); assert.equal(save.at, 'lamps');
});
test('down there it goes back to the same dot, also to one without a name', async () => {
  play({ at: 'lamps' }); g.go(below); await run(.2); const seat = below.seat('chase'), odd = Array.from({ length: 40 }, (_, i) => i).find(i => !['lamps', 'chase', 'sand', 'drum', 'doors', 'forever', 'nobody'].some(id => below.seat(id) === i)); for (const at of [seat, odd]) { below.at = at; await visit(); await back(); assert.equal(g.scene, below); assert.equal(below.at, at); }
});
test('the back button of the browser goes the same way, and a link goes to the last world', async () => {
  play({ at: 'dot', done: { dot: [true, true, true] } }); g.go(map); await run(.2); map.at = 2; await visit(); location.hash = '#map'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, map); assert.equal(map.at, 2);
  play({ at: ATLAS[3].id }); g.go(world, dot.worlds[ATLAS[3].id], 0, { hello: false }); location.hash = '#home'; bubble('hashchange', { x: 0, y: 0 }); await still(); assert.equal(g.scene, home); await back(); assert.equal(g.scene, map); assert.equal(map.at, 3);
});
