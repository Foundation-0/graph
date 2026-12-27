import { playWorld } from './lib.js';
// Paint line i in colour c (0 red, 1 blue) by tapping it where nothing else is near.
const spot = (i, S) => { const e = S.edges[i]; let best = null, m = -1; for (let f = .2; f <= .8; f += .02) { const p = S.at(e, f), d = Math.min(...S.edges.filter(x => x !== e).map(x => Math.min(...S.pts(x).slice(0, -1).map((q, k) => { const r = S.pts(x)[k + 1], dx = r.x - q.x, dy = r.y - q.y, u = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - q.x - dx * u, p.y - q.y - dy * u); })))); if (d > m) { m = d; best = p; } } return best; };
const paint = async (p, i, c) => { for (let k = 0; k < 3; k++) { if (await p.eval(i => dot.g.stage.edges[i].c, i) === c) return; await p.tap(spot, i); } throw Error(`line ${i} would not take colour ${c}`); };
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`sixes-${r}-${wide(p)}-${n}`);
await playWorld('sixes', {
  async 1(p) {
    await paint(p, 0, 0); await paint(p, 1, 0); await paint(p, 4, 0); await p.wait(500); await shot(p, 1, 'snap'); // 0-1, 0-2, 1-2: a red triangle bites
    const w = await p.eval(async () => { const M = await import('/js/worlds/sixes-maths.js'); return M.clean(M.kit(5))[4]; }); for (const [i, c] of w.entries()) await paint(p, i, c); await p.wait(400);
  },
  async 2(p) { const c = [0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0]; for (const [i, x] of c.entries()) await paint(p, i, x); await p.wait(500); await shot(p, 2, 'full'); await p.bell(); for (const [i, w] of [1500, 1200, 1500, 1300, 1000, 2200].entries()) { await p.wait(w); await shot(p, 2, 'p' + (i + 1)); } },
  async 3(p) { for (let k = 0; k < 90; k++) { if (await p.eval(() => dot.world.won)) break; const i = await p.eval(async () => { const h = dot.world.level.hint(); if (!h.length) return -1; const q = h[0].from(), S = dot.g.stage; return S.edges.findIndex(e => { const m = S.at(e, .42); return Math.hypot(m.x - q.x, m.y - q.y) < 1; }); }); if (i >= 0) await p.tap(spot, i); await p.wait(150); if (k === 12) await shot(p, 3, 'mid'); } await shot(p, 3, 'end'); },
  async 4(p) {
    await shot(p, 4, 'start'); for (let k = 0; k < 6; k++) { const m = await p.eval(() => { const h = dot.world.level.hint(); if (!h.length || !h[0].to) return null; return { i: dot.g.stage.nodes.indexOf(h[0].from), to: h[0].to }; }); if (!m) break; await p.drag((a, S) => S.nodes[a.i], a => a.to, m, 8); await p.wait(500); if (await p.eval(() => dot.g.stage.nodes.length) > 4) break; }
    await p.wait(1500); await shot(p, 4, 'five'); await p.drag((_, S) => S.nodes[4], (_, S) => ({ x: S.nodes[4].x + 260, y: S.nodes[4].y }), 0, 8); await p.wait(700); await shot(p, 4, 'try'); await p.bell(); for (const [i, w] of [2200, 1400, 1500, 1600, 1700, 1500, 2000, 1500].entries()) { await p.wait(w); await shot(p, 4, 'p' + (i + 1)); }
  },
});
