import assert from 'node:assert/strict';
import { playWorld } from './lib.js';
import * as M from '../../js/worlds/disguises-maths.js';
// Every mess of the quilt can be carried calm, one dot at a time, and never starts calm.
for (const [name, P] of Object.entries(M.PATTERNS)) { const goals = M.orders(P[0], P); let o = M.mess(P[0], P), n = 0; assert(M.calm(P[0], o, P) < 0 && !M.tidy(P[0], o), name); for (let c; (c = M.carry(o, goals)); n++) { o = o.filter(d => d !== c.dot); o.splice(c.to, 0, c.dot); assert.equal(M.carry(o, goals)?.left ?? 0, c.left - 1); } assert(n > 1 && M.calm(P[0], o, P) >= 0, name); }
const spot = k => `() => { const h = dot.world.level.hint()[0], p = h?.${k} ?? h?.from; return (globalThis.spot = (typeof p === 'function' ? p() : p) ?? globalThis.spot); }`; // or the last one, if the drag itself solved it
// Follow the ghost hand: whatever it suggests, do, until `stop`.
const follow = async (p, stop, max = 14) => { for (let i = 0; i < max && !await p.eval(stop); i++) { await p.drag(spot('from'), spot('to')); await p.wait(330); } };
const quiet = () => !dot.world.level.hint().length;
const only = process.env.SIZE, sizes = [[1280, 800], [390, 844]].filter(([x]) => !only || +only === x);
await playWorld('disguises', {
  async 1(p) {
    await follow(p, quiet); await p.shot('dis-1-fish'); await p.until(() => dot.world.level.hint().length > 0); await p.wait(400);
    // any fitting will do: put the two eyes in the other way round from what the hint wants
    await follow(p, quiet); await p.wait(700); await p.shot('dis-1-fox');
  },
  async 2(p) { await p.bell(); await p.wait(900); await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[2]); await p.wait(300); await p.shot('dis-2-mid'); await follow(p, quiet); await p.shot('dis-2-star'); await p.wait(1600); },
  async 3(p) {
    for (const k of [0, 1]) { await p.wait(500); await p.shot(`dis-3-${k}`); for (let i = 0; i < 12 && !await p.eval(quiet); i++) { await p.drag(spot('from'), spot('to')); await p.wait(500); } await p.wait(900); await p.shot(`dis-3-${k}-flat`); if (!k) await p.until(() => dot.g.stage.nodes.length > 8); }
  },
  async 4(p) {
    await p.shot('dis-4-start'); await p.tap(() => dot.world.level.hint()[0].from()); await p.wait(300); await p.shot('dis-4-first'); await p.wait(900);
    await p.tap((_, S) => S.nodes.find(n => n.cell && n.cell.a.i === 0 && n.cell.b.i === 2)); await p.wait(300); await p.shot('dis-4-wrong'); // a line too many: the hint takes it out again
    await follow(p, quiet); await p.wait(900); await p.shot('dis-4-house');
    for (const k of [0, 1, 2]) {
      await p.until(() => dot.g.stage.opts.move && dot.world.level.hint().length, null, 30000); await p.wait(300); await p.shot(`dis-4-${k}-mess`);
      if (!k) { // two gangs taking turns: tidy, and told so, but not the calmest
        for (let i = 1; i < 8; i++) { const m = await p.eval(i => { const S = dot.g.stage, N = S.nodes.filter(n => n.spine).sort((a, b) => a.y - b.y), mine = n => n === N[0] || S.linked(n.d.ring, N[0].d.ring), j = N.findIndex((n, j) => j >= i && mine(n) === (i % 2 === 0)); if (j === i) return false; globalThis.move = [N[j], { x: N[i].x, y: N[i].y }]; return true; }, i); if (m) { await p.drag(() => globalThis.move[0], () => globalThis.move[1]); await p.wait(400); } }
        await p.shot('dis-4-0-turns'); const said = await p.eval(() => document.getElementById('say').textContent); if (!said.startsWith('a pattern, too!')) throw Error('no word about the tidy quilt: ' + said);
      }
      if (k === 2 && await p.eval(() => innerWidth < 500)) for (let i = 0; i < 5 && await p.eval(() => dot.g.stage.opts.move); i++) { // the other calm quilt: one camp above, the other below
        await p.eval(() => { const S = dot.g.stage, N = S.nodes.filter(n => n.spine).sort((a, b) => a.y - b.y), side = N.map(n => S.linked(n.d.ring, N[0].d.ring)), to = side.indexOf(true), from = side.indexOf(false, to); globalThis.move = [N[from], { x: N[to].x, y: N[to].y }]; }); await p.drag(() => globalThis.move[0], () => globalThis.move[1]); await p.wait(300);
      } else await follow(p, quiet);
      await p.wait(1000); await p.shot(`dis-4-${k}-found`); await p.wait(900); await p.shot(`dis-4-${k}-play`);
    }
    await p.until(() => !dot.g.stage.nodes.length && dot.world.level.hint().length, null, 30000); await p.wait(1300); await p.shot('dis-4-big');
    for (let i = 0; i < 12 && !await p.eval(quiet); i++) { await p.drag(spot('from'), spot('to')); if (i === 1) await p.shot('dis-4-ironing'); } await p.won(); await p.wait(1900); await p.shot('dis-4-mask');
  },
  async 5(p) {
    for (const k of [0, 1, 2]) {
      const n = await p.eval(() => dot.g.stage.nodes.length); await p.wait(500); await p.shot(`dis-5-${k}`);
      const bad = await p.eval(() => { const h = dot.world.level.hint()[0].from.w; return h.i; });
      if (!k) { await p.tap((i, S) => S.nodes.find(n => n.w.i !== i), bad); await p.wait(900); await p.shot('dis-5-wrong'); await p.wait(1200); }
      await p.until(() => dot.world.level.hint().length, null, 40000); // it has stopped talking
      await p.tap((i, S) => S.nodes.find(n => n.w.i === i), bad); await p.wait(1250); await p.shot(`dis-5-${k}-same`); await p.wait(800); await p.shot(`dis-5-${k}-odd`); await p.wait(1000); await p.shot(`dis-5-${k}-tell`);
      if (k < 2) await p.until(n => dot.g.stage.nodes.length !== n && dot.world.level.hint().length, n, 40000);
    }
  },
  async 6(p) { await follow(p, () => dot.g.stage.nodes.every(n => n.seat != null) && dot.g.stage.edges.filter(e => e.lit).length === 7); await p.shot('dis-6-seven'); await p.bell(); await p.wait(1700); await p.shot('dis-6-p1'); await p.wait(1700); await p.shot('dis-6-p2'); await p.wait(1700); await p.shot('dis-6-p3'); await p.wait(1700); await p.shot('dis-6-p4'); await p.wait(1900); await p.shot('dis-6-p5'); },
}, { sizes });
