import { playWorld } from './lib.js';
const wide = p => p.page.viewportSize().width, says = (p, re) => p.until(s => new RegExp(s).test(document.getElementById('say').textContent), re);
await playWorld('seeds', {
  async 1(p) { // each number by what the hand shows; then every width of seven, and the bell. Crying wolf first
    await p.bell(); await says(p, 'it can be done'); const follow = async () => { const [a, b] = await p.eval(() => { const [h] = dot.world.level.hint(); return [h.from, h.to]; }); await p.drag(`() => (${JSON.stringify(a)})`, `() => (${JSON.stringify(b)})`); };
    for (const n of [8, 9, 10]) { await p.until(n => dot.g.stage.nodes.length === n && dot.world.level.hint().length, n); await p.wait(200); const told = says(p, 'no one left over'); await follow(); await told; } await p.until(() => dot.g.stage.nodes.length === 7 && dot.world.level.hint().length); await p.shot(`seeds-1-${wide(p)}-seven`);
    const all = says(p, 'every width there is'); while (await p.eval(() => dot.world.level.hint().length)) await follow(); await all; await p.bell(); for (let i = 0; i < 3; i++) { await p.wait(1500); await p.shot(`seeds-1-${wide(p)}-p${i}`); } },
  async 2(p) { // two small rings, one of them opened again, then the long line; then the bell
    const hold = (a, b) => p.drag(([a], S) => S.nodes[a], ([, b], S) => S.nodes[b], [a, b]); let said = says(p, 'that is a ring'); await hold(0, 1); await hold(1, 2); await hold(2, 0); await said; await p.shot(`seeds-2-${wide(p)}-ring`);
    said = says(p, 'taken already'); await hold(0, 4); await said; await p.tap((_, S) => S.at(S.edges[2], .5)); for (const [a, b] of [[2, 3], [3, 4], [4, 5], [5, 6]]) await hold(a, b); said = says(p, 'only rings'); await hold(6, 0); await said; await p.shot(`seeds-2-${wide(p)}-all`); await p.bell(); for (let i = 0; i < 4; i++) { await p.wait(1700); await p.shot(`seeds-2-${wide(p)}-p${i}`); } },
});
