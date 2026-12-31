import { playWorld } from './lib.js';
const node = (i, S) => S.nodes[i], snap = (p, s) => p.shot(`arrows-${s}-${p.page.viewportSize().width}`);
const idle = p => p.until(() => !dot.g.stage.locked);
const route = (p, a, b) => p.eval(async ([a, b]) => (await import('/js/graph.js')).shortestPath(dot.g.stage.graph(), a, b, { directed: true }), [a, b]);
const says = (p, s) => { const heard = p.until(s => document.getElementById('say').textContent.includes(s), s, 25000); heard.catch(() => {}); return heard; }; // a sentence is there for a moment only, perhaps while a picture is taken: call this before what leads to it, and await it afterwards
const walk = async (p, w) => { for (const i of w.slice(1)) { await p.tap(node, i); await p.wait(90); } };
await playWorld('arrows', {
  async 1(p) {
    await walk(p, [0, 3, 5, 10]); await p.wait(900); await snap(p, '1-trap'); await walk(p, [10, 11, 12, 10]); await p.wait(1300); await snap(p, '1-balloon'); await p.until(() => !dot.g.stage.locked && dot.g.stage.walkerAt === dot.g.stage.nodes[0]); await p.wait(200);
    const there = await route(p, 0, 8), back = await route(p, 8, 0); if (there.length === back.length) throw Error('there and back should differ'); await walk(p, there); await p.until(() => dot.g.stage.walker.node === dot.g.stage.nodes[8]); await p.wait(400); await snap(p, '1-cake'); await walk(p, back); await p.wait(1500); await snap(p, '1-home');
  },
  async 2(p) {
    const phone = p.page.viewportSize().width < 800, mid = (k, S) => S.at(S.edges[k], .5);
    await p.until(() => dot.g.ghostly, null, 20000); await snap(p, '2-lost'); // everybody has walked into the corner, and the little hand has come
    const ways = await p.eval(async () => { const G = await import('/js/graph.js'), g = dot.g.stage.graph(), m = g.edges.length, out = []; for (let k = 0; k < 2 ** m; k++) if (G.isStrong({ n: g.n, edges: g.edges.map(([a, b], i) => k >> i & 1 ? [b, a] : [a, b]) })) out.push([...Array(m).keys()].filter(i => k >> i & 1)); return out.sort((a, b) => a.length - b.length); });
    if (ways[0].length !== 3 || ways.length < 10) throw Error('the first town should need three turns, and have many answers');
    if (phone) for (let i = 0; i < 3; i++) { await p.tap(() => dot.world.level.hint()[0].from()); await p.wait(700); } // on the phone, do as the hand says; on the laptop, the longest way round
    else { const w = ways.at(-1); for (const k of w) { await p.tap(mid, k); await p.wait(250); if (k === w[2]) await snap(p, '2-turning'); } }
    await p.wait(1200); await snap(p, '2-home'); await p.until(() => dot.g.stage.edges.length === 13 && !dot.g.stage.locked, null, 20000); await p.wait(2600); await snap(p, '2-clouds');
    const bad = await p.eval(async () => { const G = await import('/js/graph.js'), g = dot.g.stage.graph(), ok = []; for (let k = 0; k < 2 ** 13; k++) if (G.isStrong({ n: g.n, edges: g.edges.map(([a, b], i) => k >> i & 1 ? [b, a] : [a, b]) })) ok.push(k); const fixes = []; for (let a = 0; a < 6; a++) for (let b = 6; b < 10; b++) fixes.push(G.bridges({ n: 10, edges: [...g.edges, [a, b]] }).length); return { ok: ok.length, bridges: G.bridges(g), fixes }; });
    if (bad.ok || bad.bridges.join() !== '12' || bad.fixes.some(x => x)) throw Error('two clouds: impossible with one bridge, possible with any second ' + JSON.stringify(bad));
    await p.tap(mid, 12); await p.wait(2600); await snap(p, '2-others'); if (!phone) { await p.tap(mid, 1); await p.tap(mid, 9); } const back = says(p, 'backwards'), lost = says(p, 'others are lost'); await p.bell(); // two broken streets on the laptop: the proof mends them first
    await p.until(() => dot.g.stage.edges[12].hot, null, 20000); await p.wait(500); await snap(p, '2-apart'); await back; await p.wait(500); await snap(p, '2-stuck'); await lost; await p.wait(1900); await snap(p, '2-turned');
    await p.until(() => dot.g.stage.opts.link, null, 30000); await p.wait(300); await p.drag(phone ? () => dot.world.level.hint()[0].from : (_, S) => S.nodes[4], phone ? () => dot.world.level.hint()[0].to : (_, S) => S.nodes[3]); await p.wait(200); if (phone ? await p.eval(() => dot.g.stage.edges.length !== 14) : await p.eval(() => dot.g.stage.edges.length !== 13)) throw Error('clouds only join each other'); const parade = says(p, 'parade');
    if (!phone) { const [a, b] = await p.eval(() => dot.g.stage.edges[12].a.i < 6 ? [4, 9] : [9, 4]); await p.tap((i, S) => S.nodes[i], a); await p.tap((i, S) => S.nodes[i], b); await p.wait(1800); await snap(p, '2-same'); await p.tap(mid, 13); } // the same way as the bridge first, by two taps
    await parade; await p.wait(2600); await snap(p, '2-parade'); await p.page.setViewportSize(phone ? { width: 844, height: 390 } : { width: 1100, height: 760 }); await p.wait(300); await snap(p, '2-resized'); await p.page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  },
  async 3(p) {
    for (const [i, s] of [[1, 'super'], [5, 'tie'], [3, 'shoes']]) { await p.tap(node, i); await p.wait(700); await snap(p, `3-${s}`); await idle(p); await p.wait(100); }
    await p.drag(node, (_, S, g) => g.tall ? { x: 0, y: -g.hh * .5 } : { x: -g.hw * .57, y: 24 }, 7); await p.until(() => dot.g.stage.nodes[7].done); // dragging clothes on works too
    for (const i of [4, 2, 0, 1]) { await p.tap(node, i); await p.wait(120); } await p.wait(300); await snap(p, '3-half'); for (const i of [3, 5, 6]) { await p.tap(node, i); await p.wait(120); }
  },
  async 4(p) {
    if (await p.eval(async () => (await import('/js/graph.js')).topo(dot.g.stage.graph()))) throw Error('this list should be impossible');
    for (const i of [1, 2, 0]) { await p.tap(node, i); await p.wait(120); } for (const i of [5, 4, 3]) { await p.tap(node, i); await p.wait(150); } await snap(p, '4-stuck'); await p.bell(); await p.wait(2300); await snap(p, '4-back'); await p.wait(2800); await snap(p, '4-again'); await p.wait(1700); await snap(p, '4-round');
  },
  async 5(p) {
    await p.until(() => dot.g.stage.nodes.length === 4 && dot.g.stage.nodes[3].known === 3); await p.wait(500); await snap(p, '5-new'); await p.bell(); await p.wait(500);
    for (let k = 3; k < 6; k++) { // drag each newcomer to where the hint says; for the first, try a wrong gap too
      await p.until(k => dot.g.stage.nodes.length === k + 1 && dot.g.stage.nodes[k].known === k, k); await p.wait(500);
      if (k === 4) { const a = await p.px(node, k), b = await p.px(() => dot.world.level.hint()[0].to); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, b.y, { steps: 9 }); await p.wait(300); await snap(p, '5-drag'); await p.page.mouse.up(); }
      else await p.drag(node, () => dot.world.level.hint()[0].to, k);
    }
    await p.until(() => dot.g.stage.nodes.length === 7, null, 20000); await p.wait(2600); await snap(p, '5-demo');
  },
  async 6(p) {
    const sol = await p.eval(async () => { const G = await import('/js/graph.js'), g = dot.g.stage.graph(), me = 5, m = g.edges.length, top = F => { const p = G.pagerank({ n: g.n, edges: g.edges.map(([a, b], i) => F.includes(i) ? [b, a] : [a, b]) }); return p.every((x, i) => i === me || p[me] > x * 1.02); }, out = []; for (let i = 0; i < m; i++) { if (top([i])) throw Error('one flip should not be enough'); for (let j = i + 1; j < m; j++) if (top([i, j])) out.push([i, j]); } return out; }); if (sol.length < 2) throw Error('want several solutions'); if (process.env.ROOM) console.log('two-flip solutions', JSON.stringify(sol));
    const pick = sol[p.page.viewportSize().width > 800 ? sol.length - 1 : 0], mid = (k, S) => S.at(S.edges[k], .5); await p.wait(1500); await snap(p, '6-fleas'); const wrong = pick[0] ? 0 : 1; await p.tap(mid, wrong); await p.wait(400); await p.tap(mid, wrong); await p.wait(500); await p.tap(mid, pick[0]); await p.wait(400); await p.tap(mid, pick[1]); await p.wait(500);
  },
});
