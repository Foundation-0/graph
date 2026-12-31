// Rooms of the garden, played without a browser: things a finger, the keys or the window can do that no playthrough does.
import { enter, finger, g, key, run, said, size, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import corners from '../js/garden/corners.js';
import cubes from '../js/garden/cubes.js';
import marbles from '../js/garden/marbles.js';
import seeds from '../js/garden/seeds.js';
import { Leaf } from '../js/garden/shapes.js';

corners.id = 'corners'; seeds.id = 'seeds'; cubes.id = 'cubes'; marbles.id = 'marbles'; corners.garden = seeds.garden = cubes.garden = marbles.garden = true;
const near = (a, b, d = 1e-4) => assert(Math.abs(a - b) < d, `${a} is not ${b}`), pile = n => g.stage.nodes.find(q => q.n === n), walkTo = (n, k) => { for (let i = 0; i < 30 && g.stage.cursor !== n; i++) key(typeof k === 'function' ? k(g.stage.cursor) : k); assert.equal(g.stage.cursor, n); };
const towards = n => c => { if (!c) return 'ArrowLeft'; const dx = n.x - c.x, dy = n.y - c.y; return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'ArrowRight' : 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'; };

test('round a dot: a finger that is taken away lays nothing and takes nothing', async () => {
  const { st } = await enter(corners, 0); for (let i = 0; i < 3; i++) { finger.down(pile(5)); finger.lost(); await run(.3); } assert.equal(st.L.length, 0);
  for (const n of [4, 3, 4]) { finger.tap(pile(n)); await run(.4); } const m = g.stage.nodes.filter(q => q.lay !== undefined && !q.ghost); assert.equal(m.length, 3);
  finger.down(m[1]); finger.lost(); await run(.2); assert.deepEqual(st.L.map(q => q.n), [4, 3, 4]);
  finger.drag(m[1], { x: 0, y: 300 }, 'lost'); await run(.2); assert.deepEqual(st.L.map(q => q.n), [4, 3, 4], 'back to where it was');
  finger.tap(m[1]); await run(.2); assert.deepEqual(st.L.map(q => q.n), [4, 4]);
});
test('round a dot: with the keys one gets out of a gap that nobody fits in', async () => {
  const { st } = await enter(corners, 0); key('ArrowRight'); walkTo(pile(5), towards(pile(5))); for (let i = 0; i < 3; i++) { key('Enter'); await run(.4); } assert.equal(st.L.length, 3); near(st.left(), 36);
  for (let k = 3; k--;) { const t = g.stage.nodes.find(q => q.lay === 0); walkTo(t, towards(t)); key('Enter'); await run(.3); assert.equal(st.L.length, k); } assert.equal(g.stage.cursor, null, 'nothing is left there to point at');
  key('ArrowRight'); walkTo(pile(4), towards(pile(4))); for (let i = 0; i < 4; i++) { key('Enter'); await run(.4); } assert.match(said(), /goes on for ever/);
});
test('the gap: nearly shut and taken away is open again', async () => {
  const L = await enter(corners, 1); for (let i = 0; i < 3; i++) { finger.tap(pile(4)); await run(.4); } const [{ from, to }] = L.hint(), a = from(), b = to(), r = a.y - b.y, c = { x: b.x - r * .39, y: a.y - r * .92 }; /* three quarters of the way */ finger.drag(a, c, 'lost'); await run(1.5);
  assert.equal(L.hint().length, 1, 'nothing was shut'); const d = L.hint()[0].from(); near(d.x, a.x, 1); near(d.y, a.y, 1); finger.drag(d, c); await run(1); assert.equal(L.hint().length, 0, 'and a finger that lets go there does shut it');
});
test('one more than fits: not if the finger was taken away', async () => { const L = await enter(corners, 2), [{ from, to }] = L.hint(); finger.drag(from, to, 'lost'); await run(.5); assert(!pile(3).ghost); finger.drag(from, to); await run(.5); assert(pile(3).ghost); });
test('seven round every dot: that is said of the dots inside, and it is true of them', () => { const L = new Leaf(7); for (let v = 1; v <= 7; v++) L.close(v, 7); const rim = new Set(L.rim); assert.equal(rim.size, 21); L.P.forEach((_, v) => rim.has(v) ? assert(L.count(v) < 7) : assert.equal(L.count(v), 7)); });

const off = st => st.off.reduce((s, q) => s + q.w, 0) / Math.PI * 180, bite = L => L.hint()[0].from();
test('half a turn: a corner that was not torn off is still there', async () => { const L = await enter(corners, 3); finger.drag(bite(L), { x: 300, y: 40 }, 'lost'); await run(.3); assert.equal(L.st.off.length, 0); assert(g.stage.nodes.every(n => !n.fixed)); finger.drag(g.stage.nodes[1], { x: g.stage.nodes[1].x - 60, y: 100 }); await run(.3); assert.equal(L.st.off.length, 0); });
test('half a turn: nobody bends the triangle while it is in pieces', async () => {
  const L = await enter(corners, 3), N = g.stage.nodes, at = () => N.map(n => [n.x, n.y]).join(), before = at(); finger.tap(bite(L)); await run(.4); assert.equal(L.st.off.length, 1);
  const n = N[[0, 1, 2].find(i => L.st.off[0].i !== i)]; walkTo(n, towards(n)); key('Enter'); for (let i = 0; i < 5; i++) key('ArrowUp'); await run(.3); assert.equal(at(), before); assert.equal(L.st.off.length, 2, 'the keys tear it off instead');
  finger.tap(bite(L)); await run(.4); near(off(L.st), 180); await run(6); assert.equal(L.st.off.length, 0); key('Escape'); walkTo(N[1], towards(N[1])); key('Enter'); for (let i = 0; i < 3; i++) key('ArrowLeft'); key('Enter'); await run(.3); assert.notEqual(at(), before, 'and now it can be bent again');
});
test('half a turn: what the keys still held when a finger tore a corner off is put down first', async () => {
  const L = await enter(corners, 3), N = g.stage.nodes; walkTo(N[1], towards(N[1])); key('Enter'); key('ArrowUp'); key('ArrowUp'); finger.tap(bite(L)); for (let i = 0; i < 4; i++) key('ArrowUp'); for (let i = 0; i < 2; i++) { await run(.3); finger.tap(bite(L)); } await run(.3); near(off(L.st), 180);
});
test('half a turn: another window, another triangle, and one begins again', async () => {
  const L = await enter(corners, 3); finger.tap(bite(L)); await run(.4); size(390, 844); await run(.3); assert.equal(L.st.off.length, 0); for (let i = 0; i < 3; i++) { finger.tap(bite(L)); await run(.3); } near(off(L.st), 180); size(1280, 800); await run(.6); assert.equal(world.won, false); assert.match(said(), /half a turn/);
});
test('once round: also a fence with a dent is one whole turn, wherever the dent is', async () => {
  const L = await enter(seeds, 2), N = g.stage.nodes; await run(2); let dents = 0;
  for (const m of N) for (const f of [.62, .9]) { // a shallow one and a deep one, at every corner
    const i = N.indexOf(m), a = N[(i + 4) % 5], b = N[(i + 1) % 5], c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, far = N[(i + 2) % 5], was = { x: m.x, y: m.y }, to = f < .7 ? { x: c.x + (far.x - c.x) * .16, y: c.y + (far.y - c.y) * .16 } : { x: c.x + (far.x - c.x) * .4, y: c.y + (far.y - c.y) * .4 };
    finger.drag(m, to); await run(.1); if (L.st.back) { dents++; const laps = L.st.laps; await run(60, () => L.st.laps > laps); near(L.st.pie.reduce((s, q) => s + q.a, 0), 1); } finger.drag(m, was); await run(.1);
  } assert(dents >= 6, `${dents} dents`);
});

const calm = L => run(3, () => world.won || L.hint().length > 0), many = () => g.stage.nodes.length;
test('pull: a finger that is taken away pulls nothing', async () => { const L = await enter(cubes, 0), n = g.stage.nodes[0]; finger.drag(n, { x: n.x + 200, y: n.y + 20 }, 'lost'); await run(1.5); assert.equal(many(), 1); finger.drag(n, { x: n.x + 200, y: n.y + 20 }); await calm(L); assert.equal(many(), 2); });
for (const [w, h] of [[1280, 800], [390, 844], [844, 390], [820, 1180]]) test(`pull: five taps make thirty-two, at ${w} by ${h}`, async () => {
  size(w, h); const L = await enter(cubes, 0); for (let i = 1; i <= 5; i++) { finger.tap(g.stage.nodes[0]); await run(1.8); assert.equal(many(), 2 ** i); } assert.match(said(), /eighty lines/); size(1280, 800);
});
test('pull: a tap finds a way also after four pulls of somebody else’s', async () => { // the easy way is taken by then
  const L = await enter(cubes, 0), pull = async (x, y) => { const n = g.stage.nodes[0]; finger.drag(n, { x: n.x + x, y: n.y + y }); await run(1.6); }; for (const v of [[240, 10], [-110, 215], [40, 230], [160, -160]]) await pull(...v); assert.equal(many(), 16, said()); finger.tap(g.stage.nodes[0]); await run(1.8); assert.equal(many(), 32, said());
});
test('hang it up: a corner that is taken away from the finger next to the hook does not hang', async () => { const L = await enter(cubes, 2), [{ from, to }] = L.hint(), q = typeof from === 'function' ? from() : from, hook = typeof to === 'function' ? to() : to; finger.drag(q, hook, 'lost'); await run(2.5); assert.doesNotMatch(said(), /one, two, one/); finger.drag(q, hook); await run(2.5); assert.match(said(), /one, two, one|now a cube/); });

// Chance, by dice of our own: every seed is another heap.
const dice = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; }, real = Math.random;
const pour = async (random, until = () => world.won) => { const L = await enter(marbles, 0); finger.tap(g.stage.nodes[2]); await run(.2); Math.random = random; try { const q = { x: 0, y: -40 }; finger.down(q); await run(40, until); finger.up(q); } finally { Math.random = real; } return L.st; }, heights = st => st.in.map(b => b.length);
test('pour: whatever the dice say, it ends, and it says what is there', async () => {
  for (let seed = 1; seed <= 12; seed++) { const st = await pour(dice(seed)), H = heights(st); assert(world.won, `seed ${seed}`); assert(H.reduce((a, b) => a + b) <= 240); assert(H.every((h, i) => i === 2 || h < H[2])); assert.match(said(), /a hill in the middle/); }
});
test('pour: dice that never make a hill do not lock anybody in', async () => { // all to the left; and as many in two boxes as in the middle one
  let H = heights(await pour(() => .1)); assert(world.won); assert.deepEqual(H, [240, 0, 0, 0, 0]); assert.match(said(), /no hill this time/);
  let k = 0; H = heights(await pour(() => { const n = k++, i = n % 5; return i === 0 || i === 1 && n % 10 > 4 ? .9 : .1; })); /* five throws a marble, four of them for the way */ assert(world.won); assert.equal(H[1], H[2], 'as high as the middle'); assert.match(said(), /no hill this time/, 'and that is not a hill in the middle');
});
test('pour: a marble falls into its box without a jump', async () => {
  const { st, where } = await enter(marbles, 0); for (const way of [[0, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1]]) { let was = where({ way, f: 0 }), far = 0; for (let f = .01; f < 5.4; f += .01) { const p = where({ way, f }); far = Math.max(far, Math.hypot(p.x - was.x, p.y - was.y)); if (f > 4) assert(p.y >= was.y, 'only downwards'); was = p; } assert(far < 14, `${far} in a hundredth of a beat`); }
  assert.equal(st.fly.length, 0);
});
