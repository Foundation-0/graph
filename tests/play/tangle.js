import { playWorld } from './lib.js';
// Rooms 1 and 2: let the game's own hint choose a move, make it with the pointer, repeat.
const pull = async (p, max = 60) => { for (let i = 0; i < max; i++) { if (await p.eval(() => dot.world.won || dot.g.stage.locked)) break; const h = await p.eval(() => { const h = dot.world.level.hint()?.[0]; dot.H = h && { i: dot.g.stage.nodes.indexOf(h.from), to: { x: h.to.x, y: h.to.y } }; return dot.H ?? null; }); if (!h) { await p.wait(200); continue; } await p.drag((_, S) => S.nodes[dot.H.i], () => dot.H.to, null, 5); await p.wait(120); } };
// Rooms 4 and 7: draw along a path with the real pointer.
const draw = async (p, pts) => { const q = await p.eval(P => P.map(x => dot.g.pixel(x)), pts); await p.page.mouse.move(q[0].x, q[0].y); await p.page.mouse.down(); for (const s of q.slice(1)) await p.page.mouse.move(s.x, s.y); await p.wait(30); await p.page.mouse.up(); await p.wait(60); };
await playWorld('tangle', {
  async 1(p) { await p.drag((_, S) => S.nodes[0], (_, S, g) => g.place(-.05, .2)); await p.wait(500); await p.wait(700); await p.shot(`tangle-1-paw-${p.page.viewportSize().width}`); await p.until(() => dot.g.stage.nodes.length === 8 && !dot.g.stage.locked); await p.shot(`tangle-1-mid-${p.page.viewportSize().width}`); await pull(p); },
  async 2(p) { for (let i = 0; i < 6; i++) await pull(p, 1); await p.shot(`tangle-2-mid-${p.page.viewportSize().width}`); await pull(p); },
  async 3(p) {
    const W = p.page.viewportSize().width; await p.shot(`tangle-3-start-${W}`); for (let i = 0; i < 11; i++) { const h = await p.eval(() => { const h = dot.world.level.next(); dot.H = h && { a: { x: h.from.x, y: h.from.y }, b: { x: h.to.x, y: h.to.y } }; return !!h; }); if (!h) break; await p.drag(() => dot.H.a, () => dot.H.b, null, 5); await p.wait(120); const v = await p.eval(() => dot.world.level.sum()); if (v !== 2) throw Error('the 2 moved: ' + v); }
    await p.wait(300); await p.shot(`tangle-3-mid-${W}`); await p.tap((_, S) => S.at(S.edges[0], .5)); await p.wait(500); if (await p.eval(() => dot.world.level.sum()) !== 2) throw Error('cutting moved the 2'); await p.bell(); await p.wait(3200); await p.shot(`tangle-3-proof1-${W}`); await p.wait(2200); await p.shot(`tangle-3-proof2-${W}`);
  },
  async 4(p) {
    const W = p.page.viewportSize().width, go = async () => { const pts = await p.eval(() => { const L = dot.world.level.loom, r = L.missing().map(m => L.route(...m)).filter(Boolean).sort((a, b) => a.len - b.len)[0]; if (!r) return null; L.relax(r); return L.whole(r).map(dot.world.level.to); }); if (!pts) return false; await draw(p, pts); return true; };
    for (let i = 0; i < 8; i++) { if (!await go()) break; const n = await p.eval(() => dot.world.level.loom.lines.length); if (n !== i + 1) throw Error(`path ${i + 1} was not taken: ${n}`); if (i === 4) await p.shot(`tangle-4-mid-${W}`); }
    if (await p.eval(() => dot.world.level.loom.lines.length) !== 8) throw Error('expected 8'); if (await go()) throw Error('a ninth way?!');
    const [a, b] = await p.eval(() => { const [a, b] = dot.world.level.loom.missing()[0]; return [{ x: a.x, y: a.y }, { x: b.x, y: b.y }]; }); await draw(p, [a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, b]); if (await p.eval(() => dot.world.level.loom.lines.length) !== 8) throw Error('crossed!'); await p.shot(`tangle-4-fight-${W}`);
    await p.bell(); for (let i = 0; i < 6; i++) { await p.wait(1350); await p.shot(`tangle-4-proof${i}-${W}`); }
  },
  async 5(p) {
    const W = p.page.viewportSize().width; await p.until(() => dot.g.stage.nodes.length === 4 && !dot.g.stage.locked); await p.shot(`tangle-5-four-${W}`); await pull(p, 12); await p.wait(700); await p.shot(`tangle-5-flat-${W}`);
    await p.until(() => dot.g.stage.nodes.length === 5 && !dot.g.stage.locked); await p.wait(300); await p.shot(`tangle-5-fifth-${W}`); for (let i = 0; i < 9; i++) { const h = await p.eval(() => { const h = dot.world.level.hint()[0]; dot.H = h.to && { i: dot.g.stage.nodes.indexOf(h.from), to: { x: h.to.x, y: h.to.y } }; return dot.H ?? null; }); if (!h) break; await p.drag((_, S) => S.nodes[dot.H.i], () => dot.H.to, null, 5); await p.wait(150); }
    if (await p.eval(() => dot.world.level.knots()) !== 1) throw Error('expected the one last knot'); await p.shot(`tangle-5-one-${W}`);
    for (let i = 0; i < 8; i++) { await p.drag((i, S) => S.nodes[i % 5], (i, S, g) => g.place(Math.cos(i * 2.4) * .8, Math.sin(i * 2.4) * .8), i, 12); await p.wait(100); const n = await p.eval(() => dot.world.level.knots()); if (n % 2 === 0) throw Error('an even number of knots: ' + n); if (i === 4) await p.shot(`tangle-5-jump-${W}`); }
    await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(1000); await p.shot(`tangle-5-proof${i}-${W}`); }
  },
  // Squeeze and snip at random with the real pointer, then find the other one with the hint, then poke the shower.
  async 6(p) {
    const W = p.page.viewportSize().width, st = () => p.eval(() => dot.world.level.state()), free = () => p.until(() => !dot.world.level.state().busy, null, 30000); await free(); await p.wait(150); let shots = 0;
    for (let i = 0; i < 40; i++) {
      await free(); const s = await st(); if (s.mode !== 'squeeze') break; if (s.found[0] !== s.found[1] && i && !shots) { shots = 1; await p.shot(`tangle-6-second-${W}`); }
      const h = await p.eval(s => { const S = dot.g.stage, L = dot.world.level, h = L.hint()[0]; if (s.want === null) { const k = S.edges.findIndex(e => !e.iron), i = (s.ops * 7 + 3) % S.edges.length; dot.H = S.at(S.edges[S.edges[i].iron ? k : i], .42); return { cut: s.ops % 3 === 1 && L.legal(i, 1), i }; } if (h.to) { dot.H = h; return { drag: true }; } const q = h.from(); dot.H = { x: q.x, y: q.y }; return {}; }, s); if (h.drag) await p.drag(() => dot.H.from, () => dot.H.to); else
      if (h.cut) await p.drag((i, S) => { const e = S.edges[i], q = S.at(e, .4), l = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y); dot.Q = { x: q.x + (e.b.y - e.a.y) / l * 13, y: q.y - (e.b.x - e.a.x) / l * 13 }; return dot.Q; }, (i, S) => { const e = S.edges[i]; return e ? { x: dot.Q.x - (e.b.y - e.a.y) / Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) * 26, y: dot.Q.y + (e.b.x - e.a.x) / Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) * 26 } : dot.Q; }, h.i, 4); else await p.tap(() => dot.H);
      await p.wait(140); if (s.want === null || s.ops === 2) await p.shot(`tangle-6-${s.want === null ? 'a' : 'b'}${i}-${W}`); await p.wait(300); if ((await st()).busy) for (let k = 0; k < 4; k++) { await p.wait(480); await p.shot(`tangle-6-end${s.found[0] || s.found[1] ? 'b' : 'a'}${k}-${W}`); }
    }
    await free(); await p.shot(`tangle-6-shower-${W}`); const [a, b] = (await st()).found; if (!a || !b) throw Error('two culprits expected');
    for (let i = 0; i < 40; i++) { const q = await p.eval(() => dot.world.level.heaps()[0] ?? null); if (!q) { if (!(await st()).left) break; await p.wait(100); continue; } await p.tap(q => q, q); if (i === 5) await p.shot(`tangle-6-poke-${W}`); } await p.wait(900); await p.shot(`tangle-6-count-${W}`); await p.wait(1600); await p.shot(`tangle-6-third-${W}`);
  },
  async 7(p) {
    const W = p.page.viewportSize().width; for (let i = 0; i < 4; i++) { await p.wait(500); await p.shot(`tangle-7-intro${i}-${W}`); } await p.until(() => !dot.g.stage.locked);
    for (let i = 0; i < 9; i++) {
      const q = await p.eval(() => { const L = dot.world.level.loom; for (let s = 1; s < 60; s++) { const r = L.plan({ ms: 60, seed: s }); if (r) { L.relax(r[0]); return L.whole(r[0]); } } return null; }); if (!q) throw Error('no plan left at ' + i);
      // hand over at the edge: let go outside, pick the ball up on the other side
      let part = [], off = { x: 0, y: 0 }; const out = v => { const z = v; return z < -.02 || z > 1.02; }, scr = s => p.eval(([s, o]) => s.map(q => { const Z = dot.world.level.geo(); return { x: Z.x + (q.x - o.x - .5) * Z.L, y: Z.y + (q.y - o.y - .5) * Z.L }; }), [s, off]);
      for (const z of q) { part.push(z); if (out(z.x - off.x) || out(z.y - off.y)) { await draw(p, await scr(part)); off = { x: Math.floor(z.x), y: Math.floor(z.y) }; part = [z]; } } await draw(p, await scr(part));
      const n = await p.eval(() => dot.world.level.loom.lines.length); if (n !== i + 1) throw Error(`path ${i + 1} was not taken: ${n}`); if (i === 4) await p.shot(`tangle-7-mid-${W}`);
    }
    await p.wait(1100); await p.shot(`tangle-7-rooms-${W}`); await p.wait(1500); await p.shot(`tangle-7-roll-${W}`); await p.wait(1700); await p.shot(`tangle-7-dough-${W}`); await p.wait(1700); await p.shot(`tangle-7-count-${W}`);
  },
});
