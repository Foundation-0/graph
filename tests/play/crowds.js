import { playWorld } from './lib.js';
import * as G from '../../js/graph.js';
import { rng } from '../../js/util.js';
import { catches, gossip, popularity, town } from '../../js/worlds/crowds-night.js';
// The claims, checked with arithmetic before anybody touches anything.
const claim = (ok, what) => { if (!ok) { console.log('FALSE', what); process.exitCode = 1; } }, top = (g, k) => G.degrees(g).map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]), mid = a => a.sort((x, y) => x - y)[a.length >> 1];
{ const at = Array.from({ length: 60 }, (_, s) => { const r = rng(s + 1), n = 200, edges = [], seen = new Set(); for (;;) { const a = Math.floor(r() * n), b = Math.floor(r() * n), k = Math.min(a, b) * n + Math.max(a, b); if (a === b || seen.has(k)) continue; seen.add(k); edges.push([a, b]); if (edges.length > 50 && Math.max(...G.components({ n, edges }).size) >= 30) return edges.length; } }); claim(Math.abs(mid(at) - 100) < 14, `giant wakes around 100 lines, not ${mid(at)}`); }
{ const n = 48, E = G.make.cycle(n).edges, av = X => G.averageDistance({ n, edges: [...E, ...X] }); claim(av([]) - av([[0, 24]]) > 2.7, 'the first long string is worth 2.7 steps'); claim(av([[0, 24], [12, 36], [0, 12], [0, 30], [0, 42]]) < 6, 'five strings bring everyone under six'); claim(av([[0, 3], [8, 11], [20, 23], [30, 33], [40, 43]]) > 6, 'short strings do not'); }
{ const p = popularity(town(28, .45, 97)); claim(p.filter(x => x.mine > x.theirs).length === 5 && p.every(x => x.mine !== x.theirs), 'five people beat their friends, nobody draws'); }
{ const g = town(36, .25, 390), r = rng(4); claim(catches(g, top(g, 4)).length <= 9, 'four hubs save the street'); let lucky = 0; for (let k = 0; k < 400; k++) lucky += catches(g, [0, 0, 0, 0].map(() => Math.floor(r() * 36))).length <= 9; claim(lucky < 8, 'four strangers do not'); }
{ const g = gossip(40, 2298, 4, 4), A = G.adj(g), r = rng(8); let ok = 0; for (let k = 0; k < 300; k++) { const c = Array(40).fill(0), who = new Set(); while (who.size < 12) who.add(Math.floor(r() * 40)); for (const i of who) c[A[i][Math.floor(r() * A[i].length)].to]++; ok += catches(g, c.map((x, i) => [x + r() * .1, i]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1])).length <= 13; } claim(ok > 255, `asking for friends works ${ok} nights in 300`); }

