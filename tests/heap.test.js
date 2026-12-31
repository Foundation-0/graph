// The heap of marbles: it ends whatever the dice say, and it stays in its boxes.
import { enter, finger, g, run, said, size, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { save } from '../js/save.js';
import marbles from '../js/garden/marbles.js';

marbles.id = 'marbles'; marbles.garden = true;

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
// Where every marble lies, as it is drawn, and where the next one would come to lie: inside of its box, on the screen, and nobody on top of somebody else.
const tidyHeap = (L, name) => { const { st } = L, r = st.r; let seen = 0; for (let i = 0; i < 5; i++) { const B = L.box(i), P = st.in[i].map(id => st.at.get(id)), next = L.where({ way: Array.from({ length: 4 }, (_, k) => +(k < i)), f: 5.4 }); for (const p of [...P, next]) { seen++; assert(p.x - r >= B.left && p.x + r <= B.right, `${name}: box ${i}, beside it`); assert(p.y - r >= B.top && p.y + r <= B.floor, `${name}: box ${i}, y ${p.y | 0}, box from ${B.top | 0} to ${B.floor | 0}`); assert(p.y - r > g.full.y && p.y + r < g.full.y + g.full.h, `${name}: off the screen`); }
  for (let a = 0; a < P.length; a++) for (let b = 0; b < a; b++) assert(Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) > r * 1.75, `${name}: two in one place`); } return seen - 5; };
for (const [w, h] of [[1280, 800], [390, 844], [844, 390]]) test(`pour: however many land in one box, they stay in it, at ${w} by ${h}`, async () => {
  size(w, h); for (const [name, random] of [['all to the left', () => .1], ['all to the right', () => .9], ...[1, 5056, 15507, 17991].map(s => [`seed ${s}`, dice(s)])]) { const st = await pour(random), L = world.level; assert(world.won, name); await run(2); assert.equal(tidyHeap(L, name), st.n); assert(L.size() > 4, `${name}: ${L.size()} is too small to see`); }
  const L = world.level, turned = [h, w]; Math.random = () => .1; try { finger.down({ x: 0, y: -40 }); await run(8); finger.up({ x: 0, y: -40 }); } finally { Math.random = real; } await run(2); tidyHeap(L, 'forty more'); size(...turned); await run(1); tidyHeap(L, 'and the screen turned'); size(1280, 800);
});
// The same, frame by frame: also on the way to their places nobody is drawn outside of a box, or outside of the screen.
const inside = (L, name) => { const { st } = L, r = st.r, F = g.full; for (let i = 0; i < 5; i++) { const B = L.box(i); for (const id of st.in[i]) { const p = st.at.get(id); assert(p.x - r >= B.left && p.x + r <= B.right && p.y - r >= B.top && p.y + r <= B.floor, `${name}: ${p.x | 0}, ${p.y | 0} is not in box ${i}`); assert(p.x - r >= F.x && p.x + r <= F.x + F.w && p.y - r >= F.y && p.y + r <= F.y + F.h, `${name}: ${p.x | 0}, ${p.y | 0} is off the screen`); } } }, frames = async (sec, f) => { for (let k = 0; k < sec * 60; k++) { await run(1 / 60); f(k); } };
for (const [name, random] of [['all to the left', () => .1], ['all to the right', () => .9], ['seed 5056', dice(5056)]]) test(`pour: turning the screen puts nobody outside, not for a single frame: ${name}`, async () => {
  size(1280, 800); try { const st = await pour(random), L = world.level; for (const [w, h] of [[390, 844], [844, 390], [1280, 800], [390, 844], [1280, 800]]) { size(w, h); inside(L, `${w} by ${h}, at once`); await frames(.75, k => inside(L, `${w} by ${h}, frame ${k}`)); } assert(st.n >= 80); } finally { size(1280, 800); }
});
test('pour: and turning it while they are still falling does not either', async () => {
  const L = await enter(marbles, 0); finger.tap(g.stage.nodes[2]); await run(.2); const q = { x: 0, y: -40 }; Math.random = () => .1; try { finger.down(q); for (const [w, h] of [[390, 844], [844, 390], [1280, 800], [844, 390], [390, 844]]) { await frames(5, k => inside(L, `${L.st.n} so far, frame ${k}`)); size(w, h); inside(L, `${w} by ${h}`); } finger.up(q); } finally { Math.random = real; size(1280, 800); } assert(L.st.in[0].length > 200);
});
test('the garden: whoever wins there has no best, not even 0', async () => {
  for (const touches of [0, 7]) { delete save.best.marbles; await enter(marbles, 0); world.touches = touches; world.win(); assert(save.marks.marbles[0] & 1); assert(!Number.isFinite(save.best.marbles?.[0] ?? null), `${touches} touches`); assert(!Number.isFinite(JSON.parse(JSON.stringify(save)).best.marbles?.[0] ?? null)); await run(1.5); }
});
test('pour: the heap makes room before it is full, and nobody jumps', async () => {
  const L = await enter(marbles, 0); finger.tap(g.stage.nodes[2]); await run(.2); const first = L.size(); let small = 0, far = 0; Math.random = () => .1; try { finger.down({ x: 0, y: -40 }); let was = new Map(); for (let k = 0; k < 40 * 60 && !world.won; k++) { await run(1 / 60); for (const [id, p] of L.st.at) { const q = was.get(id); if (q) far = Math.max(far, Math.hypot(p.x - q.x, p.y - q.y)); was.set(id, { ...p }); } if (!small && L.size() < first) small = L.st.in[0].length; } finger.up({ x: 0, y: -40 }); } finally { Math.random = real; } assert(small >= 30, `they shrink at ${small} already`); assert(far < L.box(0).right - L.box(0).left, `${far} in one frame`);
});
test('pour: a marble falls into its box without a jump', async () => {
  const { st, where } = await enter(marbles, 0); for (const way of [[0, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 1]]) { let was = where({ way, f: 0 }), far = 0; for (let f = .01; f < 5.4; f += .01) { const p = where({ way, f }); far = Math.max(far, Math.hypot(p.x - was.x, p.y - was.y)); if (f > 4) assert(p.y >= was.y, 'only downwards'); was = p; } assert(far < 14, `${far} in a hundredth of a beat`); }
  assert.equal(st.fly.length, 0);
});
