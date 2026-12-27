import { playWorld } from './lib.js';
const node = (n, S) => S.nodes[n];
const next = p => p.eval(() => { const h = dot.world.level.hint()[0]; if (!h?.to) return -1; return dot.g.stage.nodes.indexOf(h.to); });
// Follow the hint, by tapping each next dot, until the room says it is done.
const deliver = async (p, stop, { max = 60, pause = 160 } = {}) => { for (let i = 0; i < max && !await p.eval(stop); i++) { const n = await next(p); if (n >= 0) await p.tap(node, n); await p.wait(pause); } };
const done = () => dot.world.won || !dot.world.level.hint().length;
const only = process.env.SIZE, sizes = [[1280, 800], [390, 844]].filter(([x]) => !only || +only === x);
await playWorld('visits', {
  async 1(p) { await p.tap(node, 4); await p.wait(400); await p.tap(node, 6); await p.wait(400); await p.shot('vis-1-mid'); await deliver(p, done); },
  async 2(p) {
    // walk by dragging, make a mistake, drag back over it
    await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[1]); await p.wait(400); await p.drag((_, S) => S.nodes[1], (_, S) => S.nodes[6]); await p.wait(400); await p.drag((_, S) => S.nodes[6], (_, S) => S.nodes[1]); await p.wait(400);
    if (await p.eval(() => dot.g.stage.walkerAt !== dot.g.stage.nodes[1])) throw Error('stepping back did not work'); await deliver(p, () => dot.world.won || dot.g.stage.walker.node.got && !dot.world.level.hint().length, { max: 30 }); await p.shot('vis-2-loop'); await p.wait(2400); await p.shot('vis-2-ball'); },
  async 3(p) { await p.tap(node, 6); await p.wait(500); await p.shot('vis-3-mid'); await deliver(p, () => dot.g.stage.nodes.every(n => n.got), { pause: 420 }); await p.wait(900); await p.shot('vis-3-star'); await p.wait(1100); await p.shot('vis-3-ring'); await p.until(() => dot.g.stage.nodes.length === 12); await p.wait(500); await p.shot('vis-3-board');
    await p.tap(node, 9); await p.wait(500); await p.tap(node, 2); await p.wait(500); await p.tap((_, S, g) => g.tall ? { x: 0, y: g.hh - 74 } : { x: g.hw - 78, y: -g.hh + 104 }); await p.wait(1900); await p.shot('vis-3-graph'); await deliver(p, () => dot.g.stage.nodes.every(n => n.got), { pause: 420 }); },
  async 4(p) { await p.tap(node, 0); await p.wait(400); for (let i = 0; i < 26 && await p.eval(() => dot.world.level.hint()[0].to && dot.g.stage.nodes.filter(n => n.got).length < 13); i++) { const n = await next(p); await p.tap(node, n); await p.wait(260); } await p.shot('vis-4-mid'); await p.bell(); for (let k = 0; k < 8; k++) { await p.wait(k ? 1000 : 1600); await p.shot(`vis-4-p${k}`); } },
  async 5(p) { for (const n of [2, 4]) { await p.tap(node, n); await p.wait(400); } await p.shot('vis-5-mid'); await deliver(p, () => !dot.world.level.hint().length, { pause: 350 }); await p.wait(2000); await p.shot('vis-5-sweep'); await p.until(() => dot.world.level.hint().length > 0); await p.wait(300); await p.shot('vis-5-grow');
    for (let k = 9; k <= 21; k++) { await p.tap(() => dot.world.level.hint()[0].from); await p.wait(120); if (k === 14) await p.shot('vis-5-14'); } },
}, { sizes });
