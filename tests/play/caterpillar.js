import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`caterpillar-${r}-${wide(p)}-${n}`), says = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re), won = p => p.eval(() => dot.world.won);
const follow = async p => { await p.until(() => !dot.g.stage.locked && dot.world.level.hint().length); await p.tap(() => { const q = dot.world.level.hint()[0].from; return { x: q.x, y: q.y }; }); await p.wait(120); };
await playWorld('caterpillar', {
  async 1(p) { // too far, on itself, once by pulling, the rest by tapping
    let said = says(p, 'too far'); await p.tap((_, S) => S.nodes[14]); await said; said = says(p, 'never lies on itself'); await p.tap((_, S) => S.nodes[5]); await said; await shot(p, 1, 'no');
    await p.drag((_, S) => S.nodes[10], (_, S) => S.nodes[11]); if (await p.eval(() => dot.world.level.W.head) !== 11) throw Error('it does not follow its head'); await p.wait(300); await p.drag((_, S) => S.nodes[5], (_, S) => S.nodes[0]); if (await p.eval(() => dot.world.level.W.head) !== 0) throw Error('the other end can lead as well');
    for (let k = 0; k < 30 && !await won(p); k++) { await follow(p); if (k === 5) await shot(p, 1, 'mid'); } await shot(p, 1, 'end');
  },
  async 2(p) { for (let k = 0; k < 12 && !await p.eval(() => dot.world.level.st.ring); k++) { await follow(p); if (k === 1) await shot(p, 2, 'mid'); } await p.wait(700); await shot(p, 2, 'ring'); },
  async 3(p) { // badly first, then well, then well again, then nowhere
    await p.tap((_, S) => S.nodes[0]); let said = says(p, 'out of reach'); await p.tap((_, S) => S.nodes[4]); await said; await shot(p, 3, 'bad'); said = says(p, 'there is a place'); await p.bell(); await said; for (let k = 0; k < 2; k++) { await p.until(k => dot.world.level.st.k === k && !dot.g.stage.locked, k); said = p.until(k => dot.world.level.st.k === k, k + 1); await follow(p); await follow(p); await p.wait(300); await shot(p, 3, `bed${k}`); await said; }
    said = says(p, 'out of reach'); await p.tap((_, S) => S.nodes[2]); await p.tap((_, S) => S.nodes[4]); await said; await shot(p, 3, 'three'); await p.bell(); await p.wait(1500); await shot(p, 3, 'proof');
  },
});
