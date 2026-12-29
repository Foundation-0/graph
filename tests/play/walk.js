import { playWorld } from './lib.js';
// Ask graph.js for a winning walk, then tap it out: first the start, then points on each line.
const stroll = async p => {
  const w = await p.eval(async () => { const G = await import('/js/graph.js'), S = dot.g.stage, w = G.eulerWalk(S.graph(), S.walker ? S.nodes.indexOf(S.walker.node) : undefined); return { ...w, on: !!S.walker }; });
  if (!w.on) { await p.tap((i, S) => S.nodes[i], w.dots[0]); await p.wait(300); }
  for (const l of w.lines) { await p.tap((l, S) => S.at(S.edges[l], .5), l); await p.wait(60); }
};
const wide = p => p.page.viewportSize().width, still = p => p.until(() => { const w = dot.g.stage.walker; return w && !w.leg && !w.queue.length; });
const dots = async (p, L, ms = 60) => { for (const i of L) { await p.tap((i, S) => S.nodes[i], i); await p.wait(ms); } };
await playWorld('walk', {
  async 1(p) { await dots(p, [3, 4]); await p.wait(500); await p.shot(`walk-1-${wide(p)}-stuck`); await p.wait(1200); await stroll(p); }, // the wrong way first
  async 2(p) { // the house in one stroke of the finger, which never quite reaches the last dot
    const at = i => p.px((i, S) => S.nodes[i], i), a = await at(0); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down();
    for (const i of [1, 2, 0, 3, 4, 2, 3]) { const q = await at(i); await p.page.mouse.move(q.x, q.y, { steps: 8 }); await p.wait(60); }
    const q = await p.px((_, S) => S.at(S.between(S.nodes[3], S.nodes[1])[0], .55, S.nodes[3])); await p.page.mouse.move(q.x, q.y, { steps: 6 }); await p.page.mouse.up(); },
  async 3(p) { await p.tap((_, S) => S.nodes[1]); await p.wait(300); await p.tap((_, S) => S.at(S.edges[0], .5)); await p.wait(500); await p.shot(`walk-3-${wide(p)}-mid`); await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(1000); await p.shot(`walk-3-${wide(p)}-p${i}`); } },
  async 4(p) { await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[2]); await p.wait(300); await p.shot(`walk-4-${wide(p)}-built`); await stroll(p); },
  async 5(p) { // home too soon; then begin the loop again somewhere it can grow, as often as it takes
    await dots(p, [0, 1, 6, 0, 5, 11, 0]); await still(p); await p.wait(900); await p.shot(`walk-5-${wide(p)}-dry`); if (await p.eval(() => dot.world.won)) throw Error('won too soon');
    await dots(p, [1]); await still(p); await p.wait(200); await p.shot(`walk-5-${wide(p)}-turned`); if (await p.eval(() => dot.g.stage.nodes.indexOf(dot.g.stage.walkerAt)) !== 1) throw Error('the loop would not turn');
    for (const L of [[2, 7, 1], [2], [3, 8, 2], [3], [4, 9, 3], [4], [5, 10, 4], [10], [9, 8, 7, 6, 11, 10]]) { await dots(p, L); await still(p); await p.wait(100); }
  },
});
