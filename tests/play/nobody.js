import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, free = p => p.until(() => !dot.g.stage.locked, null, 40000);
await playWorld('nobody', {
  async 1(p) {
    await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[2]); await p.drag((_, S) => S.nodes[2], (_, S) => S.nodes[1]); await p.drag((_, S) => S.nodes[1], (_, S) => S.nodes[0]); await p.shot(`nobody-1-${wide(p)}-three`); if (await p.eval(() => dot.g.stage.edges.length) !== 2) throw Error('a loop of three was let in');
    for (const [a, b] of [[1, 3], [3, 4], [4, 0]]) await p.drag((i, S) => S.nodes[i[0]], (i, S) => S.nodes[i[1]], [a, b]); await p.wait(2200); await p.shot(`nobody-1-${wide(p)}-five`); await p.wait(500); await p.until(() => dot.g.stage.nodes.length === 10, null, 30000); await free(p); await p.shot(`nobody-1-${wide(p)}-ten`);
    await p.drag((_, S) => S.nodes[4], (_, S) => S.nodes[5]); await p.shot(`nobody-1-${wide(p)}-no`);
    for (let k = 0; k < 12 && !await p.eval(() => dot.world.won); k++) { const h = await p.eval(() => { const [h] = dot.world.level.hint(); return [h.from.i, h.to.i]; }); await p.drag((i, S) => S.nodes[i[0]], (i, S) => S.nodes[i[1]], h); if (k === 3) await p.shot(`nobody-1-${wide(p)}-mid`); }
    await p.won(); await p.wait(2400);
  },
  async 2(p) {
    await p.tap((_, S) => S.nodes[5]); await p.wait(1200); await p.tap((_, S) => S.nodes[5]); await p.wait(100); await p.shot(`nobody-2-${wide(p)}-clash`);
    for (const h of [1, 2, 2, 3, 3, 3]) await p.tap((h, S) => S.nodes[h], h); await p.wait(300); await p.shot(`nobody-2-${wide(p)}-turning`);
    await p.drag((_, S) => ({ x: S.nodes[4].x + 40, y: S.nodes[4].y }), (_, S) => ({ x: S.nodes[4].x + 12, y: S.nodes[4].y - 38 }), null, 9); await p.wait(400); await p.shot(`nobody-2-${wide(p)}-turned`);
    for (let k = 0; k < 4; k++) { await p.until(() => !dot.world.level.busy?.()); await p.wait(400); await p.tap((_, S) => S.nodes[5]); await p.wait(1500); await p.shot(`nobody-2-${wide(p)}-star${k}`); }
    await p.won(); await p.wait(600); await p.shot(`nobody-2-${wide(p)}-lit`); await p.wait(2600); await p.shot(`nobody-2-${wide(p)}-seven`); await p.eval(() => { dot.g.stage.t0 = 1; });
  },
  async 3(p) {
    for (const [u, v] of [[.1, .5], [.5, .45], [.3, .2]]) await p.tap(([u, v], S, g) => ({ x: g.hw * u, y: g.hh * v }), [u, v]); await p.drag((_, S) => S.nodes[0], (_, S) => S.nodes[1]); await p.drag((_, S) => S.nodes[1], (_, S) => S.nodes[2]); if (await p.eval(() => dot.g.stage.edges.length) !== 2) throw Error('no lines'); await p.shot(`nobody-3-${wide(p)}-some`); await p.wait(1300); await p.shot(`nobody-3-${wide(p)}-light`);
    await p.bell(); await p.wait(2400); await p.shot(`nobody-3-${wide(p)}-dark`); await p.wait(2700); await p.shot(`nobody-3-${wide(p)}-said`); if (await p.eval(() => dot.g.save.bells.length)) throw Error('a bell nobody can ring was counted'); await p.won(); await p.wait(500);
  },
  async 4(p) {
    const press = k => p.tap(k => dot.world.level.spots()[k], k);
    if (process.env.HANDS !== '2') for (const k of ['0', '0', '0', 'Enter', 'ArrowUp', 'Enter']) await p.page.keyboard.press(k); /* for two, arrows and enter are somebody's hand */ if (process.env.HANDS !== '2' && !await p.eval(() => /home already/.test(document.getElementById('say').textContent))) throw Error('noughts jam the dial'); await p.page.keyboard.press('7');
    await press('go'); await p.wait(900); await p.shot(`nobody-4-${wide(p)}-seven`); await p.until(() => dot.world.level.idle()); await press('die'); await press('go'); await p.wait(1500); await p.shot(`nobody-4-${wide(p)}-die`); await p.until(() => dot.world.level.idle());
    for (const k of '27') await p.page.keyboard.press(k); await p.shot(`nobody-4-${wide(p)}-27`); await press('go'); await p.wait(1800); await p.shot(`nobody-4-${wide(p)}-up`); await p.until(() => dot.world.level.idle()); await p.wait(2600); await p.shot(`nobody-4-${wide(p)}-bloom`); await p.won(); await p.wait(600);
    await press('die'); await p.wait(400); await p.shot(`nobody-4-${wide(p)}-big`); await press('go'); await p.wait(2000); await p.shot(`nobody-4-${wide(p)}-far`); await p.until(() => dot.world.level.idle()); await p.wait(400);
  },
  async 5(p) {
    for (let k = 0; k < 9 && await p.eval(() => dot.g.stage.nodes.length === 7 && !dot.g.stage.locked); k++) { const h = await p.eval(() => { const [h] = dot.world.level.hint(); return [h.from.i, h.to.i]; }); await p.drag((i, S) => S.nodes[i[0]], (i, S) => ({ x: S.nodes[i[1]].hx, y: S.nodes[i[1]].hy }), h); await p.wait(400); if (!k) await p.shot(`nobody-5-${wide(p)}-swap`); }
    await p.shot(`nobody-5-${wide(p)}-one`); await p.until(() => dot.g.stage.nodes.length === 1 && !dot.g.stage.locked, null, 20000); await p.shot(`nobody-5-${wide(p)}-empty`);
    for (let k = 0; k < 7; k++) { const h = await p.eval(() => { const [h] = dot.world.level.hint(); return { i: dot.g.stage.nodes.indexOf(h.from), x: h.to.x, y: h.to.y }; }); await p.drag((h, S) => S.nodes[h.i], h => h, h); await p.wait(250); } await p.wait(400); await p.shot(`nobody-5-${wide(p)}-tree`); await p.won();
    for (let k = 0; k < 6; k++) { const h = await p.eval(() => { const [h] = dot.world.level.hint(); return h && { i: dot.g.stage.nodes.indexOf(h.from), x: h.to.x, y: h.to.y }; }); if (h) await p.drag((h, S) => S.nodes[h.i], h => h, h); await p.wait(250); if (await p.eval(async () => { const S = dot.g.stage, M = await import('/js/deep/nobody-maths.js'); return !M.graceful(S.edges.map(e => [e.a.i, e.b.i]), S.nodes.map(n => n.num)); })) throw Error('not graceful'); }
    await p.wait(400); await p.shot(`nobody-5-${wide(p)}-full`);
  },
  async 6(p) {
    await p.until(() => !dot.g.stage.locked); await p.wait(300); await p.shot(`nobody-6-${wide(p)}-alone`); for (let k = 0; k < 4; k++) { await p.drag(() => dot.world.level.hint()[0].from, () => dot.world.level.hint()[0].to); await p.wait(350); } await p.wait(300); await p.shot(`nobody-6-${wide(p)}-asked`); await p.wait(1700); await p.shot(`nobody-6-${wide(p)}-good`); await p.won(30000);
  },
});
