import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width;
await playWorld('dot', {
  async 1(p) { // tapping the floor makes lonely dots; only lines count
    await p.tap(() => ({ x: 150, y: 190 })); await p.wait(300); await p.shot(`dot-1-${wide(p)}-lone`); if (await p.eval(() => dot.g.stage.nodes.length !== 2 || dot.world.won)) throw Error('a tap should make one lonely dot');
    await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[1]); await p.wait(300);
    for (let i = 0; i < 2; i++) { await p.drag((i, S) => S.nodes[0], (i, S) => ({ x: S.nodes[0].x + Math.cos(i * 2 + 2) * 220, y: S.nodes[0].y + Math.sin(i * 2 + 2) * 200 }), i); await p.wait(300); } },
  async 2(p) { for (let i = 0; i < 7; i++) { await p.drag((i, S) => S.nodes[i], (i, S) => S.nodes[i + 1], i); await p.wait(120); }
    await p.wait(900); const a = await p.px((_, S) => S.nodes[0]), b = await p.px(() => ({ x: 0, y: 0 })); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, b.y, { steps: 12 }); await p.wait(200); await p.shot(`dot-2-${wide(p)}-pull`); if (!await p.eval(() => dot.g.stage.nodes[0].held)) throw Error('cannot pull'); await p.page.mouse.up(); },
  async 3(p) { await p.drag((_, S) => S.nodes[4], () => ({ x: 0, y: 60 })); await p.wait(700); for (let i = 1; i < 5; i++) { await p.tap((i, S) => S.nodes[i], i); await p.wait(700); } await p.shot(`dot-3-${wide(p)}-stars`); },
  async 4(p) { // all ten in one stroke of the finger
    const at = i => p.px((i, S) => S.nodes[i], i), T = [0, 1, 2, 3, 4, 0, 2, 4, 1, 3, 0], a = await at(0); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down();
    for (const [k, i] of T.slice(1).entries()) { const q = await at(i); await p.page.mouse.move(q.x, q.y, { steps: 8 }); if (k === 5) await p.shot(`dot-4-${wide(p)}-mid`); } await p.page.mouse.up(); },
});
