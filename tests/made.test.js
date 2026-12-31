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
// Something to press: whatever the page puts together, by what is written on it.
const pressing = async f => {
  const was = globalThis.document, all = [], node = kind => { const o = { kind, kids: [], attr: {}, append(...K) { o.kids.push(...K); }, replaceChildren(...K) { o.kids = K; }, setAttribute(k, v) { o.attr[k] = v; } }, e = new Proxy(o, { get: (_, k) => k in o ? o[k] : any }); all.push(e); return e; };
  const on = name => all.findLast(e => e.kind === 'button' && [e.attr['aria-label'], e.attr['data-goal'], e.kids[0]].includes(name)); globalThis.document = new Proxy({}, { get: (_, k) => k === 'createElement' ? node : was[k] });
  try { await f({ press: name => { const b = on(name); assert(b, `there is no “${name}”`); b.onclick({ currentTarget: b }); }, has: name => !!on(name), count: kind => all.filter(e => e.kind === kind).length, clear: () => { all.length = 0; } }); } finally { globalThis.document = was; made.close(false); }
};
test('a level that was thrown away while it was being changed becomes a new one. its neighbour from the same place is left alone', () => pressing(async ({ press, has, clear }) => {
  const P = worlds.playground.scene, A = level({ name: 'A' }), B = level({ name: 'B', code: code([[0, 1], [1, 2], [2, 3], [3, 0]]), rev: 4, best: 8, marks: 3 }), make = () => { made.close(false); clear(); made.make(P.pack(), P.sheet); };
  for (const L of [[A, B], [B, A]]) {
    shelf(L); g.open('playground'); await run(3, () => g.scene === P && !g.veil); made.shelf(); press('Change A'); made.shelf(); press('Throw A away'); assert.deepEqual(save.made, [B]);
    make(); assert(!has('put it back on the shelf'), 'there is nothing it could take the place of'); assert(!has('make it another one')); press('walk'); press('put it on the shelf'); assert.equal(save.made.length, 2); assert.deepEqual(save.made[0], B); assert.notEqual(save.made[1].id, B.id); assert.notEqual(save.made[1].name, 'B'); assert.deepEqual([save.made[1].rev, save.made[1].best, save.made[1].marks], [0, null, 0]);
    make(); assert(has('put it back on the shelf'), 'from now on it is that one');
    // thrown away and put back: then it is itself again
    shelf(L); made.shelf(); press('Change A'); made.shelf(); press('Throw A away'); press('put it back'); assert.deepEqual(save.made, L); make(); press('trees'); press('put it back on the shelf'); assert.deepEqual(save.made.map(l => [l.name, l.goal, l.rev]), L.map(l => l === A ? ['A', 'trees', 1] : ['B', 'walk', 4])); assert.deepEqual(save.made[L.indexOf(B)], B);
    // changed on another sheet meanwhile: the old drawing does not take the place of the new one either
    const now = structuredClone(save.made); P.bring(A.code, key(A)); make(); assert(!has('put it back on the shelf')); press('walk'); press('put it on the shelf'); assert.deepEqual(save.made.slice(0, 2), now); assert.equal(save.made.length, 3);
  }
}));
test('an address leads to the same level wherever it stands, and to the shelf when it is gone', async () => {
  const A = level({ name: 'A' }), B = level({ name: 'B', goal: 'trees' }), C = level({ name: 'C', id: 'other' }), to = async L => { g.go(worlds.playground.scene, worlds.playground); made.route(key(L)); await run(.1); return g.scene === world ? world.w.title : null; };
  for (const L of [[A, B, C], [C, B, A], [B, C]]) { shelf(L); for (const x of [A, B, C]) assert.equal(await to(x), L.includes(x) ? x.name : null); made.close(false); assert(made.play(key(B))); await run(3, () => g.scene === world && !g.veil); assert.equal(world.w.hash, `#mine-${key(B)}`); assert.match(world.w.hash, /^#mine-[\w-]+$/); }
});
test('two drawings that were looked for until a short address was the same for both: each has its own door, and its own best', async () => {
  const short = L => `${L.id}-${([...key(L)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0).toString(36)}`, A = level({ name: 'A', code: '42ats0m2vo7f76ru8l64esj00827h' }), B = level({ name: 'B', code: '422gdjm3c3r8l4pbd5ntaj300824p' }); assert.equal(short(A), 'abcd1-11br8cq'); assert.equal(short(B), short(A)); // 32 bits, as it once was
  for (const L of [[A, B], [B, A]]) for (const x of L) {
    shelf(L); g.go(worlds.playground.scene, worlds.playground); made.route(key(x)); await run(.1); assert.equal(g.scene, world); assert.deepEqual([world.w.title, world.w.hash], [x.name, `#mine-${key(x)}`]); assert.match(world.w.hash, /^#mine-([\w-]+)$/, 'js/main.js can read it');
    finger.tap({ x: g.full.x + 20, y: g.full.y + 20 }); world.win(); await run(1); for (const l of save.made) assert.equal(l.best !== null, l.name === x.name, `${l.name}, after ${x.name} was solved`);
  }
});
test('a very full shelf: some of them stand in the light, among them whichever one is looked for', () => pressing(async ({ press, has, count, clear }) => {
  const L = Array.from({ length: 1000 }, (_, i) => level({ id: 'id' + String(i).padStart(4, '0'), name: `number ${i}` })), last = L[999]; shelf(L); g.open('playground'); await run(3, () => g.scene === worlds.playground.scene && !g.veil);
  clear(); made.shelf(); assert.equal(count('article'), made.MANY); assert(has('Play number 0')); assert(!has('Play number 999')); clear(); made.shelf({ at: key(last) }); assert.equal(count('article'), made.MANY); assert(has('Play number 999')); assert(!has(`Play number ${made.MANY - 1}`));
  clear(); made.shelf(); press('Throw number 0 away'); assert.equal(save.made.length, 999, 'only that one is gone'); assert(has(`Play number ${made.MANY}`), 'and the next one comes up');
}));
