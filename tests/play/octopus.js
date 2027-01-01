import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`octopus-${r}-${wide(p)}-${n}`), says = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re), won = p => p.eval(() => dot.world.won);
const follow = async p => { await p.until(() => dot.world.won || !dot.g.stage.locked && dot.world.level.hint().length); if (await won(p)) return; const to = await p.eval(() => !!dot.world.level.hint()[0].to), at = k => `() => { const q = dot.world.level.hint()[0].${k}; return typeof q === 'function' ? q() : { x: q.x, y: q.y }; }`; to ? await p.drag(at('from'), at('to')) : await p.tap(at('from')); await p.wait(140); };
await playWorld('octopus', {
  async 1(p) { // a chain of eight first
    const said = says(p, 'it is eight steps'); for (const [a, b] of [[0, 1], [1, 2], [2, 5], [5, 4], [4, 3], [3, 6], [6, 8], [8, 7]]) await p.drag((i, S) => S.nodes[i[0]], (i, S) => S.nodes[i[1]], [a, b]); await said; await shot(p, 1, 'chain'); for (let k = 0; k < 24 && await p.eval(() => !dot.g.stage.locked); k++) await follow(p); await p.until(() => dot.world.won); await shot(p, 1, 'end');
  },
  async 2(p) { // the busiest dot first
    await p.tap((_, S) => S.nodes[3]); await p.tap((_, S) => S.nodes[7]); await p.wait(300); await shot(p, 2, 'busy'); for (let k = 0; k < 16 && !await won(p); k++) { await follow(p); if (await p.eval(() => dot.world.level.st.k === 1 && dot.g.stage.locked)) { await p.wait(200); await shot(p, 2, 'three'); await p.until(() => dot.world.won); } } },
  async 3(p) { await p.tap((_, S) => S.nodes[0]); const said = says(p, 'two are pulling'); await p.tap((_, S) => S.nodes[2]); await said; await shot(p, 3, 'twice'); for (let k = 0; k < 16 && await p.eval(() => dot.world.level.st.k < 2); k++) { await follow(p); if (await p.eval(() => dot.g.stage.locked)) { await shot(p, 3, `board${await p.eval(() => dot.world.level.st.k)}`); await p.until(() => !dot.g.stage.locked); } } await p.bell(); await p.wait(2200); await shot(p, 3, 'proof'); },
});
