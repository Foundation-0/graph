import { playWorld } from './lib.js';
// Every sum is checked where it is made: nothing in here is trusted because it looks right.
import * as M from '../../js/deep/lamps-maths.js';
import * as G from '../../js/graph.js';
import { rng } from '../../js/util.js';
{ const all = n => (1n << BigInt(n)) - 1n, sure = (ok, what) => { if (!ok) throw Error(what); };
  for (let n = 1; n < 6; n++) { const P = G.pairs(n); for (let m = 0; m < 1 << P.length; m++) { const R = M.reach({ n, edges: P.filter((_, i) => m >> i & 1) }), { x, quiet } = M.solve(R, all(n)); sure(x !== null && M.light(R, x) === all(n) && quiet.every(q => !M.light(R, q) && M.weight(q) % 2 === 0), 'sutner'); } } // every graph with up to five dots
  for (let k = 0; k < 300; k++) { const r = rng(k), n = 9 + k % 4, R = M.reach(G.make.random(n, r(), k)), { x } = M.solve(R, all(n)); sure(x !== null && M.light(R, x) === all(n), 'a sky that stays dark'); }
  for (const shape of [0, 1, 2]) for (let n = 1; n <= 80; n += shape ? 3 : 1) { const P = M.panes(n, shape), C = M.carpet(P), T = M.turns(P, M.even(P, C)); sure(T.every((v, i) => P.on[i] ? v & 1 : 1), `window ${n}`); for (const q of C.quiet.slice(0, 3)) sure(M.turns(P, q).every((v, i) => !P.on[i] || !(v & 1)), 'a loud quiet set'); }
  sure([4, 5, 9, 11, 61, 79].every((n, i) => M.carpet(M.panes(n, 0)).quiet.length === [4, 2, 8, 6, 40, 64][i]), 'ways'); }
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`lamps-${r}-${wide(p)}-${n}`), at = i => i;
const tap = (p, i, ms = 60) => p.tap((i, S) => S.nodes[i], at(i)).then(() => p.wait(ms));
await playWorld('lamps', {
  async 1(p) { for (const i of [0, 5]) await tap(p, i, 200); await p.wait(200); await shot(p, 1, 'greedy'); await p.wait(300); for (const i of [0, 1, 2, 3]) await tap(p, i, 120); },
  async 2(p) { for (const i of [1, 4, 6, 9]) await tap(p, i, 120); await p.wait(200); await shot(p, 2, 'nearly'); await tap(p, 10); await p.wait(1000); await shot(p, 2, 'dark'); await p.wait(900); for (const i of [0, 2, 3, 5]) await tap(p, i, 120); await p.wait(250); await shot(p, 2, 'nearly2'); await tap(p, 8, 1200); await shot(p, 2, 'again'); },
  async 3(p) { await tap(p, 0, 400); await shot(p, 3, 'woke'); await tap(p, 3, 100); await tap(p, 6, 500); await shot(p, 3, 'awake'); for (const i of [1, 4, 7]) await tap(p, i, 120); await p.wait(500); await shot(p, 3, 'asleep'); },
  async 4(p) { await tap(p, 5, 300); await tap(p, 0, 500); await shot(p, 4, 'mid'); await p.bell(); for (let i = 0; i < 13; i++) { await p.wait(900); await shot(p, 4, 'p' + (i < 10 ? '0' : '') + i); } },
  async 5(p) { const say = () => p.eval(() => document.getElementById('say').textContent), line = (a, b) => p.drag((q, S) => S.nodes[q[0]], (q, S) => S.nodes[q[1]], [a, b]), he = () => p.tap((_, S) => S.nodes.find(n => n.man)), free = () => p.until(() => !dot.g.stage.locked);
    await line(6, 5); await p.wait(400); await he(); await p.wait(700); await shot(p, 5, 'reach'); await free(); await shot(p, 5, 'lit1'); 
    const was = await p.eval(() => dot.g.stage.nodes.length); await p.drag((_, S) => S.nodes[5], (_, S) => { const a = S.nodes[8]; return { x: a.x + 14, y: a.y + 124 }; }); if (await p.eval(() => dot.g.stage.nodes.length) !== was + 1) throw Error('no new star'); // a tenth star, out of nowhere
    await line(2, 3); await p.bell(); await p.until(() => dot.g.stage.locked); if (!/watch|heard/.test(await say())) throw Error('no tease: ' + await say()); await free(); await shot(p, 5, 'lit2'); await line(7, 6); await line(10, 3); await he(); for (let i = 0; i < 12; i++) { await p.wait(900); await shot(p, 5, 'w' + (i < 10 ? '0' : '') + i); } },
  async 6(p) {
    const glass = () => p.tap(() => { const B = dot.world.level.box(); return { x: B.cx, y: B.cy }; }), rest = () => p.until(() => !dot.world.level.box().busy()), n = () => p.eval(() => dot.world.level.box().n());
    const wheel = async (turns, slow = 6) => { const q = await p.eval(() => { const D = dot.world.level.box().D, a = dot.g.pixel(D), b = dot.g.pixel({ x: D.x + D.r * .75, y: D.y }); return { x: a.x, y: a.y, r: b.x - a.x }; }), m = p.page.mouse, k = Math.ceil(Math.abs(turns) * 12); await m.move(q.x + q.r, q.y); await m.down(); for (let i = 1; i <= k; i++) { const a = turns * Math.PI * 2 * i / k; await m.move(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, { steps: 2 }); await p.wait(slow); } await p.wait(150); await m.up(); };
    for (const i of [4, 0, 2, 6, 8]) { await p.tap(i => dot.world.level.box().pane(i), i); if (i === 2) await shot(p, 6, '0-hand'); }
    await p.wait(700); await shot(p, 6, '1-three'); if (process.env.TOUCHES) { await wheel(.92); await p.wait(200); await glass(); return; } // as few as it takes
    await wheel(.45); await p.wait(200); await shot(p, 6, '2-turned'); await glass(); await rest(); await p.wait(500); await shot(p, 6, '3-more');
    await wheel(1.05); await p.wait(200); await shot(p, 6, '4-dark'); await glass(); await p.wait(550); await shot(p, 6, '5-ripple'); await rest(); await p.wait(250); await shot(p, 6, '6-blaze'); await p.won();
    await p.until(() => dot.world.level.box().shapes(), null, 9000); await p.tap(() => dot.world.level.box().icons[2]); await p.wait(200); await glass(); await rest(); await p.wait(400); await shot(p, 6, '7-arch'); await glass(); await rest(); await p.wait(300); await shot(p, 6, '8-again');
  },
});