const speed = 2;
await playWorld('crowds', {
  async 1(p) { // hold the cloud until a giant wakes; then guess; then see the same moment again
    const W = p.page.viewportSize().width, hold = async run => {
      const end = p.until(() => /then, at line|guessed|the same moment/.test(document.getElementById('say').textContent) || dot.world.won, null, 40000); end.catch(() => {}); /* it is said for a moment only, perhaps while a picture is taken */ const q = await p.px(() => ({ x: 30, y: -40 })); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); for (const k of ['early', 'mid', 'late']) { await p.wait(1700); await p.shot(`crowds-1-${W}-${run}${k}`); }
      await end; await p.page.mouse.up(); await p.wait(400); await p.shot(`crowds-1-${W}-${run}done`);
    };
    await hold(0); await p.until(() => /new night/.test(document.getElementById('say').textContent), null, 20000); await p.tap(() => ({ x: 0, y: 0 })); await p.wait(200); if (await p.eval(() => !/guess/.test(document.getElementById('say').textContent))) throw Error('he wants a guess first');
    await p.eval(() => { const h = dot.world.level.hint()[0]; dot.H = [h.from(), h.to()]; }); await p.drag(() => dot.H[0], () => dot.H[1]); await hold(1); await p.until(() => dot.world.won || /one more night/.test(document.getElementById('say').textContent), null, 20000); if (!await p.eval(() => dot.world.won)) await hold(2);
  },
  async 2(p) {
    const w = p.page.viewportSize().width; await p.wait(1200); await p.shot(`crowds-2-${w}-whisper`); await p.wait(1500);
    for (let k = 0; k < 5 && !await p.eval(() => dot.world.won); k++) { const [a, b] = await p.eval(() => { const h = dot.world.level.hint()[0]; return [h.from.i, h.to.i]; }); await p.drag((i, S) => S.nodes[i], (i, S) => S.nodes[i[1]] ?? S.nodes[i], [a, b].length && a, 1).catch(() => {}); if (await p.eval(([a, b]) => !dot.g.stage.linked(dot.g.stage.nodes[a], dot.g.stage.nodes[b]), [a, b])) await p.drag((q, S) => S.nodes[q[0]], (q, S) => S.nodes[q[1]], [a, b]); await p.wait(1300); await p.shot(`crowds-2-${w}-s${k}`); }
  },
  async 3(p) {
    const w = p.page.viewportSize().width; await p.tap((_, S) => S.nodes[S.nodes.length - 1]); await p.wait(700); await p.shot(`crowds-3-${w}-lose`); await p.wait(300);
    for (let k = 0; k < 5; k++) { await p.eval(() => { globalThis.kid = dot.world.level.hint()[0]?.from.i; }); await p.tap((_, S) => S.nodes[kid]); await p.until(() => dot.world.level.hint()[0]?.from.i !== kid); if (k === 1) await p.shot(`crowds-3-${w}-win`); }
    await p.wait(2300); await p.shot(`crowds-3-${w}-names`); await p.wait(1500); await p.shot(`crowds-3-${w}-again`);
  },
  async 4(p) {
    const w = p.page.viewportSize().width, give = async f => { for (let k = 0; k < 4; k++) { await p.eval(f, k); await p.tap((_, S) => S.nodes[kid]); await p.wait(200); } };
    await p.bell(); await p.wait(900); await give(k => { globalThis.kid = [35, 34, 33, 32][k]; }); await p.wait(1300); await p.shot(`crowds-4-${w}-yawn`); await p.wait(1500); await p.shot(`crowds-4-${w}-lost`); await p.until(() => !dot.g.stage.locked);
    await p.drag((_, S, g) => ({ x: g.tall ? -26 : -Math.min(g.hw * 2 - 420, 760) / 2 - 72, y: -g.hh + (g.tall ? 110 : 40) }), (_, S) => dot.world.level.hint()[0].from); await p.wait(200); // a mug can be carried over, too
    for (let k = 0; k < 3; k++) { await p.eval(() => { globalThis.kid = dot.world.level.hint()[0].from.i; }); await p.tap((_, S) => S.nodes[kid]); await p.wait(200); }
  },
  async 5(p) {
    const w = p.page.viewportSize().width;
    for (let t = 0; t < 8 && !await p.eval(() => dot.world.won); t++) {
      for (let k = 0; k < 12; k++) { await p.eval(k => { globalThis.kid = (k * 7 + 3) % 40; }, k); await p.tap((_, S) => S.nodes[kid]); await p.wait(120); if (k === 4 && !t) await p.shot(`crowds-5-${w}-ask`); } await p.wait(900); if (!t) await p.shot(`crowds-5-${w}-asked`);
      for (let k = 0; k < 4; k++) { await p.eval(() => { globalThis.kid = dot.world.level.hint()[0].from.i; }); await p.tap((_, S) => S.nodes[kid]); await p.wait(150); } await p.wait(900); if (!t) await p.shot(`crowds-5-${w}-lights`); await p.wait(1500); if (!t) await p.shot(`crowds-5-${w}-yawn`); await p.until(() => dot.world.won || !dot.g.stage.locked, null, 20000); await p.wait(200);
    }
  },
  async 6(p) {
    const w = p.page.viewportSize().width; await p.tap(() => dot.world.level.hint()[0].from); await p.wait(300); const q = await p.px(() => ({ x: 30, y: 10 })); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); await p.wait(900); await p.shot(`crowds-6-${w}-first`); await p.wait(3000); await p.shot(`crowds-6-${w}-some`); await p.until(() => dot.world.won, null, 60000); await p.page.mouse.up(); await p.wait(1500);
  },
}, { speed });
