// The dot at home: what comes when, where it can stand, that nothing is lost, and that the things do what they say.
import { any } from './nopage.js';
import { bubble, finger, g, key, listeners, run, said, size, tab } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises'; // the page's own clock keeps nobody waiting (tests/page.js), so a test that waits for it would be left alone
import * as G from '../js/graph.js';
import { PAR } from '../js/par.js';
import { all, most } from '../js/mastery.js';
import { save, tidy } from '../js/save.js';
import { fromFile, merge, pack, toFile, unpack } from '../js/luggage.js';
import { FLOOR, GOODS, MORE, PAPERS, ROWS, THINGS, UNIT, WALL, WIDE, WING, box, earned, far, free, next, parcels, seen, settle, unwrap, wide } from '../js/home/things.js';
import { FRONT, FURNITURE, SEAT } from '../js/home/furniture.js';
import { RULES, TROPHIES } from '../js/home/trophies.js';
import { FLOORS, WALLS, paper } from '../js/home/papers.js';
import { PLACES } from '../js/home/places.js';
import { BOOKS } from '../js/company/books.js';
import { home } from '../js/home/index.js';
import { worlds } from '../js/worlds/index.js';
import { start as sit } from '../js/two.js';

const ids = Object.keys(PAR), full = Object.fromEntries(ids.map(id => [id, PAR[id].map(() => true)])), ACE = () => tidy({ v: 2, done: full, best: Object.fromEntries(ids.map(id => [id, [...PAR[id]]])) }), thing = id => THINGS.find(x => x.id === id), names = L => L.map(x => x.id);
// A memory with so many points: rooms of the first worlds, one after another, as swift as that takes. No world is known by heart as long as its last room is only steady.
const worth = n => { const s = tidy({ v: 2 }); for (const id of ids) { s.done[id] = []; s.best[id] = []; PAR[id].forEach((p, i) => { const k = Math.min(n, i === PAR[id].length - 1 ? 2 : 3); if (!k) return; n -= k; s.done[id][i] = true; s.best[id][i] = k === 3 ? p : k === 2 ? p + 1 : 999; }); } return s; };

