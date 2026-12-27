import { playWorld } from './lib.js';
// Ask graph.js for a winning walk, then tap it out: first the start, then points on each line.
const stroll = async p => {
  const w = await p.eval(async () => { const G = await import('/js/graph.js'), S = dot.g.stage, w = G.eulerWalk(S.graph(), S.walker ? S.nodes.indexOf(S.walker.node) : undefined); return { ...w, on: !!S.walker }; });
  if (!w.on) { await p.tap((i, S) => S.nodes[i], w.dots[0]); await p.wait(300); }
  for (const l of w.lines) { await p.tap((l, S) => S.at(S.edges[l], .5), l); await p.wait(60); }
};
await playWorld('walk', {
  1: stroll, 2: stroll, 5: stroll,
  async 3(p) { await p.tap((_, S) => S.nodes[1]); await p.wait(300); await p.tap((_, S) => S.at(S.edges[0], .5)); await p.wait(500); await p.shot('walk-3-mid'); await p.bell(); await p.wait(4600); await p.shot('walk-3-proof'); },
  async 4(p) { await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[2]); await p.wait(300); await stroll(p); },
});
