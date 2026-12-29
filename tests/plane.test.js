import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/deep/plane.js';
import { DEEP } from '../js/deep/index.js';

test('seven hands each, and ever more room', () => {
  const V = P.weave(6), n = []; V.forEach(v => { n[v.d] = (n[v.d] ?? 0) + 1; });
  assert.deepEqual(n, [1, 7, 21, 56, 147, 385, 1008]);
  for (const [i, v] of V.entries()) { if (v.d < 6) assert.equal(new Set(v.N).size, 7); for (const j of v.N) { assert(Math.abs(P.far(v.p, V[j].p) - P.STEP) < 1e-6); if (V[j].d < 6) assert(V[j].N.includes(i)); } }
});
test('there and back', () => {
  const p = P.lift({ x: .3, y: -.6 }), q = P.move(P.from(p), p); assert(Math.abs(q[0]) + Math.abs(q[1]) < 1e-9);
  const f = P.flat(p); assert(Math.abs(f.x - .3) + Math.abs(f.y + .6) < 1e-12);
  let M = P.ONE; for (let i = 0; i < 4000; i++) M = P.tidy(P.mul(M, P.to(P.lift({ x: Math.cos(i) * .02, y: Math.sin(i * 1.3) * .02 })))); assert(Math.abs(M[2] ** 2 + M[5] ** 2 - M[8] ** 2 + 1) < 1e-6);
  const V = P.weave(3); assert.equal(P.follow(V, []), 0); assert.equal(P.follow(V, [2, 0]), 0);
});
test('every world down there has a dot of its own, and can be woken', () => {
  const V = P.weave(4), S = DEEP.map(a => P.follow(V, a.way)); assert.equal(new Set(S).size, DEEP.length);
  const up = new Set(['lamps']); for (let k = 0; k < 9; k++) for (const a of DEEP) if (a.from.some(f => up.has(f))) up.add(a.id); assert.equal(up.size, DEEP.length);
});