test('one thing from every world, and one after another for the points', () => {
  assert.deepEqual(THINGS.filter(x => x.by.world).map(x => x.by.world).sort(), [...ids].sort()); assert.equal(new Set(THINGS.map(x => x.id)).size, THINGS.length);
  const P = GOODS.filter(x => x.by.points).map(x => x.by.points); assert.equal(new Set(P).size, P.length, 'never two at once'); assert(Math.min(...P) <= 3, 'the first room already brings something'); assert.equal(Math.max(...P), ids.reduce((n, id) => n + most(id), 0), 'the last one comes when there is nothing left to win');
  const L = P.sort((a, b) => a - b).filter(n => n <= 234); assert.equal(L.at(-1), 234, 'the paper map alone brings all of these'); for (let i = 1; i < L.length; i++) assert(L[i] - L[i - 1] <= 20, `a long way from ${L[i - 1]} to ${L[i]}`);
});
test('everything has a picture, few words and enough room', () => {
  for (const x of THINGS) { const draw = (x.by.world ? TROPHIES : x.by.book ? PLACES : FURNITURE)[x.id]; assert.equal(typeof draw, 'function', x.id); for (const n of [0, 1, 2, 5, 99, 1234]) for (const a of [0, .4, 3, 1e9]) { draw(any, 1.5, { a, n }, { hour: 23.5, night: true }); FRONT[x.id]?.(any, 1.5, { a, n }); if (SEAT[x.id]) assert(SEAT[x.id](1.5, { a, n }).slice(0, 3).every(Number.isFinite)); } assert(x.w * UNIT < 320 && x.h * UNIT < (x.on === 'floor' ? 220 : WALL - 40), x.id); }
  for (const x of GOODS) { assert(x.name && x.say, x.id); assert.equal(x.name + x.say, (x.name + x.say).toLowerCase(), x.id); assert(!/[!'"]/.test(x.name + x.say), x.id); assert(x.say.length <= 62, `${x.id}: ${x.say.length}`); }
  for (const x of PAPERS) { const P = (x.kind === 'wall' ? WALLS : FLOORS)[x.id]; assert(P?.ground, x.id); P.draw(any, 0, 0, 400, 200, 1); } assert.equal(PAPERS.length, Object.keys(WALLS).length + Object.keys(FLOORS).length);
});
test('it comes with the points, wrapped, and once it is unwrapped it stays', () => {
  assert.deepEqual(parcels(tidy({})), []); assert.equal(next(tidy({})).id, 'cushion'); for (const n of [1, 2, 6, 40, 104, 150]) { const s = worth(n); assert.equal(all(s), n); assert.deepEqual(names(parcels(s)).sort(), names(GOODS.filter(x => x.by.points > 0 && x.by.points <= n)).sort(), `${n} points`); assert(next(s).by.points > n); }
  const s = worth(6), x = thing('stool'); assert(!seen(s, x)); unwrap(s, x); unwrap(s, x); assert.equal(s.seen.length, 1); assert(!parcels(s).includes(x)); s.done = {}; assert(seen(s, x), 'also when a room is measured again and the points are fewer'); assert(!earned(s, x));
  const a = ACE(); assert.equal(parcels(a).length, GOODS.filter(x => !x.by.book).length - 2, 'everything but the bare wall and the boards'); a.finds = Object.entries(BOOKS).flatMap(([id, b]) => b.pages.map(p => `${id}:${p.id}`)); assert.equal(parcels(a).length, GOODS.length - 2, 'and with full notebooks the places, too'); for (const x of GOODS) unwrap(a, x); assert.deepEqual(parcels(a), []); assert.equal(next(a), null); assert.equal(wide(a), WIDE + WING); assert.equal(wide(tidy({})), WIDE);
});
test('the things of a world only come when all of it is swift', () => {
  const s = tidy({ v: 2, done: { hands: full.hands }, best: { hands: [...PAR.hands] } }), x = thing('hooks'); assert(parcels(s).includes(x)); assert.equal(names(parcels(s).filter(x => x.by.world)).join(), 'hooks'); s.best.hands[3]++; assert(!parcels(s).includes(x)); assert.equal(far(s, x), '14 of 15');
});
test('nothing stands half in the wall, hangs in the floor, or on top of the next one while there is room', () => {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (const x of THINGS) for (let k = 0; k < 60; k++) { const W = k % 2 ? WIDE : WIDE + WING, p = settle(x, [r() * 4000 - 1000, r() * 2400 - 1200], W), b = box(x, p); assert(b.l >= 0 && b.r <= W, x.id); assert(x.on === 'floor' ? p[1] > 0 && p[1] < FLOOR : x.on === 'top' ? b.t === -WALL && b.b < 0 : b.t > -WALL && b.b < 0, x.id); assert.deepEqual(settle(x, p, W), p, 'and it stays there'); }
  const apart = (L, W) => { const put = []; for (const x of L) { const p = free(x, put, W); for (const q of put) if (!x.flat === !q.x.flat) { const A = box(x, p), B = box(q.x, q.p); assert(A.r <= B.l || B.r <= A.l || A.b <= B.t || B.b <= A.t, `${x.id} on ${q.x.id}`); } put.push({ x, p }); } }; apart(THINGS.filter(x => x.on !== 'floor').slice(0, 9), WIDE); apart(['bed', 'table', 'stool', 'ball', 'radio', 'cushion', 'rug'].map(thing), WIDE);
});
test('whoever comes in gets a free place as long as there is one in sight, and the nearest', () => {
  const touch = (A, B) => Math.max(0, Math.min(A.r, B.r) - Math.max(A.l, B.l)) * Math.max(0, Math.min(A.b, B.b) - Math.max(A.t, B.t)), crowd = (x, p, put) => put.filter(q => !x.flat === !q.x.flat).reduce((s, q) => s + touch(box(x, p), box(q.x, q.p)), 0);
  { const put = [['cushion', 1150, 104], ['stool', 1150, 58], ['clock', 1150, -336]].map(([id, ...p]) => ({ x: thing(id), p })), p = free(thing('bulb'), put, WIDE + WING); assert(crowd(thing('bulb'), p, put) < 1, `${p}: a little on the clock, though there is room`); }
  let full = 0, room = 0; for (const [W, l, r] of [[WIDE, 0, WIDE], [WIDE + WING, 0, WIDE + WING], [WIDE, 420, 1180], [WIDE + WING, 1500, WIDE + WING]]) for (const L of [THINGS, [...THINGS].reverse()]) { const put = []; for (const x of L) {
    const p = free(x, put, W, l, r), n = crowd(x, p, put); let best = Infinity, near = Infinity; for (const y of ROWS[x.on]) for (let v = Math.ceil(l); v <= r; v++) { const q = settle(x, [v, y], W), c = crowd(x, q, put); if (c < best) best = c; if (c < 1e-6) near = Math.min(near, Math.abs(q[0] - (l + r) / 2)); }
    if (best < 1e-6) { room++; assert(n < 1, `${x.id} stands on somebody, ${n}`); assert(Math.abs(p[0] - (l + r) / 2) <= near + 2, `${x.id}: ${p}, and there was a nearer one`); } else full++; put.push({ x, p }); } } assert(room > 60 && full > 20, `${room} with room, ${full} without`);
});
test('a home goes into the suitcase and comes out of it', async () => {
  const s = ACE(); s.home = { at: { stool: [300, 100], clock: [500, -300] }, wall: 'dots', floor: 'boards' }; for (const x of [thing('stool'), thing('clock')]) unwrap(s, x); assert.deepEqual((await unpack(await pack(s))).home, s.home); assert.deepEqual((await fromFile(toFile(s, '2027-01-01'))).home, s.home);
  const o = tidy({ v: 2, home: { at: { stool: [900, 50], bed: [700, 120] }, floor: 'checks' } }); assert.deepEqual(merge(s, o).home, { at: { stool: [900, 50], clock: [500, -300], bed: [700, 120] }, wall: 'dots', floor: 'checks' }); assert.deepEqual(merge(o, s).home.at.stool, [300, 100]); assert.deepEqual(merge(s, s).home, s.home);
  const plain = { at: {}, wall: 'plain', floor: 'boards' }; for (const bad of [undefined, null, 7, [], 'x', { at: 5 }, { at: { stool: 'x', bed: [1], ball: [NaN, 2], '../x': [1, 2], cushion: [1e9, 0] }, wall: {}, floor: 7 }]) assert.deepEqual(tidy({ v: 2, home: bad }).home, plain, JSON.stringify(bad)); assert.deepEqual(tidy({ v: 2, home: { at: { later: [1, 2] }, wall: 'velvet' } }).home, { at: { later: [1, 2] }, wall: 'velvet', floor: 'boards' }, 'from a later game');
});

// ── the things keep their word
test('walk, visits, trees, tangle: one line, one round, no loop, no crossing', () => {
  const L = RULES.CLAUS.slice(1).map((b, i) => [RULES.CLAUS[i], b].sort().join()); assert.equal(new Set(L).size, 8, 'the thread uses every line once'); assert.equal(L.length, 8); assert.deepEqual(G.degrees({ n: 5, edges: L.map(e => e.split(',').map(Number)) }).filter(d => d % 2).length, 2);
  assert.equal(new Set(RULES.CUBE.map(String)).size, 8); const T = RULES.TREE(); assert.equal(T.length, 14); for (let n = 1; n <= T.length; n++) assert(G.isTree({ n, edges: T.slice(1, n).map((p, i) => [i + 1, p[2]]) }), `${n} leaves`);
  const net = { n: 8, edges: RULES.STRING }, at = P => P.map(([x, y]) => ({ x, y })), many = c => Array.isArray(c) ? c.length : c; assert(G.isomorphism(net, { n: 8, edges: G.pairs(8).filter(([a, b]) => [1, 2, 4].includes(a ^ b)) })); assert.equal(many(G.crossings(net, at(RULES.NEAT))), 0); assert(many(G.crossings(net, at(RULES.KNOT))) > 4);
});
test('sixes: whatever the two colours do, there is a triangle, and it is the one that is shown', () => { for (let n = 0; n < 3000; n++) { const { C, k, T } = RULES.mono(n); for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const e = [T[a], T[b]].sort((p, q) => p - q).join(), i = RULES.ALL.findIndex(x => x.join() === e); assert.equal(C[i], k); } } });
test('paint: five round one, never two alike side by side, and three colours would not do', () => { for (let n = 0; n < 20; n++) { const C = [0, 1, 2, 3, 4, 5].map(i => RULES.pane(n, i)); for (let i = 0; i < 5; i++) { assert.notEqual(C[i], C[(i + 1) % 5]); assert.notEqual(C[i], C[5]); } assert.equal(new Set(C).size, 4); } const wheel = { n: 6, edges: [0, 1, 2, 3, 4].flatMap(i => [[i, (i + 1) % 5], [i, 5]]) }; assert.equal(G.chromatic(wheel), 4); });
test('sand, doors, lamps, crowds', () => {
  for (const n of [1, 5, 30, 46]) { const A = [...RULES.pile(n)]; assert(A.every(x => x < 4), 'nobody keeps four'); for (let i = 0; i < 121; i++) assert.equal(A[i], A[(i % 11) * 11 + (i / 11 | 0)], 'the same from every side'); } assert.equal([...RULES.pile(2)].reduce((a, b) => a + b), 24, 'as long as nothing falls off the edge, nothing is lost');
  const S = RULES.slid(); S.forEach((A, i) => { const B = S[(i + 1) % S.length], d = A.map((_, k) => k).filter(k => A[k] !== B[k]); assert.equal(d.length, 2, 'one slide at a time'); assert(d.some(k => A[k] === 0)); const [p, q] = d; assert.equal(Math.abs(p % 3 - q % 3) + Math.abs((p / 3 | 0) - (q / 3 | 0)), 1); }); assert.deepEqual(S[0], [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  for (let n = 0; n < 40; n++) { const a = RULES.lit(n), b = RULES.lit(n + 1), d = [0, 1, 2, 3, 4].filter(i => a[i] !== b[i]); if ((n + 1) % 30) assert(d.length === 2 || d.length === 3 && d[2] - d[0] === 2, String(d)); }
  for (let n = 0; n < 60; n++) assert(Math.max(...(() => { const { comp, count } = G.components({ n: 22, edges: RULES.throws(n) }); return Array.from({ length: count }, (_, c) => comp.filter(x => x === c).length); })()) > 16, 'after forty lines nearly everybody hangs together');
});

// ── hands
const fresh = async s => { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, s); g.go(home); await run(.6); }, at = id => home.out2({ x: save.home.at[id][0], y: save.home.at[id][1] - 20 });
for (const [w, h] of [[1280, 800], [390, 844], [844, 390]]) test(`a thing is carried, put down, put away, and a lost finger changes nothing, at ${w} by ${h}`, async () => {
  size(w, h); await fresh(worth(8)); for (const id of ['cushion', 'stool']) home.pick(thing(id)); assert.deepEqual(Object.keys(save.home.at), ['cushion', 'stool']); assert.match(said(), /a stool\. three legs/); const s0 = [...save.home.at.stool], c0 = [...save.home.at.cushion];
  finger.drag(at('stool'), home.out2({ x: s0[0] + 160, y: 70 }), 'lost'); await run(.1); assert.deepEqual(save.home.at.stool, s0, 'put back'); assert.equal(home.carry, null); finger.drag(at('stool'), home.out2({ x: s0[0] + 160, y: 70 })); await run(.1); const s1 = save.home.at.stool; assert(Math.abs(s1[0] - s0[0] - 160) < 3, `${s1}`); assert.deepEqual(save.home.at.cushion, c0);
  finger.drag(at('stool'), home.out2({ x: 5000, y: -3000 })); await run(.1); const b = box(thing('stool'), save.home.at.stool); assert(b.r <= home.W && save.home.at.stool[1] > 0, 'not through the wall'); finger.drag(at('stool'), { x: 0, y: home.low + 30 / g.s }); await run(.1); assert.equal(save.home.at.stool, undefined, 'back on the shelf'); assert(seen(save, thing('stool'))); home.pick(thing('stool')); assert(save.home.at.stool);
  home.q = {}; finger.down(at('cushion')); finger.lost(); await run(.2); assert.equal(home.q.cushion, undefined, 'a lost touch is no touch'); size(1280, 800);
});
test('touching sends the dot there; it sits where one can sit, and gets up when the thing is taken away', async () => {
  home.q = {}; await fresh(worth(8)); home.pick(thing('cushion')); await run(1.5, () => !home.me.to); const b = box(thing('cushion'), save.home.at.cushion); assert(home.me.x < b.l || home.me.x > b.r, 'it came to look, and stands beside it'); assert.equal(home.me.on, null); finger.tap(at('cushion')); await run(3, () => home.me.on); assert.equal(home.me.on, 'cushion'); assert.equal(home.q.cushion.n, 1); assert.match(said(), /the first thing/); finger.drag(at('cushion'), home.out2({ x: 300, y: 100 })); await run(.3); assert.equal(home.me.on, null); finger.tap(home.out2({ x: 900, y: 150 })); await run(3, () => !home.me.to); assert(Math.abs(home.me.x - 900) < 3); assert(Math.abs(home.me.y - 150) < 1e-6);
});
test('by keyboard: from thing to thing, touch, carry, put away, and out', async () => {
  home.q = {}; await fresh(worth(20)); for (const id of ['cushion', 'stool', 'clock']) home.pick(thing(id)); save.home.at = { cushion: [400, 120], stool: [900, 120], clock: [900, -350] }; key('ArrowLeft'); const first = home.cur; assert(first); for (let i = 0; i < 4 && home.cur !== 'cushion'; i++) key(home.cur === 'clock' ? 'ArrowDown' : 'ArrowLeft'); assert.equal(home.cur, 'cushion'); key('ArrowRight'); assert.equal(home.cur, 'stool'); key('ArrowUp'); assert.equal(home.cur, 'clock'); key('Enter'); assert.equal(home.q.clock.n, 1);
  key('ArrowDown'); assert.equal(home.cur, 'stool'); key(' '); assert(home.carry); key('ArrowRight'); key('ArrowRight'); key(' '); assert.equal(home.carry, null); assert.deepEqual(save.home.at.stool, [980, 120]); key(' '); key('ArrowLeft'); key('Escape'); assert.deepEqual(save.home.at.stool, [980, 120], 'escape puts it back'); assert.equal(g.scene, home); key('Delete'); assert.equal(save.home.at.stool, undefined);
});
test('one thing at a time has the keys: the shelf, or what the arrows chose', async () => {
  home.q = {}; await fresh(worth(8)); for (const id of ['cushion', 'stool']) home.pick(thing(id)); const at = { cushion: [600, 120], stool: [900, 120] }; let clicks = 0; const shelf = () => tab(() => { clicks++; home.pick(thing('cushion')); });
  for (const k of ['Enter', ' ']) { save.home.at = structuredClone(at); home.cur = 'cushion'; shelf(); key('ArrowRight'); assert.equal(home.cur, 'stool'); key(k); assert.deepEqual(save.home.at.cushion, at.cushion, 'the button is not pressed any more'); if (k === 'Enter') assert.equal(home.q.stool.n, 1); else { assert.equal(home.carry?.x.id, 'stool'); key('ArrowRight'); key(k); assert.deepEqual(save.home.at.stool, [940, 120]); } }
  assert.equal(clicks, 0); shelf(); key('Enter'); assert.equal(clicks, 1, 'whoever goes to the shelf, though, is there'); assert.equal(save.home.at.cushion, undefined); finger.tap(home.out2({ x: 300, y: 150 }));
});
test('two of them at home: a finger that is taken away changes nothing there either', async () => {
  await fresh(worth(8)); for (const id of ['cushion', 'stool']) home.pick(thing(id)); save.home.at = { cushion: [500, 120], stool: [900, 120] }; home.q = {}; sit(true);
  try { finger.drag(at('stool'), home.out2({ x: 1060, y: 90 }), 'lost'); await run(.1); assert.deepEqual(save.home.at.stool, [900, 120], 'put back'); assert.equal(home.carry, null); finger.down(at('cushion')); finger.lost(); await run(.1); assert.equal(home.q.cushion, undefined, 'and no touch'); finger.drag(at('stool'), home.out2({ x: 1060, y: 90 })); await run(.1); assert(Math.abs(save.home.at.stool[0] - 1060) < 3, 'a finger that is lifted puts it down'); finger.tap(at('cushion')); assert.equal(home.q.cushion.n, 1); } finally { sit(false); }
});
test('whoever leaves in the middle of a pull leaves everything where it was', async () => {
  await fresh(worth(8)); for (const id of ['cushion', 'stool']) home.pick(thing(id)); const was = structuredClone(save.home.at), ears = () => ['pointermove', 'pointerup', 'pointercancel'].map(listeners).join(), before = ears(), other = { draw() {} }, b = { dataset: { key: 'stool' }, setPointerCapture() {} }, foot = { x: 0, y: home.low + 40 / g.s }, reach = () => { const q = g.pixel(foot); home.reach({ target: { closest: () => b }, button: 0, pointerId: 77, clientX: q.x, clientY: q.y }); };
  home.bar = { getBoundingClientRect: () => ({ top: g.pixel({ x: 0, y: home.low }).y }), classList: { toggle() {}, remove() {} }, replaceChildren() {}, querySelector() {} };
  reach(); assert.notEqual(ears(), before); bubble('pointermove', home.out2({ x: 700, y: 100 })); assert.equal(home.carry?.x.id, 'stool'); g.go(other); assert.equal(home.carry, null); assert.equal(ears(), before, 'nobody listens any more'); bubble('pointermove', foot); bubble('pointerup', foot); assert.deepEqual(save.home.at, was); assert.equal(g.scene, other);
  g.go(home); assert(!home.dragged, 'and the shelf can be touched the next time'); home.bar = { getBoundingClientRect: () => ({ top: g.pixel({ x: 0, y: home.low }).y }), classList: { toggle() {}, remove() {} }, replaceChildren() {}, querySelector() {} }; reach(); bubble('pointermove', home.out2({ x: 700, y: 100 })); bubble('pointerup', home.out2({ x: 700, y: 100 })); assert(Math.abs(save.home.at.stool[0] - 700) < 3); assert.equal(ears(), before);
  finger.down(at('cushion')); finger.move(home.out2({ x: 300, y: 60 })); assert(home.carry); const c = [...save.home.at.cushion]; g.go(other); finger.up(home.out2({ x: 300, y: 60 })); assert.deepEqual(save.home.at.cushion, c);
});
// A mouse that is let go outside of the window: the page is never told. The first it hears is the mouse coming back with nothing pressed.
test('a pull from the shelf ends where nobody holds it any more, also if nobody said so', async () => {
  const kinds = ['pointermove', 'pointerup', 'pointercancel', 'blur'], ears = () => kinds.map(listeners).join(), high = () => home.out2({ x: 700, y: 100 }), foot = { x: 0, y: home.low + 40 / g.s }, press = (more = {}) => { const q = g.pixel(foot); home.reach({ target: { closest: () => b }, button: 0, pointerId: 77, clientX: q.x, clientY: q.y, ...more }); }; let caught = 0; const b = { dataset: { key: 'stool' }, setPointerCapture() { caught++; } };
  const begin = async () => { await fresh(worth(8)); for (const id of ['cushion', 'stool']) home.pick(thing(id)); save.home.at = { cushion: [500, 120], stool: [900, 120] }; home.bar = { getBoundingClientRect: () => ({ top: g.pixel({ x: 0, y: home.low }).y }), classList: { toggle() {}, remove() {} }, replaceChildren() {}, querySelector() {} }; return structuredClone(save.home.at); }, still = (was, before, name) => { assert.equal(ears(), before, `${name}: somebody still listens`); assert.equal(home.pull, null, name); assert.equal(home.carry, null, name); assert.deepEqual(save.home.at, was, name); };
  for (const far of [false, true]) for (const [name, go] of [['back with nothing pressed', () => bubble('pointermove', high(), { buttons: 0 })], ['back with the other button', () => bubble('pointermove', high(), { buttons: 2 })], ['another window', () => bubble('blur', foot)], ['cancelled', () => bubble('pointercancel', foot)]]) {
    const was = await begin(), before = ears(); caught = 0; press(); assert.equal(caught, 1, 'held from the first moment'); bubble('pointermove', far ? high() : { x: foot.x + 10 / g.s, y: foot.y }); assert.equal(!!home.carry, far); go(); still(was, before, name); bubble('pointermove', high(), { buttons: 0 }); bubble('pointerup', high()); bubble('pointerup', foot); still(was, before, `${name}, and later`); await pause(5); assert(!home.dragged, 'and it can be clicked');
    press(); bubble('pointermove', high()); assert.equal(home.carry?.x.id, 'stool', `${name}: the next pull is one`); bubble('pointerup', high()); assert(Math.abs(save.home.at.stool[0] - 700) < 3); assert.equal(ears(), before);
  }
  for (const far of [false, true]) { const was = await begin(), before = ears(); press(); if (far) bubble('pointermove', high()); press(); assert.deepEqual(save.home.at, was, 'pressed again, so it was let go'); assert.equal(home.carry, null); bubble('pointermove', high()); assert.equal(home.carry?.x.id, 'stool'); bubble('pointerup', high()); assert.equal(ears(), before); }
  { const was = await begin(), before = ears(); press(); press({ pointerId: 78 }); bubble('pointermove', high(), { pointerId: 78 }); assert.equal(home.carry, null, 'a second finger is not this one'); bubble('pointermove', high(), { pointerType: 'touch', buttons: 0 }); assert.equal(home.carry?.x.id, 'stool', 'a finger that moves is there'); bubble('pointercancel', high()); still(was, before, 'a finger'); }
});
test('papers nobody knows stay written down and look like the first one', async () => {
  for (const id of ['constructor', 'valueOf', 'velvet', '__proto__', '']) { assert.equal(paper('wall', id), WALLS.plain, id); assert.equal(paper('floor', id), FLOORS.boards, id); } for (const x of PAPERS) assert.equal(paper(x.kind, x.id), (x.kind === 'wall' ? WALLS : FLOORS)[x.id]);
  for (const o of [{ wall: 'constructor' }, { floor: 'constructor' }, { wall: 'tostring', floor: 'velvet', at: { constructor: [5, 5], cushion: [500, 100] } }]) { const s = await unpack(await pack({ ...worth(8), home: { at: {}, wall: 'plain', floor: 'boards', ...o } })); for (const k in o) assert.deepEqual(s.home[k], o[k], 'it came along'); await fresh(s); home.pick(thing('cushion')); await run(.3); home.draw(any, g.t); home.thumb(any, thing('stool')); assert.equal(g.scene, home); }
});
test('papers go up, and more room makes it wider', async () => { worlds.crowds = { name: 'crowds', rooms: [] }; await fresh(worth(110)); const dots = PAPERS.find(x => x.id === 'dots'), plain = PAPERS.find(x => x.id === 'plain'); home.pick(dots); assert.equal(save.home.wall, 'dots'); home.pick(plain); assert.equal(save.home.wall, 'plain'); home.pick(MORE); await run(2.5); assert.equal(home.W, WIDE + WING); home.pick(thing('bath')); assert.match(said(), /it comes at 176 points/); assert.equal(save.home.at.bath, undefined); home.pick(thing('globe')); assert.match(said(), /knows crowds by heart|0 of 18/); });
