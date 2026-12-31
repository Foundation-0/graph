import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, still = p => p.until(() => !dot.g.scene.level.hint || dot.world.won || dot.world.level.hint().length > 0);
const pull = async (p, a, b) => { await p.drag(([a], S) => S.nodes.filter(n => !n.label)[a], ([, b], S) => S.nodes.filter(n => !n.label)[b], [a, b]); await still(p); };
await playWorld('stars', {
  async 1(p) { await pull(p, 0, 2); await p.shot(`stars-1-${wide(p)}-one`); const said = p.until(() => /backwards/.test(document.getElementById('say').textContent)); await pull(p, 3, 1); await said; await pull(p, 0, 3); await pull(p, 5, 6); },
  async 2(p) { // the wrong ring first: six falls to pieces. Then all of five, seven and eleven
    await pull(p, 0, 2); await p.until(() => /two pieces/.test(document.getElementById('say').textContent)); const row = n => p.tap((n, S) => S.nodes.find(q => q.label === n), n); await row(12); await p.wait(300); await pull(p, 0, 4); await p.shot(`stars-2-${wide(p)}-twelve`);
    for (const n of [5, 7, 11]) { await row(n); await p.wait(350); for (let k = 2; k <= n / 2; k++) await pull(p, 1, 1 + k); } },
  async 3(p) { // a star that will not come apart, then three that do: one pulled, one only tapped
    await pull(p, 0, 5); await p.shot(`stars-3-${wide(p)}-whole`); const rows = async (k, tap) => { await pull(p, 0, k); const a = (_, S) => S.nodes[1]; if (tap) await p.tap(a); else await p.drag(a, (_, S, g) => g.tall ? { x: 0, y: 200 } : { x: g.hw * .5, y: 0 }); };
    await rows(3); await p.wait(1100); await p.shot(`stars-3-${wide(p)}-rows`); await still(p); await rows(4, true); await still(p); await rows(2); },
});
