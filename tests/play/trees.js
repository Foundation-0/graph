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
    const shot = n => p.shot(`trees-2-${n}-${p.tag}`), idle = () => p.until(() => !dot.g.stage.locked);
    const follow = async () => { const h = await p.eval(() => { const h = dot.world.level.hint()?.[0]; if (!h) return null; const S = dot.g.stage; return [S.nodes.indexOf(h.from), S.nodes.indexOf(h.to)]; }); if (!h) throw Error('no hint'); await link(p, ...h); return h; };
    // The village itself: one new line never cures it, two can, the middle dot is always weak then, and one more line finishes every pair but one.
    const sums = await p.eval(async s => { const G = await eval(s), { VILLAGE: V } = await import('/js/worlds/trees-weak.js'), Q = G.pairs(V.n), h = (...L) => ({ n: V.n, edges: [...V.edges, ...L] }), lines = g => !G.bridges(g).length, dots = g => !G.cutDots(g).length; const one = Q.filter(a => lines(h(a))).length, two = Q.flatMap((a, i) => Q.slice(i + 1).map(b => [a, b])).filter(L => lines(h(...L))); return [one, two.length, two.filter(L => G.cutDots(h(...L)).includes(0)).length, two.filter(L => Q.some(a => dots(h(...L, a)))).length].join(); }, G);
    if (sums !== '0,36,36,35') throw Error('the village changed: ' + sums);
    await p.wait(900); await p.tap((_, S) => S.at(S.edges[6], .5)); await p.wait(700); await shot('way'); await idle(); if (await p.eval(() => dot.g.stage.edges.length) !== 12) throw Error('a line went missing'); await p.wait(600);
    await slash(p, true); await p.wait(420); await shot('gone'); await p.wait(500); await shot('back'); await p.until(() => dot.g.stage.opts.link && !dot.g.stage.locked); await p.wait(400); await shot('shiver');
    if (await p.eval(async () => { const { cross } = await import('/js/util.js'), E = dot.g.stage.edges; return E.some((e, i) => E.slice(i + 1).some(f => ![e.a, e.b].some(n => n === f.a || n === f.b) && cross(e.a, e.b, f.a, f.b))); })) throw Error('the blown piece came home into a knot');
    // two lines spent badly: she shows why, and the third undoes the first
    await link(p, 2, 3); await link(p, 1, 2); await p.wait(900); await shot('scold'); await idle(); await p.tap((_, S) => S.at(S.edges.at(-1), .5)); await p.wait(100); if (await p.eval(() => dot.g.stage.edges.length) !== 13) throw Error('a yellow line would not untie');
    await p.tap((_, S) => S.at(S.edges.at(-1), .5)); await p.wait(200); const a = await follow(); await p.wait(350); await shot('loop'); await p.wait(500); const b = await follow();
    const left = await p.eval(async s => (await eval(s)).bridges(dot.g.stage.graph()).length, G); if (left) throw Error(`the hint left ${left} weak lines after ${a} and ${b}`);
    await p.wait(1700); await shot('tries'); await p.wait(900); await shot('tries2'); await p.until(() => dot.g.stage.nodes.some(n => n.mood === 'sleep')); await p.wait(450); await shot('nap'); await p.wait(1200); await shot('nap2'); if (await p.eval(() => dot.world.won)) throw Error('won with a weak dot');
    await p.until(() => dot.g.stage.opts.link === true && !dot.g.stage.locked && dot.g.stage.nodes.some(n => n.mood === 'sad')); await p.wait(500); await shot('dot');
    for (let i = 0; i < 6 && !(await p.eval(() => dot.g.stage.locked)); i++) { const h = await p.eval(() => dot.world.level.hint()[0].to ? 1 : 0); if (h) await follow(); else await p.tap(() => dot.world.level.hint()[0].from()); await p.wait(250); }
    await p.wait(1700); await shot('sings'); await p.won(); await p.wait(700); await shot('won'); await p.tap((_, S) => S.at(S.edges[0], .5)); await p.wait(500); await shot('free'); await idle();
  },
  async 3(p) {
    await p.tap((_, S) => S.nodes[4]); await p.wait(1500); await p.shot(`trees-3-mid-${p.tag}`); await p.drag((_, S) => S.nodes[8], (_, S, g) => ({ x: g.hw * .4, y: -g.hh * .5 })); await p.wait(1200); if (await p.eval(() => dot.world.won)) throw Error('won with a wet dot');
    const c = await p.px((_, S) => S.nodes[3]); await p.page.mouse.move(c.x, c.y); await p.page.mouse.down(); await p.page.mouse.move(c.x + 60, c.y - 60, { steps: 12 }); await p.wait(500); await p.shot(`trees-3-held-${p.tag}`); await p.page.mouse.up();
  },
  async 4(p) {
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4], [4, 5], [5, 6], [3, 6]]) { await free(p); await link(p, a, b); await p.wait(150); if (a === 0 && b === 4) await p.shot(`trees-4-loop-${p.tag}`); } await free(p); await p.wait(500); await p.shot(`trees-4-tree-${p.tag}`);
    await p.bell(); for (let i = 0; i < 8; i++) { await p.wait(900); await p.shot(`trees-4-proof${i}-${p.tag}`); }
  },
  async 5(p) {
    const tapE = i => p.tap((i, S) => S.at(S.edges[i], .5), i), mst = () => p.eval(async s => (await eval(s)).mst(dot.g.stage.graph()), G), M = await mst(), n = await p.eval(() => dot.g.stage.edges.length), bad = [...Array(n).keys()].filter(i => !M.includes(i)).pop();
    for (const i of M.slice(0, 3)) await tapE(i); await p.wait(500); await p.shot(`trees-5-some-${p.tag}`); await tapE(bad); for (const i of M.slice(3)) await tapE(i); await p.wait(500); await p.shot(`trees-5-over-${p.tag}`); if (await p.eval(() => dot.world.won)) throw Error('won too early');
    // use a dearer line in place of the best one: the game must point at the swap
    await tapE(bad); await tapE(M[5]); const dear = await p.eval(async ([s, x]) => { const G = await eval(s), S = dot.g.stage, on = S.edges.filter(e => e.on); return S.edges.map((e, i) => i).filter(i => i !== x && !S.edges[i].on && G.isConnected({ n: S.nodes.length, edges: [...on, S.edges[i]].map(e => [S.nodes.indexOf(e.a), S.nodes.indexOf(e.b)]) })).pop(); }, [G, M[5]]); await tapE(dear); await p.wait(700); await p.shot(`trees-5-swap-${p.tag}`); await tapE(dear); await tapE(M[5]);
    await p.until(() => dot.g.stage.nodes.length === 12 && !dot.g.veil); await p.wait(500); await tapE(await p.eval(() => dot.g.stage.edges.length - 1)); await p.wait(300); await p.shot(`trees-5-lazy-${p.tag}`); const L = await mst(); for (const i of L) { await tapE(i); if (i === L[5]) await p.wait(200); if (i === L[5]) await p.shot(`trees-5-fence-${p.tag}`); if (i === L[6]) await p.shot(`trees-5-lazy2-${p.tag}`); }
  },
  async 6(p) {
    const T = [[0, 1], [1, 2], [2, 2], [3, 0], [0, 3], [1, 0], [0, 1]], left = () => p.until(() => !dot.g.stage.locked && !dot.g.stage.edges.length);
    for (const [k, c] of T.entries()) { const E = await p.eval(async c => (await import('/js/worlds/trees.js')).fromCode(c), c); for (const [a, b] of E) await link(p, a, b); await p.wait(120); await left(); if (k === 2) await p.shot(`trees-6-three-${p.tag}`); }
    await p.wait(900); await p.shot(`trees-6-cloud-${p.tag}`); await p.tap(() => dot.world.level.hint()[0].from); await p.wait(700); await p.shot(`trees-6-rain-${p.tag}`); await p.until(() => dot.world.level.hint()?.length); await p.wait(500); await p.shot(`trees-6-sixteen-${p.tag}`);
    await p.tap(() => dot.world.level.hint()[0].from); await p.wait(500); await p.shot(`trees-6-grow-${p.tag}`); await p.until(() => dot.world.level.hint()?.length); await p.wait(400); await p.shot(`trees-6-five-${p.tag}`); await p.tap(() => dot.world.level.hint()[0].from); await p.won(); const q = await p.px((_, S, g) => g.tall ? { x: 40, y: g.hh * .5 } : { x: g.hw * .4, y: 60 }); await p.page.mouse.move(q.x, q.y);
  },
});
