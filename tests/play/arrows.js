import { playWorld } from './lib.js';
const node = (i, S) => S.nodes[i], snap = (p, s) => p.shot(`arrows-${s}-${p.page.viewportSize().width}`);
const idle = p => p.until(() => !dot.g.stage.locked);
const route = (p, a, b) => p.eval(async ([a, b]) => (await import('/js/graph.js')).shortestPath(dot.g.stage.graph(), a, b, { directed: true }), [a, b]);
const walk = async (p, w) => { for (const i of w.slice(1)) { await p.tap(node, i); await p.wait(90); } };
await playWorld('arrows', {
  async 1(p) {
    await walk(p, [0, 3, 5, 10]); await p.wait(900); await snap(p, '1-trap'); await walk(p, [10, 11, 12, 10]); await p.wait(1300); await snap(p, '1-balloon'); await p.until(() => !dot.g.stage.locked && dot.g.stage.walkerAt === dot.g.stage.nodes[0]); await p.wait(200);
    const there = await route(p, 0, 8), back = await route(p, 8, 0); if (there.length === back.length) throw Error('there and back should differ'); await walk(p, there); await p.until(() => dot.g.stage.walker.node === dot.g.stage.nodes[8]); await p.wait(400); await snap(p, '1-cake'); await walk(p, back); await p.wait(1500); await snap(p, '1-home');
  },
  async 2(p) {
    for (const [i, s] of [[1, 'super'], [5, 'tie'], [3, 'shoes']]) { await p.tap(node, i); await p.wait(700); await snap(p, `2-${s}`); await idle(p); await p.wait(100); }
    await p.drag(node, (_, S, g) => g.tall ? { x: 0, y: -g.hh * .5 } : { x: -g.hw * .57, y: 24 }, 7); await p.until(() => dot.g.stage.nodes[7].done); // dragging clothes on works too
    for (const i of [4, 2, 0, 1]) { await p.tap(node, i); await p.wait(120); } await p.wait(300); await snap(p, '2-half'); for (const i of [3, 5, 6]) { await p.tap(node, i); await p.wait(120); }
  },
  async 3(p) {
    if (await p.eval(async () => (await import('/js/graph.js')).topo(dot.g.stage.graph()))) throw Error('this list should be impossible');
    for (const i of [1, 2, 0]) { await p.tap(node, i); await p.wait(120); } for (const i of [5, 4, 3]) { await p.tap(node, i); await p.wait(150); } await snap(p, '3-stuck'); await p.bell(); await p.wait(2300); await snap(p, '3-back'); await p.wait(2800); await snap(p, '3-again'); await p.wait(1700); await snap(p, '3-round');
  },
  async 4(p) {
    await p.until(() => dot.g.stage.nodes.length === 4 && dot.g.stage.nodes[3].known === 3); await p.wait(500); await snap(p, '4-new'); await p.bell(); await p.wait(500);
    for (let k = 3; k < 6; k++) { // drag each newcomer to where the hint says; for the first, try a wrong gap too
      await p.until(k => dot.g.stage.nodes.length === k + 1 && dot.g.stage.nodes[k].known === k, k); await p.wait(500);
      if (k === 4) { const a = await p.px(node, k), b = await p.px(() => dot.world.level.hint()[0].to); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, b.y, { steps: 9 }); await p.wait(300); await snap(p, '4-drag'); await p.page.mouse.up(); }
      else await p.drag(node, () => dot.world.level.hint()[0].to, k);
    }
    await p.until(() => dot.g.stage.nodes.length === 7, null, 20000); await p.wait(2600); await snap(p, '4-demo');
  },
  async 5(p) {
    const sol = await p.eval(async () => { const G = await import('/js/graph.js'), g = dot.g.stage.graph(), me = 5, m = g.edges.length, top = F => { const p = G.pagerank({ n: g.n, edges: g.edges.map(([a, b], i) => F.includes(i) ? [b, a] : [a, b]) }); return p.every((x, i) => i === me || p[me] > x * 1.02); }, out = []; for (let i = 0; i < m; i++) { if (top([i])) throw Error('one flip should not be enough'); for (let j = i + 1; j < m; j++) if (top([i, j])) out.push([i, j]); } return out; }); if (sol.length < 2) throw Error('want several solutions'); if (process.env.ROOM) console.log('two-flip solutions', JSON.stringify(sol));
    const pick = sol[p.page.viewportSize().width > 800 ? sol.length - 1 : 0], mid = (k, S) => S.at(S.edges[k], .5); await p.wait(1500); await snap(p, '5-fleas'); const wrong = pick[0] ? 0 : 1; await p.tap(mid, wrong); await p.wait(400); await p.tap(mid, wrong); await p.wait(500); await p.tap(mid, pick[0]); await p.wait(400); await p.tap(mid, pick[1]); await p.wait(500);
  },
});
