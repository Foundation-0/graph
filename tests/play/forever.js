import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`forever-${r}-${wide(p)}-${n}`);
const ready = p => p.until(() => !dot.world.level.st.busy);
// Pull along an arc round the middle of the shell: from room a to room b, in small steps.
const pull = async (p, a, b) => { const at = n => p.px(n => dot.world.level.spot(n), n), q = await at(a); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); for (let k = 1; k <= 12; k++) { const r = await at(a + (b - a) * k / 12); await p.page.mouse.move(r.x, r.y); await p.wait(20); } };
await playWorld('forever', {
  async 1(p) {
    await ready(p); await shot(p, 1, 'full'); await p.tap(() => dot.world.level.spot(3)); await p.wait(250); await shot(p, 1, 'taken'); await pull(p, 1, 1.6); await shot(p, 1, 'pull'); const q = await p.px(n => dot.world.level.spot(n), 2); await p.page.mouse.move(q.x, q.y); await p.page.mouse.up(); await p.wait(900); await shot(p, 1, 'one');
    await p.until(() => dot.world.level.st.step === 2 && !dot.world.level.st.busy); await shot(p, 1, 'queue'); await pull(p, 2, 3.5); await shot(p, 1, 'stretch'); const r = await p.px(n => dot.world.level.spot(n), 4); await p.page.mouse.move(r.x, r.y); await p.page.mouse.up(); await p.wait(800); await shot(p, 1, 'odd'); await p.wait(1700); await shot(p, 1, 'pour');
    await p.won(); await p.wait(1000); await shot(p, 1, 'won'); await p.wait(2500); await shot(p, 1, 'dive');
  },
  async 2(p) {
    await p.until(() => dot.world.level.st.mode === 'fork'); await p.wait(300); await shot(p, 2, 'fork'); await p.wait(900); await shot(p, 2, 'shut');
    for (let k = 0; k < 6; k++) { // first jump into the wrong one, once
      await p.until(k => dot.world.level.st.k === k && dot.world.level.st.mode === 'fork' && !dot.world.level.st.busy, k); if (k === 1) { const floor = p.until(() => dot.world.level.st.tried > 0); floor.catch(() => {}); await p.tap(() => dot.world.level.mid(dot.world.level.st.ways[1])); await p.wait(700); await shot(p, 2, 'fall'); await floor; await p.wait(200); await shot(p, 2, 'floor'); await p.until(() => dot.world.level.st.mode === 'fork' && !dot.world.level.st.busy); }
      await p.until(k => k === 5 || dot.world.level.sure(), k); if (k === 2 || k === 4) { await p.wait(200); await shot(p, 2, 'k' + k); } if (k === 5) { await p.wait(3500); await shot(p, 2, 'k5'); } await p.tap(() => dot.world.level.mid(dot.world.level.sure() ?? dot.world.level.st.ways[1])); if (k === 3) { await p.wait(500); await shot(p, 2, 'deep'); }
    } await p.won(); await p.wait(1500); await shot(p, 2, 'whole');
  },
  async 3(p) {
    await p.tap(() => dot.world.level.tip(3)); await p.wait(500); await shot(p, 3, 'walk'); await p.until(() => dot.world.level.st.tries === 1 && !dot.world.level.st.run);
    await p.drag((_, S, g) => ({ x: g.hw * .5, y: -g.hh * .2 }), (_, S, g) => ({ x: -g.hw * .6, y: -g.hh * .1 })); await p.wait(700); await shot(p, 3, 'pulled'); if (await p.eval(() => dot.world.level.st.z) < 5) throw Error('the fan would not turn');
    const n = await p.eval(() => Math.floor(dot.world.level.st.z) + 4); await p.tap(n => dot.world.level.tip(n), n); await p.wait(400); if (await p.eval(() => dot.world.level.st.run?.n) !== n) throw Error('wrong feather'); await p.until(() => dot.world.level.st.tries === 2 && !dot.world.level.st.run);
    await p.bell(); for (const [i, w] of [1600, 1900, 1300, 1200, 2400].entries()) { await p.wait(w); await shot(p, 3, 'p' + i); }
  },
  async 4(p) {
    const host = i => p.tap(i => dot.world.level.spot(i), i), wrong = await p.eval(() => { const L = dot.world.level; return L.HOST + (L.answer() === L.HOST ? 1 : 0); }); await host(wrong); await p.wait(200); await shot(p, 4, 'wrong'); await p.tap(() => { const L = dot.world.level; return L.spot(L.answer()); }); await p.wait(400); await shot(p, 4, 'found');
    await p.until(() => dot.world.level.st.step === 2 && !dot.world.level.st.busy); await shot(p, 4, 'none'); const c = await p.px(() => dot.world.level.coin()); await p.page.mouse.move(c.x, c.y); await p.page.mouse.down(); await p.wait(350); await shot(p, 4, 'toss'); await p.until(() => dot.world.level.st.found >= 0); await p.page.mouse.up(); await p.wait(500); await shot(p, 4, 'came');
    await p.until(() => dot.world.level.st.step === 3 && !dot.world.level.st.busy); for (const i of [1, 2, 4, 6, 6, 7]) await host(i); await p.wait(200); await shot(p, 4, 'wishes'); await p.page.mouse.move(c.x, c.y); await p.page.mouse.down(); await p.wait(1500); await shot(p, 4, 'pour'); await p.until(() => dot.world.level.st.found >= 0, null, 30000); await p.page.mouse.up(); await p.wait(700); await shot(p, 4, 'there');
  },
  async 5(p) {
    await p.wait(300); for (const [i, [s, x]] of [[0, 4], [1, 7], [0, 2], [1, 5]].entries()) { const free = await p.eval(([s, x]) => dot.world.level.who[s].filter(w => w.k < 0).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0].x, [s, x]); await p.tap(([s, x]) => dot.world.level.seat(s, x), [s, free]); await p.wait(120); await p.until(n => dot.world.level.st.picks === n && !dot.world.level.st.busy, i + 1); await shot(p, 5, 'pick' + i); }
    if (!await p.eval(() => dot.world.level.agree())) throw Error('these two are not partners'); await p.bell(); for (const [i, w] of [2500, 1700, 2600, 2400, 1600, 1300, 900, 1500].entries()) { await p.wait(w); await shot(p, 5, 'p' + i); }
    if (!await p.eval(() => dot.world.level.agree() && dot.world.level.st.pairs.length === 14)) throw Error('fourteen pairs should agree');
  },
  async 6(p) {
    const grow = (a, x, y) => p.drag((q, S) => S.nodes[q.a], (q, S, g) => ({ x: q.x * g.hw, y: q.y * g.hh }), { a, x, y }), link = (a, b) => p.drag((q, S) => S.nodes[q[0]], (q, S) => S.nodes[q[1]], [a, b]), scope = () => p.tap(() => { const q = dot.world.level.glass(); return { x: q.x + 14, y: q.y - 40 }; });
    await grow(0, .35, -.55); await grow(1, .5, .1); await grow(2, -.1, .35); await grow(3, -.5, -.1); await link(4, 0); await link(0, 2); await shot(p, 6, 'drawn'); await scope(); await p.wait(1000); await shot(p, 6, 'look'); await p.wait(1400); await shot(p, 6, 'there'); await p.until(() => dot.world.level.st.found.length > 14); await p.wait(1300); await shot(p, 6, 'everywhere');
    await p.until(() => dot.world.level.st.round === 1 && dot.world.level.st.phase === 'draw'); if (!await p.eval(() => dot.world.level.check())) throw Error('that is not what was drawn'); for (const [x, y] of [[-.6, -.5], [.5, -.6], [.6, .2]]) await grow(0, x, y); await shot(p, 6, 'second'); await scope(); await p.wait(2200); await shot(p, 6, 'too');
    await p.until(() => dot.world.level.st.found.some(e => e.names === 1), null, 30000); await p.wait(300); await shot(p, 6, 'game'); if (!await p.eval(() => dot.world.level.check())) throw Error('that is not this game'); await p.until(() => dot.world.level.st.phase === 'zoom'); for (let i = 0; i < 5; i++) { await p.wait(1100); await shot(p, 6, 'z' + i); } await p.won(); await p.wait(2500); await shot(p, 6, 'won');
  },
});
