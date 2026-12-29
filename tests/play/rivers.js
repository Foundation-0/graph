import { playWorld as play_ } from './lib.js';
// each picture carries the width it was taken at
const playWorld = (id, rooms) => play_(id, Object.fromEntries(Object.entries(rooms).map(([n, fn]) => [n, p => { p.tag = p.page.viewportSize().width; return fn(p); }])));
const at = (p, i) => p.px((i, S) => S.nodes[i], i), mid = i => [(i, S) => S.at(S.edges[i], .5), i];
const drag = async (p, path) => { const m = p.page.mouse; let q = await at(p, path[0]); await m.move(q.x, q.y); await m.down(); for (const i of path.slice(1)) { q = await at(p, i); await m.move(q.x, q.y, { steps: 6 }); await p.wait(20); } await m.up(); await p.wait(60); };
const best = (p, k) => p.eval(async k => { const { NETS, solve } = await import('/js/worlds/rivers.js'), N = NETS[k]; return solve(N.P.length, N.E); }, k);
// Do whatever the pointing hand says, until won or nothing more is advised.
const obey = async (p, max = 60, stop = () => dot.world.won) => { for (let i = 0; i < max; i++) { if (await p.eval(stop)) return; const h = await p.eval(() => { const q = x => typeof x === 'function' ? x() : x; return (dot.world.level.hint() ?? []).map(s => [s.from, s.to].map(x => { x = q(x); return x && dot.g.pixel(x); })); }); if (!h.length) return; const m = p.page.mouse; await m.move(h[0][0].x, h[0][0].y); await m.down(); for (const [, to] of h) if (to) { await m.move(to.x, to.y, { steps: 5 }); await p.wait(15); } await p.wait(20); await m.up(); await p.wait(700); } };
await playWorld('rivers', {
  async 1(p) { await drag(p, [0, 1, 2, 5]); await p.wait(250); await p.shot(`rivers-1-go-${p.tag}`); await p.wait(500); await drag(p, [0, 1, 2]); await p.wait(200); await p.shot(`rivers-1-full-${p.tag}`); await drag(p, [0, 3, 4, 3, 4, 5]); for (const i of [0, 3, 4, 5]) { await p.tap((i, S) => S.nodes[i], i); } await drag(p, [0, 3, 4, 5]); },
  async 2(p) { for (const w of [[0, 1, 2, 5, 7], [0, 1, 4, 5, 6, 7], [0, 2, 3, 6, 5, 7], [0, 2, 3, 6]]) { await drag(p, w); await p.wait(500); } await p.wait(500); await p.shot(`rivers-2-stuck-${p.tag}`); await obey(p); },
  async 3(p) {
    await p.wait(900); await p.shot(`rivers-3-run-${p.tag}`); await p.tap(...mid(12)); await p.wait(500); await p.shot(`rivers-3-cut-${p.tag}`); for (const i of [10, 11]) await p.tap(...mid(i)); await p.wait(700); await p.shot(`rivers-3-dear-${p.tag}`); if (await p.eval(() => dot.world.won)) throw Error('nine lanes is not the least');
    for (const i of [10, 11, 12]) await p.tap(...mid(i)); for (const i of (await best(p, 'three')).cut) { const [a, b] = await p.eval(i => { const e = dot.g.stage.edges[i], m = dot.g.stage.at(e, .47), L = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y), x = -(e.b.y - e.a.y) / L * 62, y = (e.b.x - e.a.x) / L * 62; return [{ x: m.x - x, y: m.y - y }, { x: m.x + x, y: m.y + y }].map(q => dot.g.pixel(q)); }, i); const m = p.page.mouse; await m.move(a.x, a.y); await m.down(); await m.move(b.x, b.y, { steps: 5 }); await m.up(); await p.wait(300); }
  },
  async 4(p) { await drag(p, [0, 1, 4, 7]); await p.wait(300); await obey(p, 20, () => /seven!/.test(document.getElementById('say').textContent)); await p.wait(900); await p.shot(`rivers-4-seven-${p.tag}`); await drag(p, [0, 1, 4]); await p.wait(400); await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(900); await p.shot(`rivers-4-proof${i}-${p.tag}`); } },
  async 5(p) {
    const level = async () => { const s = await p.eval(async () => { const { solve } = await import('/js/worlds/rivers.js'), S = dot.g.stage, E = S.edges.map(e => [e.a.i, e.b.i, e.cap]), r = solve(6, E), c = r.cut.reduce((s, i) => s + E[i][2], 0); return [r.value, c]; }); if (s[0] !== s[1]) throw Error('it tipped ' + s); return s[0]; }, say = () => p.eval(() => document.getElementById('say').textContent);
    await p.tap(...mid(0)); if (await level() !== 3 || !/no wetter/.test(await say())) throw Error('off the red line nothing should happen'); await p.tap((_, S, g) => g.tall ? { x: g.hw - 74, y: -g.hh + 96 } : { x: g.hw - 74, y: g.hh - 78 }); // take it back
    for (const i of [3, 3, 3]) { await p.tap(...mid(i)); await level(); await p.wait(350); } await p.shot(`rivers-5-mid-${p.tag}`); await p.tap(...mid(4)); await p.wait(300); if (!/out of pipe/.test(await say())) throw Error('should be out: ' + await say()); await p.shot(`rivers-5-out-${p.tag}`);
    for (let k = 0; k < 20 && await level() < 6; k++) { await p.tap(() => dot.world.level.hint()[0].from); await p.wait(400); } await p.wait(1700); await p.shot(`rivers-5-why-${p.tag}`); await p.won(); await p.wait(700);
    for (let k = 0; k < 3; k++) { await p.tap(() => dot.world.level.hint()[0].from); await p.wait(900); await level(); } await p.tap(...mid(2)); await level(); await p.shot(`rivers-5-rolled-${p.tag}`);
  },
});
