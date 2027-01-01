import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, shot = (p, r, n) => p.shot(`duckling-${r}-${wide(p)}-${n}`), says = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re);
// Do what the pointing hand would show, once the animal stands still
const still = p => p.until(() => !dot.world.level.D.busy), follow = async p => { await still(p); await p.tap(() => { const [h] = dot.world.level.hint(), q = typeof h.from === 'function' ? h.from() : h.from; return { x: q.x, y: q.y }; }); };
await playWorld('duckling', {
  async 1(p) { // on the bread, which is not allowed; once for nothing; then behind it
    let said = says(p, 'that is for the duckling'); await p.tap((_, S) => S.nodes[1]); await said; said = says(p, 'no way is shorter|ate on the way'); await p.tap((_, S) => S.nodes[3]); await said; await shot(p, 1, 'run'); for (let k = 0; k < 6 && !await p.eval(() => dot.world.won); k++) { await follow(p); await p.wait(250); await shot(p, 1, `way${k}`); await still(p); }
  },
  async 2(p) { // the last way is cut and mended, then the shortcuts go
    await p.tap((_, S) => S.at(S.edges[0], .5)); await shot(p, 2, 'cut'); await p.tap((_, S) => S.at(S.edges[0], .5)); await says(p, 'again|another way'); for (let k = 0; k < 6 && !await p.eval(() => dot.g.stage.locked); k++) { await follow(p); await p.wait(300); } await shot(p, 2, 'long'); await p.wait(1400); await shot(p, 2, 'walk');
  },
  async 3(p) { for (let k = 0; k < 4; k++) { await p.tap(() => dot.world.level.hint()[0].from); await p.until(k => dot.world.level.st.turns > k, k); await still(p); } await shot(p, 3, 'run'); if (await p.eval(() => dot.world.level.st.top) !== 3) throw Error('it should have been three for a moment'); await p.bell(); for (let i = 0; i < 4; i++) { await p.wait(900); await shot(p, 3, `p${i}`); } },
});
