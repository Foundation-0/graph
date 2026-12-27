// The touchable graph, touched without a screen: small things that once went wrong under real fingers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../js/stage.js';

const make = (opts, at = [[-200, 0], [0, 0], [200, 0]]) => {
  const g = { pal: { hues: ['#f00'] }, t: 0, s: 1, hw: 400, hh: 340, seed: 0, place: (u, v) => ({ x: u * 342, y: v * 282 }), inside: p => ({ x: Math.max(-380, Math.min(380, p.x)), y: Math.max(-320, Math.min(320, p.y)) }), sparks() {}, after() {} };
  const S = new Stage(g, opts); at.forEach(([x, y]) => S.node({ x, y })); const run = (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-9; t += dt) { g.t += dt; S.update(dt); } }; return { S, N: S.nodes, run };
};
test('a dot touched off-centre stays put, then slides under the finger', () => {
  const { S, N, run } = make({ physics: 'free' }); S.down({ x: -180, y: 10 }); run(.2); assert.deepEqual([N[0].x, N[0].y], [-200, 0]);
  S.move({ x: 100, y: 150 }); run(.2); assert.ok(Math.hypot(N[0].x - 100, N[0].y - 150) < 1); S.up({ x: 110, y: 150 }); assert.deepEqual([N[0].x, N[0].y, N[0].held], [110, 150, false]);
});
test('a board locked mid-drag lets go, and does not fling the dot at the next touch', () => {
  const { S, N, run } = make({ physics: 'free' }); S.down({ x: -200, y: 0 }); S.move({ x: -100, y: 0 }); run(.2); S.locked = true; S.press = null; run(.1); S.locked = false; const { x } = N[0];
  S.down({ x: 200, y: 0 }); S.move({ x: 300, y: 200 }); run(.3); assert.ok(Math.abs(N[0].x - x) < .01); assert.equal(N[0].held, false);
});
test('a quick swipe begins where the finger landed, not where the last one ended', () => {
  const { S, N } = make({ cut: true, move: false }); S.edge(N[0], N[1]); S.edge(N[1], N[2]); S.down({ x: -300, y: -200 }); S.move({ x: -301, y: -200 }); S.up({ x: -301, y: -200 });
  S.down({ x: 100, y: 200 }); S.move({ x: 130, y: 220 }); S.up({ x: 130, y: 220 }); assert.equal(S.edges.length, 2); S.down({ x: 100, y: -50 }); S.move({ x: 100, y: 50 }); assert.equal(S.edges.length, 1);
});
test('a finger taken away links nothing and taps nothing, but puts down what it carried', () => {
  const a = make({ link: true, birth: true }); let taps = 0; a.S.on.tap = () => taps++; a.S.down({ x: -200, y: 0 }); a.S.move({ x: -5, y: 0 }); a.S.cancel(); a.S.up({ x: 0, y: 0 }); a.S.down({ x: 0, y: 0 }); a.S.cancel(); a.S.up({ x: 0, y: 0 }); assert.deepEqual([a.S.edges.length, a.N.length, taps], [0, 3, 0]);
  const b = make({ physics: 'free' }); let put = 0; b.S.on.drop = () => put++; b.S.down({ x: 0, y: 0 }); b.S.move({ x: 0, y: 150 }); b.S.cancel(); b.S.up({ x: 0, y: 150 }); assert.deepEqual([put, b.N[1].y], [1, 150]);
});
test('jelly comes to rest in the same place at any frame rate', () => {
  for (const dt of [1 / 240, 1 / 120, 1 / 60, 1 / 50]) { const { S, N, run } = make({}, Array.from({ length: 20 }, (_, i) => [Math.cos(i / 3.183) * 280, Math.sin(i / 3.183) * 280])); N.forEach((a, i) => N.forEach((b, k) => k > i && S.edge(a, b))); N[0].x += 200; run(4, dt); for (const n of N) assert.ok(Math.hypot(n.x - n.hx, n.y - n.hy) < .5, `1/${Math.round(1 / dt)}`); }
});
