import { playWorld } from './lib.js';
// Ask the arithmetic of hands which lines are still missing, then draw them, starting from a glove as often as from a body.
const plan = p => p.eval(async () => { const { fill } = await import('/js/worlds/hands-arms.js'), S = dot.g.stage, d = S.nodes.map(n => (n.want ?? 0) - S.degree(n)); return fill(d, S.graph().edges); });
const link = (p, a, b, glove) => p.drag(glove ? (q, S, g) => { const n = S.nodes[q[0]], m = S.nodes[q[1]], L = Math.hypot(m.x - n.x, m.y - n.y); return { x: n.x + (m.x - n.x) / L * 12, y: n.y + (m.y - n.y) / L * 12 }; } : (q, S) => S.nodes[q[0]], (q, S) => S.nodes[q[1]], [a, b], 6);
const fillAll = async p => { for (const [i, [a, b]] of (await plan(p)).entries()) { await link(p, a, b, i % 2); await p.wait(60); } };
const wide = p => p.page.viewportSize().width;
await playWorld('hands', {
  async 1(p) { await p.wait(500); await link(p, 0, 1); await p.wait(2600); await p.shot(`hands-1-${wide(p)}-mid`); await fillAll(p); },
  async 2(p) {
    await p.wait(900); await p.bell(); await p.wait(1200); await p.shot(`hands-2-${wide(p)}-start`); // it can be done: the bell only grunts
    const a = await p.px((_, S) => S.nodes[0]), b = await p.px((_, S) => ({ x: (S.nodes[0].x + S.nodes[5].x) / 2, y: (S.nodes[0].y + S.nodes[5].y) / 2 })); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, b.y, { steps: 8 }); await p.wait(250); await p.shot(`hands-2-${wide(p)}-reach`); await p.page.mouse.move(a.x, a.y, { steps: 4 }); await p.page.mouse.up(); await p.wait(200);
    await link(p, 0, 1); if (await p.eval(() => dot.g.stage.edges.length) !== 1) throw Error('no grip'); await p.tap((_, S) => S.at(S.edges[0], .5)); await p.wait(100); if (await p.eval(() => dot.g.stage.edges.length)) throw Error('grip would not open'); await fillAll(p);
  },
  async 3(p) { await p.wait(700); for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3]]) await link(p, a, b); await p.wait(500); await p.shot(`hands-3-${wide(p)}-stuck`); await p.bell(); await p.wait(3000); await p.shot(`hands-3-${wide(p)}-p1`); await p.wait(1200); await p.shot(`hands-3-${wide(p)}-p2`); await p.wait(1700); await p.shot(`hands-3-${wide(p)}-p3`); },
  async 4(p) { for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 2]]) await link(p, a, b); await p.wait(400); await p.shot(`hands-4-${wide(p)}-four`); await p.bell(); for (const [i, w] of [2200, 1600, 900, 1100, 1300, 1000, 1500].entries()) { await p.wait(w); await p.shot(`hands-4-${wide(p)}-p${i + 1}`); } },
  async 5(p) { await p.wait(700); await fillAll(p); await p.wait(1500); await p.shot(`hands-5-${wide(p)}-dance`); await p.wait(2200); await p.shot(`hands-5-${wide(p)}-late`); await p.bell(); for (const [i, w] of [2700, 1500, 2500, 1600, 2500].entries()) { await p.wait(w); await p.shot(`hands-5-${wide(p)}-p${i + 1}`); } },
});
