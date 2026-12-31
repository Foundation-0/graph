// Every kind of level is played through: whoever follows the hand gets there, on a laptop and on a phone, and the bell is right exactly where it should be.
import { enter, finger, g, run, said, size, world } from './page.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/graph.js';
import * as M from '../js/worlds/playground-maths.js';
import { GOALS, know, read, unfit } from '../js/worlds/levels.js';
import { room } from '../js/worlds/level-rooms.js';
import { rng } from '../js/util.js';

const S = M.specimens, ring = n => ({ n, edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) }), pal = { ground: '#fff', ink: '#000', shade: ['#eee', '#ddd'], hues: ['#f00', '#0f0', '#00f', '#ff0', '#fff'] };
const level = (goal, X, o = {}) => { const r = rng(X.n * 5 + X.edges.length); return { id: 'test1', name: 'soup', goal, rev: 0, best: null, marks: 0, code: M.encode({ dots: Array.from({ length: X.n }, (_, i) => X.pos ? { x: Math.round(X.pos[i][0] * 200) * 2, y: Math.round(X.pos[i][1] * 200) * 2, seed: i + 1 } : { x: Math.round(Math.cos(i / X.n * 6.283) * 150 + r() * 20) * 2, y: Math.round(Math.sin(i / X.n * 6.283) * 150 + r() * 20) * 2, seed: i + 1 }), lines: X.edges.map(([a, b], i) => [a, b, !!o.dir?.[i]]) }), ...o.pots ? { pots: o.pots } : {} }; };
const world1 = L => ({ id: 'mine', name: '', guest: true, home() {}, pal, words: [], rooms: [room(L)] }), at = p => { const q = typeof p === 'function' ? p() : p; return { x: q.x, y: q.y }; };
async function follow(L, most) { // do what the hand shows, again and again
  const R = await enter(world1(L), 0); await run(2); for (let k = 0; k < most && !world.won; k++) {
    let h = R.hint(); if (!h.length) { await run(1.5); if (world.won) break; h = R.hint(); } /* on the last few steps */ assert(h.length, `${L.goal}: the hand has nothing to say`); const [{ from, to }] = h, c = g.stage.opts.cut;
    if (c) { const p = at(from); finger.drag({ x: p.x - 30, y: p.y - 34 }, { x: p.x + 30, y: p.y + 34 }); } else if (to) finger.drag(at(from), at(to)); else finger.tap(at(from)); await run(3, () => world.won || (!g.stage.walker?.queue.length && g.stage.nodes.every(n => Math.hypot(n.x - n.hx, n.y - n.hy) < 3) && !g.stage.press)); await run(.3); }
  await run(1.5); return R;
}
const CAN = { walk: [ring(5), { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [2, 4]] }], visits: [S.cube(), S.wheel(), S.dodecahedron?.() ?? ring(9)], hands: [S.cube(), S.wheel(), ring(3)], trees: [S.cube(), S.wheel(), ring(3)], tangle: [S.cube(), G.make.complete(4), S.octahedron?.() ?? ring(6)], paint: [S.cube(), S.wheel(), ring(5)] };
const CANNOT = { walk: [G.make.complete(4), { n: 4, edges: [[0, 1], [2, 3]] }], visits: [{ n: 4, edges: [[0, 1], [0, 2], [0, 3]] }, S.petersen && { n: 5, edges: [[0, 1], [1, 2], [2, 0], [3, 4]] }], tangle: [G.make.complete(5), G.make.bipartite(3, 3), S.petersen()], paint: [ring(5)] };
for (const [w, h] of [[1280, 800], [390, 844]]) {
  for (const goal of Object.keys(CAN)) test(`${goal}, ${w}x${h}: the hand leads there`, async () => { size(w, h); for (const X of CAN[goal]) { const L = level(goal, X); assert.equal(unfit(goal, read(L)), ''); const R = await follow(L, 60); assert.equal(world.won, true, `${goal} on ${X.n} dots: ${said()}`); if (goal !== 'tangle') assert(world.touches <= R.par + 1, `${goal}: ${world.touches} touches, neat is ${R.par}`); assert.equal(R.nope?.truth, goal === 'hands' || goal === 'trees' ? undefined : false); if (R.nope) assert.match(R.nope.tease, /can be done/); } });
  for (const goal of Object.keys(CANNOT)) test(`${goal}, ${w}x${h}: the bell is right, and says why`, async () => { size(w, h); for (const X of CANNOT[goal]) { const L = level(goal, X, { pots: goal === 'paint' ? 2 : undefined }), R = await enter(world1(L), 0); await run(.5); assert.equal(know(goal, read(L), L.pots).truth, false); assert.equal(R.nope.truth, true); world.nope(); await run(14, () => world.won); assert.equal(world.won, true, goal); assert.equal(said(), R.nope.after.say); assert(said().length <= 72 && !/undefined|NaN|[A-Z!]/.test(said()), said()); } });
}
test('arrows are kept: against them nobody walks', async () => {
  size(1280, 800); const X = { n: 3, edges: [[0, 1], [1, 2], [2, 0]] }, L = level('walk', X, { dir: [1, 1, 1] }); await follow(L, 9); assert.equal(world.won, true); const bad = level('walk', X, { dir: [1, 0, 0] }); bad.code = M.encode({ dots: [0, 1, 2].map(i => ({ x: i * 100, y: i % 2 * 100, seed: 1 })), lines: [[0, 1, true], [2, 1, true], [2, 0, false]] }); assert.equal(know('walk', read(bad)).truth, false); const R = await enter(world1(bad), 0); assert.match(R.nope.after.say, /arrows/);
});
test('the screen is turned in the middle of it: everybody finds their place again', async () => { for (const goal of Object.keys(GOALS)) { size(1280, 800); await enter(world1(level(goal, S.cube())), 0); await run(1); size(390, 844); await run(2); for (const n of g.stage.nodes) assert(Math.abs(n.x) <= g.hw + 1 && Math.abs(n.y) <= g.hh + 1, `${goal}: ${n.x}, ${n.y}`); } });
