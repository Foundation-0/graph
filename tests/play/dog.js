import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`dog-${r}-${wide(p)}-${n}`), says = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re), won = p => p.eval(() => dot.world.won);
const follow = async p => { await p.until(() => dot.world.won || !dot.g.stage.locked && dot.world.level.hint().length); if (await won(p)) return; const to = await p.eval(() => !!dot.world.level.hint()[0].to), at = k => `() => { const q = dot.world.level.hint()[0].${k}; return typeof q === 'function' ? q() : { x: q.x, y: q.y }; }`; to ? await p.drag(at('from'), at('to')) : await p.tap(at('from')); await p.wait(140); };
await playWorld('dog', {
  async 1(p) { for (let k = 0; k < 5; k++) await follow(p); await p.until(() => dot.world.level.st.got.length === 5); await shot(p, 1, 'five'); const said = says(p, 'nothing else can go'); await p.tap((_, S) => S.at(S.edges.find(e => !e.alpha), .5)); await said; await p.bell(); await p.wait(2600); await shot(p, 1, 'proof'); },
  async 2(p) { // round the tree first, which does not help
    for (const i of [1, 2, 3, 4, 5, 6]) { await p.tap((i, S) => S.nodes[i], i); await p.until(i => dot.world.level.D.at.i === i, i); } const said = says(p, 'went round the tree'); await p.tap((_, S) => S.nodes[9]); await said; await shot(p, 2, 'round'); for (let k = 0; k < 40 && !await won(p); k++) await follow(p); await shot(p, 2, 'end');
  },
  async 3(p) { let said = says(p, 'throw one first'); await p.tap((_, S) => S.at(S.edges[0], .5)); await said; for (let k = 0; k < 12 && !await won(p); k++) { await follow(p); if (k === 0) { await p.wait(300); await shot(p, 3, 'loop'); said = says(p, 'first it takes one'); await p.drag((_, S) => S.nodes[4], (_, S) => S.nodes[6]); await said; } } await shot(p, 3, 'end'); },
});
