// Drops, topples, rings, pours. Rooms 1 and 4 are played as the mathematics says they can be, not from a list.
import assert from 'node:assert/strict';
import { playWorld } from './lib.js';
import * as M from '../../js/deep/sand-maths.js';

{ // the mathematics first
  const T = M.heap(M.TABLE.n, M.TABLE.lines), all = T.deg.reduce((L, d) => L.flatMap(s => Array.from({ length: d }, (_, x) => [...s, x])), [[]]); assert.equal(all.length, 256); for (const h of all) assert(M.wakeAll(T, h), 'one grain can move everybody, from anywhere'); assert.equal(M.wakeAll(T, M.TABLE.load).length, 5);
  const P = M.heap(M.PAIR.n, M.PAIR.lines), ends = new Set(), seen = new Set(), go = (h, gave) => { const k = h + '|' + gave; if (seen.has(k)) return; seen.add(k); const L = M.full(P, h); if (!L.length) ends.add(k); for (const v of L) go(M.fire(P, h.slice(), v), gave.map((x, i) => x + (i === v))); }; go(M.PAIR.load, [0, 0, 0, 0, 0]); assert.deepEqual([...ends], ['2,2,2,3,3|2,2,2,1,2']); assert.equal(M.orders(P, M.PAIR.load), 432);
  const W = M.heap(M.WHEEL.n, M.WHEEL.lines), deal = (n, k) => k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, x) => deal(n - x, k - 1).map(r => [x, ...r])).flat(), stops = h => !M.full(W, M.settle(W, h, { most: 300 }).h).length; assert(deal(9, 6).every(stops), 'fewer grains than lines: it always stops'); assert(!deal(15, 6).some(h => !M.full(W, h).length), 'fifteen: somebody is always full'); assert(!stops(M.WHEEL.load));
  const n = M.SIDE, same = (a, b) => a.join() === b.join(); assert(M.burns(n, M.CRAB)); assert(same(M.pour(n, M.ZERO, M.ZERO), M.ZERO)); M.TRAYS.forEach((Z, k) => { assert.equal(same(M.pour(n, M.CRAB, Z), M.CRAB), k === 2); assert(same(M.film(n, M.CRAB, Z).frames.at(-1), M.pour(n, M.CRAB, Z)), 'waves and sweeps end alike'); assert.equal(M.slant(n, Z) % 2 === 0, k === 2, 'its diagonal gives it away'); });
}
const wide = p => p.page.viewportSize().width;
await playWorld('sand', {
  async 1(p) { for (let i = 0; i < 9 && !await p.eval(() => dot.world.won); i++) { await p.until(() => dot.world.level.hint().length || dot.world.won); if (await p.eval(() => dot.world.won)) break; await p.tap(() => dot.world.level.hint()[0].from); if (i === 1) { await p.wait(330); await p.shot(`sand-1-${wide(p)}-mid`); } await p.wait(500); await p.until(() => dot.world.won || dot.world.level.hint().length); } },
  async 2(p) {
    for (let i = 0; i < 9; i++) { await p.until(() => dot.world.level.hint().length); await p.tap(() => dot.world.level.hint()[0].from); if (i === 3) await p.shot(`sand-2-${wide(p)}-mid`); await p.wait(420); }
    await p.wait(1500); await p.shot(`sand-2-${wide(p)}-same`); await p.wait(1500); await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(950); await p.shot(`sand-2-${wide(p)}-p${i}`); }
  },
  async 3(p) { for (let i = 0; i < 5; i++) { await p.until(() => dot.world.level.hint().length); await p.tap(() => dot.world.level.hint()[0].from); await p.wait(120); if (i === 3) await p.shot(`sand-3-${wide(p)}-mid`); await p.wait(250); } await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(1050); await p.shot(`sand-3-${wide(p)}-p${i}`); } },
  async 4(p) { // a wrong one first, to see it spoil the crab; then nothing
    const wrong = p.until(() => /changed/.test(document.getElementById('say').textContent)); wrong.catch(() => {}); /* it is said for a moment only, perhaps while a picture is taken */ await p.tap((_, S) => S.nodes[0]); await p.wait(500); await p.shot(`sand-4-${wide(p)}-rain`); await p.wait(1200); await p.shot(`sand-4-${wide(p)}-run0`); await wrong; await p.wait(300); await p.shot(`sand-4-${wide(p)}-wrong`); await p.until(() => dot.world.level.hint().length);
    await p.tap(() => dot.world.level.hint()[0].from); for (let i = 0; i < 4; i++) { await p.wait(900); await p.shot(`sand-4-${wide(p)}-run${i + 1}`); } },
  async 5(p) { const q = await p.px((_, S, g) => ({ x: 20, y: g.tall ? -60 : 0 })); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); for (let i = 0; i < 40 && await p.eval(() => !dot.world.won); i++) { await p.wait(500); if (i < 6 || i % 3 === 0) await p.shot(`sand-5-${wide(p)}-h${String(i).padStart(2, 0)}`); } await p.page.mouse.up(); },
});
