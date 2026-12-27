import { playWorld } from './lib.js';
const spot = k => `() => { const h = dot.world.level.hint()[0], p = h?.${k} ?? h?.from; return (globalThis.spot = (typeof p === 'function' ? p() : p) ?? globalThis.spot); }`; // or the last one, if the drag itself solved it
// Follow the ghost hand: whatever it suggests, do, until `stop`.
const follow = async (p, stop, max = 14) => { for (let i = 0; i < max && !await p.eval(stop); i++) { await p.drag(spot('from'), spot('to')); await p.wait(330); } };
const quiet = () => !dot.world.level.hint().length;
const only = process.env.SIZE, sizes = [[1280, 800], [390, 844]].filter(([x]) => !only || +only === x);
await playWorld('disguises', {
  async 1(p) {
    await follow(p, quiet); await p.shot('dis-1-fish'); await p.until(() => dot.world.level.hint().length > 0); await p.wait(400);
    // any fitting will do: put the two eyes in the other way round from what the hint wants
    await follow(p, quiet); await p.wait(700); await p.shot('dis-1-fox');
  },
  async 2(p) { await p.bell(); await p.wait(900); await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[2]); await p.wait(300); await p.shot('dis-2-mid'); await follow(p, quiet); await p.shot('dis-2-star'); await p.wait(1600); },
  async 3(p) {
    for (const k of [0, 1]) { await p.wait(500); await p.shot(`dis-3-${k}`); for (let i = 0; i < 12 && !await p.eval(quiet); i++) { await p.drag(spot('from'), spot('to')); await p.wait(500); } await p.wait(900); await p.shot(`dis-3-${k}-flat`); if (!k) await p.until(() => dot.g.stage.nodes.length > 8); }
  },
  async 4(p) {
    for (const k of [0, 1, 2]) {
      const n = await p.eval(() => dot.g.stage.nodes.length); await p.wait(500); await p.shot(`dis-4-${k}`);
      const bad = await p.eval(() => { const h = dot.world.level.hint()[0].from.w; return h.i; });
      if (!k) { await p.tap((i, S) => S.nodes.find(n => n.w.i !== i), bad); await p.wait(900); await p.shot('dis-4-wrong'); await p.wait(1200); }
      await p.until(() => dot.world.level.hint().length, null, 40000); // it has stopped talking
      await p.tap((i, S) => S.nodes.find(n => n.w.i === i), bad); await p.wait(1250); await p.shot(`dis-4-${k}-same`); await p.wait(800); await p.shot(`dis-4-${k}-odd`); await p.wait(1000); await p.shot(`dis-4-${k}-tell`);
      if (k < 2) await p.until(n => dot.g.stage.nodes.length !== n && dot.world.level.hint().length, n, 40000);
    }
  },
  async 5(p) { await follow(p, () => dot.g.stage.nodes.every(n => n.seat != null) && dot.g.stage.edges.filter(e => e.lit).length === 7); await p.shot('dis-5-seven'); await p.bell(); await p.wait(1700); await p.shot('dis-5-p1'); await p.wait(1700); await p.shot('dis-5-p2'); await p.wait(1700); await p.shot('dis-5-p3'); await p.wait(1700); await p.shot('dis-5-p4'); await p.wait(1900); await p.shot('dis-5-p5'); },
}, { sizes });
