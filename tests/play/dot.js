import { playWorld } from './lib.js';
await playWorld('dot', {
  async 1(p) { for (let i = 0; i < 3; i++) { await p.drag((i, S) => S.nodes[0], (i, S) => ({ x: S.nodes[0].x + Math.cos(i * 2) * 220, y: S.nodes[0].y + Math.sin(i * 2) * 200 }), i); await p.wait(300); } },
  async 2(p) { for (let i = 0; i < 7; i++) { await p.drag((i, S) => S.nodes[i], (i, S) => S.nodes[i + 1], i); await p.wait(120); } },
  async 3(p) { for (let i = 0; i < 5; i++) { await p.tap((i, S) => S.nodes[i], i); await p.wait(700); } },
  async 4(p) { for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) await p.drag((q, S) => S.nodes[q[0]], (q, S) => S.nodes[q[1]], [a, b], 4); },
});
