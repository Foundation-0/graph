import * as G from '../../js/graph.js';
import { NET } from '../../js/worlds/ripples.js';
import { Net } from '../../js/worlds/ripples-net.js';
import { playWorld } from './lib.js';
const node = (i, S) => S.nodes[i], snap = (p, s) => p.shot(`ripples-${s}-${p.page.viewportSize().width}`);
// Hold a dot and pull it as far from the duck as it goes; check that what went tight is what Dijkstra says.
const pull = async (p, i) => {
  const a = await p.px(node, i), tall = await p.eval(() => dot.g.tall), box = p.page.viewportSize(); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down();
  await p.page.mouse.move(tall ? box.width / 2 : box.width - 14, tall ? box.height - 122 : box.height * .47, { steps: 14 }); await p.until(() => dot.g.stage.nodes.some(n => n.held && n.mood === 'love'), null, 8000);
  await p.wait(250); await p.page.mouse.move(tall ? box.width / 2 + 3 : box.width - 16, tall ? box.height - 124 : box.height * .47 + 2); return () => p.page.mouse.up();
};
// The strings must agree with dijkstra: hang the net by every pair, both ways up, and see what goes tight.
if (!process.env.ROOM || process.env.ROOM === '5') for (const [hw, hh] of [[612, 350], [350, 612]]) {
  const tall = hh > hw, L = Math.max(hw, hh), g = { n: NET.n, edges: NET.edges }, far = Math.max(...NET.pos.flatMap((_, i) => G.dijkstra(g, i).dist)), unit = (2 * L - 205) / (far + .25), bad = [], far2 = p => tall ? { x: 0, y: p } : { x: p, y: 0 };
  let P = NET.pos.map(([u, v]) => tall ? [v, u] : [u, v]).map(([u, v]) => ({ x: u * (hw - 58) * (tall ? .86 : .8), y: v * (hh - 58) * (tall ? .8 : .86) })); const k = Math.min(1, ...NET.edges.map(([a, b, w]) => w * unit / Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) * .985)); P = P.map(p => ({ x: p.x * k, y: p.y * k }));
  for (let a = 0; a < NET.n; a++) for (let b = 0; b < NET.n; b++) if (a !== b) {
    const N = new Net(P, NET.edges.map(([x, y, w, s]) => [x, y, w, tall ? -s : s]), unit), nail = far2(118 - L), T = far2(L - 20); N.grab('nail', a); for (let i = 0; i < 90; i++) N.update(1 / 60, nail); N.grab('held', b); const h = { x: N.K[b].x, y: N.K[b].y }; for (let i = 0; i < 150; i++) { h.x += (T.x - h.x) * .1; h.y += (T.y - h.y) * .1; N.update(1 / 60, nail, h); }
    const name = (x, y) => [x, y].sort().join(), tight = N.R.filter(r => N.tight(r) > .99).map(r => name(r.a, r.b)).sort().join(), p = G.shortestPath(g, a, b, { weighted: true }); if (tight !== p.slice(1).map((v, i) => name(p[i], v)).sort().join()) bad.push(`${a}-${b}: ${tight}`);
  }
  if (bad.length) throw Error('strings disagree with dijkstra: ' + bad.join(' | ')); console.log(`     72 pairs of strings agree with dijkstra, ${tall ? 'tall' : 'wide'}`);
}
await playWorld('ripples', {
  async 1(p) {
    await p.tap(node, 16); await p.wait(900); await snap(p, '1-mid'); await p.until(() => dot.g.stage.nodes[16].score);
    if (await p.eval(() => dot.world.won)) throw Error('the visual middle should not win');
    const best = await p.eval(async () => { const G = await import('/js/graph.js'), e = G.eccentricity(dot.g.stage.graph()), m = Math.min(...e); return { i: e.indexOf(m), many: e.filter(x => x === m).length }; }); if (best.many !== 1) throw Error('centre should be unique');
    await p.tap(node, 13); await p.until(() => dot.g.stage.nodes[13].score); await snap(p, '1-two'); await p.tap(node, best.i);
  },
  async 2(p) {
    for (const i of [1, 2, 3, 4]) await p.tap(node, i); await p.wait(900); await snap(p, '2-stuck'); await p.until(() => !dot.g.stage.locked && dot.g.stage.walker.node === dot.g.stage.nodes[0]); await p.wait(400);
    await p.bell(); await p.wait(800); const w = await p.eval(async () => { const G = await import('/js/graph.js'); return G.shortestPath(dot.g.stage.graph(), 0, 5); }); if (w.length !== 5) throw Error('expected 4 steps');
    await p.tap(node, w[1]); await p.tap(node, w[2]); await p.wait(500); await snap(p, '2-mid'); await p.tap(node, w[3]); await p.tap(node, w[4]); await p.wait(3000); await snap(p, '2-proof');
  },
  async 3(p) {
    await p.tap(node, 0); await p.wait(1500); await snap(p, '3-mid'); await p.until(() => dot.g.stage.nodes[2].ghost === false, null, 30000); await p.wait(300); await snap(p, '3-hide');
    await p.drag(node, (_, S, g) => g.tall ? { x: -.5 * (g.hw - 72), y: 235 - g.hh } : { x: 235 - g.hw, y: -.5 * (g.hh - 72) }, 2); // one square from the start: a tie is not a win
    await p.until(() => /tie/.test(document.getElementById('say').textContent)); await p.until(() => dot.g.stage.nodes[2].ghost === false); await p.wait(200); if (await p.eval(() => dot.world.won)) throw Error('a tie should not win'); await p.drag(node, () => dot.world.level.hint()[0].to(), 2); await p.wait(1800); await snap(p, '3-worm'); await p.wait(2600); await snap(p, '3-graph');
  },
  async 4(p) {
    const order = await p.eval(async () => { const G = await import('/js/graph.js'), d = G.dijkstra(dot.g.stage.graph(), 0); if (new Set(d.dist).size !== d.dist.length) throw Error('tie'); return d.order; });
    await p.tap(node, 3); await p.tap(node, 0); await p.wait(500); await p.tap(node, order[4]); await p.wait(200);
    for (const [k, i] of order.slice(1).entries()) { await p.until(() => !dot.g.stage.locked); await p.wait(60); if (k === 4) await snap(p, '4-mid'); await p.tap(node, i); await p.wait(80); }
  },
  async 5(p) {
    for (const i of [3, 4, 8]) await p.tap(node, i); await p.wait(300); await snap(p, '5-guess'); await p.until(() => !dot.g.stage.locked && dot.g.stage.nodes[0].mood === 'wow'); await p.wait(300); await snap(p, '5-duck');
    (await pull(p, 8).then(async up => { await snap(p, '5-pull'); return up; }))(); await p.wait(1800); await snap(p, '5-loose'); await p.tap(node, 4); await p.wait(900); const up = await pull(p, 1); await snap(p, '5-second'); await up();
  },
});
