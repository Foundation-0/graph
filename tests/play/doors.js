import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`doors-${r}-${wide(p)}-${n}`);
const idle = p => p.until(() => dot.world.level.idle?.() ?? true);
// Do what the hand says, once.
const follow = async p => { const h = await p.eval(() => { const h = dot.world.level.hint(); if (!h?.length) return null; const q = x => { const p = typeof x === 'function' ? x() : x; return { x: p.x, y: p.y }; }; return { a: q(h[0].from), b: h[0].to && q(h[0].to) }; }); if (!h) return false; if (h.b) await p.drag(h => h.a, h => h.b, h, 10); else await p.tap(h => h.a, h); return true; };
await playWorld('doors', {
  async 1(p) {
    const go = async k => { await p.tap((k, S) => S.nodes[k], k); await p.wait(700); await idle(p); await p.wait(80); };
    await go(0); await shot(p, 1, 'eaten'); for (const k of [1, 3, 0, 1]) await go(k); await shot(p, 1, 'mid'); while (!await p.eval(() => dot.world.won)) { await follow(p); await p.wait(300); await idle(p); } await p.wait(4500); await shot(p, 1, 'map');
  },
  async 2(p) {
    let k = 0; while (!await p.eval(() => dot.world.won)) { await p.until(() => dot.world.won || dot.world.level.idle()); if (await p.eval(() => dot.world.won)) break; const i = await p.eval(() => dot.world.level.hint()[0].to.i); await p.tap((i, S) => S.nodes[i], i); await p.wait(120); await p.until(() => dot.world.won || !dot.g.stage.walker.leg); await p.wait(60); k++; if (k === 4) await shot(p, 2, 'cube'); if (k === 7) { await p.wait(700); await shot(p, 2, 'open'); await p.wait(1500); await shot(p, 2, 'turn'); await p.wait(700); await shot(p, 2, 'turn2'); } if (k === 12) await shot(p, 2, 'four'); }
    await p.wait(1700); await shot(p, 2, 'after');
  },
  async 3(p) {
    for (let k = 0; k < 7; k++) { await follow(p); await p.wait(400); if (k === 3) await shot(p, 3, 'three'); } await p.wait(1700); await shot(p, 3, 'map'); await p.wait(2300); await shot(p, 3, 'five'); await p.until(() => dot.world.level.idle() && dot.world.level.st.ride); await p.wait(300); await shot(p, 3, 'seven');
    await follow(p); await p.wait(1300); await shot(p, 3, 'ride'); await p.won(); await p.wait(4200); await shot(p, 3, 'deep');
  },
  async 4(p) {
    for (let k = 0; k < +(process.env.SLIDES ?? 9); k++) { const h = await p.eval(() => dot.world.level.hint()[0]); if (!h.to) break; await p.drag(h => h.from, h => h.to, h, 6); await p.wait(160); } await shot(p, 4, 'mid'); await p.bell(); for (let i = 0; i < 12; i++) { await p.wait(1000); await shot(p, 4, 'p' + i); }
  },
  async 5(p) {
    const turn = async () => { const h = await p.eval(() => { const h = dot.world.level.hint()[0], q = x => typeof x === 'function' ? x() : x; return h && { a: q(h.from), b: q(h.to) }; }); if (h) await p.drag(h => h.a, h => h.b, h, 8); await p.wait(130); };
    if (await p.eval(() => dot.world.level.key('Tab'))) throw Error('Tab belongs to the buttons');
    await turn(); await turn(); await p.wait(1700); await shot(p, 5, 'lost'); await p.until(() => dot.world.level.st.phase === 'home'); await p.wait(400); await shot(p, 5, 'rim');
    for (let k = 0; k < 40 && await p.eval(() => dot.world.level.st.phase) === 'home'; k++) { await p.until(() => dot.world.level.idle() || dot.world.level.st.phase !== 'home'); await turn(); if (k === 7) await shot(p, 5, 'way'); }
    await p.wait(900); await shot(p, 5, 'home'); await p.wait(3400); await shot(p, 5, 'cube'); await p.wait(1200); for (let i = 0; i < 4; i++) { await p.wait(450); await shot(p, 5, 'out' + i); } await p.wait(900); await shot(p, 5, 'orb'); await p.wait(1000); await shot(p, 5, 'rings'); await p.until(() => dot.world.level.st.phase === 'walk'); await p.wait(400); await shot(p, 5, 'edge'); await follow(p); await p.wait(300); await shot(p, 5, 'in'); await p.won(); await p.wait(1500); await shot(p, 5, 'end');
  },
});
