import { playWorld as play_ } from './lib.js';
// each picture carries the width it was taken at
const playWorld = (id, rooms) => play_(id, Object.fromEntries(Object.entries(rooms).map(([n, fn]) => [n, p => { p.tag = p.page.viewportSize().width; return fn(p); }])));
const G = `import('/js/graph.js')`;
// Swipe across a line that can go. How many swipes until a tree: whatever we choose.
const slash = async (p, pickBridge) => {
  const i = await p.eval(async ([src, want]) => { const G = await eval(src), S = dot.g.stage, h = S.graph(), ok = h.edges.map((_, i) => G.isConnected({ n: h.n, edges: h.edges.filter((__, j) => j !== i) })), L = ok.map((x, i) => x !== want ? i : -1).filter(i => i >= 0); return L[Math.floor(Math.random() * L.length)] ?? -1; }, [G, pickBridge]);
  if (i < 0) return false; const id = await p.eval(i => dot.g.stage.edges[i].id, i);
  const end = k => `(id, S) => { const e = S.edges.find(e => e.id === id), m = S.at(e, .46), L = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y); return { x: m.x - (e.b.y - e.a.y) / L * 30 * ${k}, y: m.y + (e.b.x - e.a.x) / L * 30 * ${k} }; }`;
  const a = await p.px(end(-1), id), b = await p.px(end(1), id); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, b.y, { steps: 5 }); await p.page.mouse.up(); await p.wait(60); return true;
};
const prune = async p => { while (await slash(p, false)); }; // until every line is needed
const free = p => p.until(() => !dot.g.stage.locked);
const link = (p, a, b) => p.drag((i, S) => S.nodes[i[0]], (i, S) => S.nodes[i[1]], [a, b], 6);
await playWorld('trees', {
  async 1(p) {
    await slash(p, true); await p.wait(250); await p.shot(`trees-1-fall-${p.tag}`); await free(p); if (await p.eval(() => dot.g.stage.edges.length) !== 13) throw Error('a needed line went missing');
    await prune(p); await p.wait(900); await p.shot(`trees-1-tree-${p.tag}`); await free(p); await p.wait(300); await prune(p); await p.wait(4200); await p.shot(`trees-1-why-${p.tag}`);
  },
  async 2(p) {
    await p.tap((_, S) => S.nodes[4]); await p.wait(1500); await p.shot(`trees-2-mid-${p.tag}`); await p.drag((_, S) => S.nodes[8], (_, S, g) => ({ x: g.hw * .4, y: -g.hh * .5 })); await p.wait(1200); if (await p.eval(() => dot.world.won)) throw Error('won with a wet dot');
    const c = await p.px((_, S) => S.nodes[3]); await p.page.mouse.move(c.x, c.y); await p.page.mouse.down(); await p.page.mouse.move(c.x + 60, c.y - 60, { steps: 12 }); await p.wait(500); await p.shot(`trees-2-held-${p.tag}`); await p.page.mouse.up();
  },
  async 3(p) {
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [4, 5], [5, 6], [3, 6]]) { await free(p); await link(p, a, b); await p.wait(150); if (a === 0 && b === 4) await p.shot(`trees-3-loop-${p.tag}`); } await free(p); await p.wait(500); await p.shot(`trees-3-tree-${p.tag}`);
    await p.bell(); for (let i = 0; i < 8; i++) { await p.wait(900); await p.shot(`trees-3-proof${i}-${p.tag}`); }
  },
  async 4(p) {
    const tapE = i => p.tap((i, S) => S.at(S.edges[i], .5), i), mst = () => p.eval(async s => (await eval(s)).mst(dot.g.stage.graph()), G), M = await mst(), n = await p.eval(() => dot.g.stage.edges.length), bad = [...Array(n).keys()].filter(i => !M.includes(i)).pop();
    for (const i of M.slice(0, 3)) await tapE(i); await p.wait(500); await p.shot(`trees-4-some-${p.tag}`); await tapE(bad); for (const i of M.slice(3)) await tapE(i); await p.wait(500); await p.shot(`trees-4-over-${p.tag}`); if (await p.eval(() => dot.world.won)) throw Error('won too early');
    // use a dearer line in place of the best one: the game must point at the swap
    await tapE(bad); await tapE(M[5]); const dear = await p.eval(async ([s, x]) => { const G = await eval(s), S = dot.g.stage, on = S.edges.filter(e => e.on); return S.edges.map((e, i) => i).filter(i => i !== x && !S.edges[i].on && G.isConnected({ n: S.nodes.length, edges: [...on, S.edges[i]].map(e => [S.nodes.indexOf(e.a), S.nodes.indexOf(e.b)]) })).pop(); }, [G, M[5]]); await tapE(dear); await p.wait(700); await p.shot(`trees-4-swap-${p.tag}`); await tapE(dear); await tapE(M[5]);
    await p.until(() => dot.g.stage.nodes.length === 12 && !dot.g.veil); await p.wait(500); await tapE(await p.eval(() => dot.g.stage.edges.length - 1)); await p.wait(300); await p.shot(`trees-4-lazy-${p.tag}`); const L = await mst(); for (const i of L) { await tapE(i); if (i === L[5]) await p.wait(200); if (i === L[5]) await p.shot(`trees-4-fence-${p.tag}`); if (i === L[6]) await p.shot(`trees-4-lazy2-${p.tag}`); }
  },
  async 5(p) {
    const T = [[0, 1], [1, 2], [2, 2], [3, 0], [0, 3], [1, 0], [0, 1]], left = () => p.until(() => !dot.g.stage.locked && !dot.g.stage.edges.length);
    for (const [k, c] of T.entries()) { const E = await p.eval(async c => (await import('/js/worlds/trees.js')).fromCode(c), c); for (const [a, b] of E) await link(p, a, b); await p.wait(120); await left(); if (k === 2) await p.shot(`trees-5-three-${p.tag}`); }
    await p.wait(900); await p.shot(`trees-5-cloud-${p.tag}`); await p.tap(() => dot.world.level.hint()[0].from); await p.wait(700); await p.shot(`trees-5-rain-${p.tag}`); await p.until(() => dot.world.level.hint()?.length); await p.wait(500); await p.shot(`trees-5-sixteen-${p.tag}`);
    await p.tap(() => dot.world.level.hint()[0].from); await p.wait(500); await p.shot(`trees-5-grow-${p.tag}`); await p.until(() => dot.world.level.hint()?.length); await p.wait(400); await p.shot(`trees-5-five-${p.tag}`); await p.tap(() => dot.world.level.hint()[0].from); await p.won(); const q = await p.px((_, S, g) => g.tall ? { x: 40, y: g.hh * .5 } : { x: g.hw * .4, y: 60 }); await p.page.mouse.move(q.x, q.y);
  },
});
