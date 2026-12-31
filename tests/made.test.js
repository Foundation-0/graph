// The shelf, played for real: what a win leaves in a level, what a strange link can do to it, and which level a drawing belongs to.
import { any } from './nopage.js';
import { finger, g, run, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/worlds/playground-maths.js';
import { give, take } from '../js/luggage.js';
import { key, save, tidy } from '../js/save.js';
import { load, worlds } from '../js/worlds/index.js';
import * as made from '../js/made.js';

const store = new Map(); Object.assign(globalThis, { history: any, CSS: { escape: x => x }, removeEventListener() {} }); Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); } } });
await load(); g.open = id => g.go(worlds[id].scene, worlds[id]); // as js/main.js does
const code = edges => M.encode({ dots: [[-200, -200], [200, -200], [200, 200], [-200, 200]].map(([x, y], i) => ({ x, y, seed: i + 1 })), lines: edges.map(e => [...e, false]) });
const FOUR = code([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]), level = o => ({ id: 'abcd1', name: 'soup', goal: 'walk', code: FOUR, rev: 0, best: null, marks: 0, came: false, ...o }), shelf = L => { Object.assign(save, tidy({ v: 2, made: L })); }, me = () => save.made[0], IT = key(level());

test('the bell at once: no touches, and a longer way later does not become the best', async () => {
  shelf([level()]); const round = async n => { assert(made.play(IT)); await run(3, () => g.scene === world && !g.veil && !world.won); assert.equal(world.won, false); for (let i = 0; i < n; i++) finger.tap({ x: g.full.x + 20, y: g.full.y + 20 }); assert.equal(world.touches, n); world.nope(); await run(90, () => world.won); assert(world.won); await run(1); };
  await round(0); assert.deepEqual([me().best, me().marks], [0, 7]); await round(99); assert.deepEqual([me().best, me().marks], [0, 7]); Object.assign(save, tidy(JSON.parse(JSON.stringify(save)))); assert.deepEqual([me().best, me().marks], [0, 7], 'nor tomorrow'); assert.deepEqual(Object.keys(save.best), [], 'and it is written nowhere else');
  shelf([level()]); await round(5); assert.equal(me().best, 5); await round(0); assert.equal(me().best, 0);
});
test('a link may ask for anything. constructor is not a thing to do, and the shelf still opens', async () => {
  for (const goal of ['constructor', 'tostring', 'valueof', 'playground', 'deep', 'later']) { const L = await take(await give([level({ goal })])); assert.equal(L[0].goal, goal, 'kept, as from a newer game'); shelf([]); made.arrived(L); assert.equal(save.made.length, 1); made.shelf({ at: key(L[0]) }); made.picture({ width: 90, height: 60, getContext: () => document.body, getBoundingClientRect: () => ({ width: 90, height: 60 }) }, L[0]); assert.equal(made.play(key(L[0])), false); made.close(false); }
});
test('the sheet knows which level it became. another drawing in its place does not, and undo gets it back', async () => {
  shelf([level()]); g.open('playground'); await run(3, () => g.scene === worlds.playground.scene && !g.veil); const P = worlds.playground.scene, on = () => P.sheet.level; assert.equal(on(), undefined);
  P.bring(FOUR, 'abcd1'); assert.equal(on(), 'abcd1'); P.dot({ x: 0, y: 0, seed: 3 }); P.commit(); assert.equal(on(), 'abcd1', 'changed, but the same sheet'); P.take('ring'); assert.equal(on(), undefined, 'a famous one'); P.undo(); assert.equal(on(), 'abcd1'); P.redo(); assert.equal(on(), undefined); P.undo(); P.take('path', { x: 0, y: 0, k: 90 }); assert.equal(on(), 'abcd1', 'something put down next to it');
  P.wipe(); assert.equal(on(), undefined); P.undo(); assert.equal(on(), 'abcd1'); P.redo(); P.bring(FOUR, 'other'); P.undo(); assert.equal(on(), undefined); P.sheet.level = 'new01'; P.dot({ x: 0, y: 0, seed: 3 }); P.commit(); P.undo(); assert.equal(on(), 'new01', 'made on this sheet, and one step back it is still this sheet');
  P.bring(FOUR, 'abcd1'); g.open('playground'); assert.equal(on(), 'abcd1', 'gone and come back: the same drawing'); P.keep(); store.set([...store.keys()].find(k => /playground|paper|drawing/.test(k) && !k.endsWith('/own')), code([[0, 1]])); const was = P.left; P.leave = (f => function () { delete this.leave; const L = this.keep; this.keep = () => {}; f.call(this); this.keep = L; })(P.leave); g.open('playground'); assert.notEqual(P.pack(), was); assert.equal(on(), undefined, 'but somebody drew something else meanwhile, on another page');
});
