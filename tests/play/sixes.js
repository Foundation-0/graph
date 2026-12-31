import { playWorld } from './lib.js';
// Paint line i in colour c (0 red, 1 blue) by tapping it where nothing else is near.
const spot = (i, S) => { const e = S.edges[i]; let best = null, m = -1; for (let f = .2; f <= .8; f += .02) { const p = S.at(e, f), d = Math.min(...S.edges.filter(x => x !== e).map(x => Math.min(...S.pts(x).slice(0, -1).map((q, k) => { const r = S.pts(x)[k + 1], dx = r.x - q.x, dy = r.y - q.y, u = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - q.x - dx * u, p.y - q.y - dy * u); })))); if (d > m) { m = d; best = p; } } return best; };
const paint = async (p, i, c) => { for (let k = 0; k < 3; k++) { if (await p.eval(i => dot.g.stage.edges[i].c, i) === c) return; await p.tap(spot, i); } throw Error(`line ${i} would not take colour ${c}`); };
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`sixes-${r}-${wide(p)}-${n}`);
await playWorld('sixes', {
  async 1(p) {
    const face = i => p.tap((i, S) => S.nodes[i], i), film = to => p.drag((_, S) => S.nodes.find(n => n.tab), (to, S, g) => ({ x: to * (g.hw - 40), y: S.nodes.find(n => n.tab).y }), to, 14);
    const best = await p.eval(async () => { const { NINE, TWENTY } = await import('/js/worlds/sixes-photo.js'), G = await import('/js/graph.js'); return [NINE, G.complement(NINE), TWENTY].map(x => { const C = G.cliques(x); return { one: C.filter(b => b.length === C[0].length), next: C.find(b => b.length < C[0].length) }; }); });
    for (const b of best) if (b.one.length !== 1) throw Error('the biggest bunch should be alone'); const [friends, strangers, six] = best;
    for (const i of friends.next) await face(i); await p.wait(500); await shot(p, 1, '1-stuck'); // a smaller bunch that nobody can join
    for (const i of friends.one[0]) if (!friends.next.includes(i)) await face(i); await p.wait(500); await shot(p, 1, '2-four'); await p.until(() => dot.g.stage.nodes.some(n => n.tab)); await p.wait(700); await shot(p, 1, '3-film');
    { const a = await p.px((_, S) => S.nodes.find(n => n.tab)), b = await p.px(() => ({ x: 0, y: 0 })); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); await p.page.mouse.move(b.x, a.y, { steps: 9 }); await p.wait(200); await shot(p, 1, '4-half'); const c = await p.px((_, S, g) => ({ x: 60 - g.hw, y: 0 })); await p.page.mouse.move(c.x, a.y, { steps: 6 }); await p.page.mouse.up(); }
    await p.wait(1000); await shot(p, 1, '5-negative'); for (const i of strangers.one[0].slice(0, 3)) await face(i); await p.wait(400); await shot(p, 1, '6-strangers'); for (const i of strangers.one[0].slice(3)) await face(i); await p.wait(500); await shot(p, 1, '7-five');
    await film(.95); await p.wait(900); await shot(p, 1, '8-never-met'); await p.until(() => dot.g.stage.nodes.length === 20); await p.wait(1300); await shot(p, 1, '9-crowd');
    for (const i of six.next) await face(i); await p.wait(500); await shot(p, 1, 'a-stuck'); for (let k = 0; k < 12; k++) { const i = await p.eval(() => { const h = dot.world.level.hint(); return h.length ? h[0].from.i : -1; }); if (i < 0) break; await face(i); if (k === 2) { await p.wait(300); await shot(p, 1, 'b-hunt'); } }
    await p.wait(1500); await shot(p, 1, 'c-six'); await p.wait(2200); await shot(p, 1, 'd-count'); await p.wait(2000); await shot(p, 1, 'e-more');
  },
  async 2(p) {
    await paint(p, 0, 0); await paint(p, 1, 0); await paint(p, 4, 0); await p.wait(500); await shot(p, 2, 'snap'); // 0-1, 0-2, 1-2: a red triangle bites
    const w = await p.eval(async () => { const M = await import('/js/worlds/sixes-maths.js'); return M.clean(M.kit(5))[4]; }); for (const [i, c] of w.entries()) await paint(p, i, c); await p.wait(400);
  },
  async 3(p) { const c = [0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0]; for (const [i, x] of c.entries()) await paint(p, i, x); await p.wait(500); await shot(p, 3, 'full'); await p.bell(); for (const [i, w] of [1500, 1200, 1500, 1300, 1000, 2200].entries()) { await p.wait(w); await shot(p, 3, 'p' + (i + 1)); } },
  async 4(p) { for (let k = 0; k < 90; k++) { if (await p.eval(() => dot.world.won)) break; const i = await p.eval(async () => { const h = dot.world.level.hint(); if (!h.length) return -1; const q = h[0].from(), S = dot.g.stage; return S.edges.findIndex(e => { const m = S.at(e, .42); return Math.hypot(m.x - q.x, m.y - q.y) < 1; }); }); if (i >= 0) await p.tap(spot, i); await p.wait(150); if (k === 12) await shot(p, 4, 'mid'); } await shot(p, 4, 'end'); },
  async 5(p) {
    await shot(p, 5, 'start'); for (let k = 0; k < 6; k++) { const m = await p.eval(() => { const h = dot.world.level.hint(); if (!h.length || !h[0].to) return null; return { i: dot.g.stage.nodes.indexOf(h[0].from), to: h[0].to }; }); if (!m) break; await p.drag((a, S) => S.nodes[a.i], a => a.to, m, 8); await p.wait(500); if (await p.eval(() => dot.g.stage.nodes.length) > 4) break; }
    await p.wait(1500); await shot(p, 5, 'five'); await p.drag((_, S) => S.nodes[4], (_, S, g) => ({ x: Math.min(S.nodes[4].x + 260, g.hw - 20), y: S.nodes[4].y }), 0, 8) /* not out of the window: there Firefox does not hear the mouse being let go */; await p.wait(700); await shot(p, 5, 'try'); await p.bell(); for (const [i, w] of [2200, 1400, 1500, 1600, 1700, 1500, 2000, 1500].entries()) { await p.wait(w); await shot(p, 5, 'p' + (i + 1)); }
  },
});
