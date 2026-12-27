import { playWorld } from './lib.js';
// Follow the game's own ghost hand until stop() is true. If the hints are wrong, this fails.
const follow = async (p, { max = 60, gap = 350, stop = () => dot.world.won, mid } = {}) => {
  for (let i = 0; i < max; i++) {
    if (await p.eval(stop)) return; const h = await p.eval(() => { const q = x => typeof x === 'function' ? x() : x, s = dot.world.level.hint?.()?.[0]; if (!s) return null; const a = q(s.from), b = s.to && q(s.to); return { a: dot.g.pixel(a), b: b && dot.g.pixel(b) }; });
    if (!h) { await p.wait(200); continue; }
    await p.page.mouse.move(h.a.x, h.a.y); await p.page.mouse.down(); if (h.b) await p.page.mouse.move(h.b.x, h.b.y, { steps: 10 }); await p.wait(30); await p.page.mouse.up(); await p.wait(gap); if (mid && i === mid[0]) await p.shot(mid[1]);
  }
};
const W = p => p.page.viewportSize().width, say = p => p.eval(() => document.getElementById('say').textContent), must = (ok, why) => { if (!ok) throw Error(why); };
const hat = (p, h, c) => p.drag(([h], S) => S.nodes.find(n => n.h === h), ([, c], S) => S.nodes[c], [h, c]);
await playWorld('pairs', {
  async 1(p) { await hat(p, 4, 0); must(/quite firm/.test(await say(p)), 'a wrong hat should be refused'); await hat(p, 1, 1); await p.wait(500); await p.shot(`pairs-1-${W(p)}-mid`); await follow(p); },
  async 2(p) { // drag the whole chain in one stroke, then finish by hints
    const H = await p.eval(() => dot.world.level.hint().map(s => [s.from, s.to].map(n => dot.g.pixel(n)))); await p.page.mouse.move(H[0][0].x, H[0][0].y); await p.page.mouse.down(); for (const [, b] of H) { await p.page.mouse.move(b.x, b.y, { steps: 6 }); await p.wait(60); if (b === H[1][1]) await p.shot(`pairs-2-${W(p)}-drag`); } await p.page.mouse.up(); await p.wait(1900); await p.shot(`pairs-2-${W(p)}-mid`); await follow(p, { gap: 200 });
  },
  async 3(p) { await follow(p, { max: 5 }); await p.wait(300); await p.shot(`pairs-3-${W(p)}-mid`); await p.bell(); await p.wait(1500); await p.shot(`pairs-3-${W(p)}-proof1`); await p.wait(2700); await p.shot(`pairs-3-${W(p)}-proof2`); await p.wait(1500); await p.shot(`pairs-3-${W(p)}-proof3`); },
  async 4(p) { await p.bell(); await p.wait(500); must(/wrong side/.test(await say(p)), 'bell should tease'); await follow(p, { mid: [1, `pairs-4-${W(p)}-mid`] }); },
  async 5(p) { await p.wait(1000); await p.shot(`pairs-5-${W(p)}-new`); await follow(p, { max: 3 }); await p.shot(`pairs-5-${W(p)}-mid`); await p.bell(); await p.wait(3600); await p.shot(`pairs-5-${W(p)}-proof1`); await p.wait(2000); await p.shot(`pairs-5-${W(p)}-proof2`); await p.wait(1000); await p.shot(`pairs-5-${W(p)}-proof3`); },
  async 6(p) { await p.bell(); await p.wait(500); must(/promise/.test(await say(p)), 'bell should tease'); await follow(p, { mid: [2, `pairs-6-${W(p)}-mid`], stop: () => dot.g.stage.edges.length === 7 }); await p.wait(1750); await p.shot(`pairs-6-${W(p)}-chomp`); await p.until(() => dot.g.stage.nodes.filter(n => !n.on).map(n => n.i).join() === '0,15'); await p.wait(600);
    await follow(p, { stop: () => dot.g.stage.edges.length >= 5, max: 12 }); await p.wait(300); await p.shot(`pairs-6-${W(p)}-stuck`); await p.bell(); await p.wait(1500); await p.shot(`pairs-6-${W(p)}-proof1`); await p.wait(1200); await p.shot(`pairs-6-${W(p)}-proof2`); await p.wait(3300); await p.shot(`pairs-6-${W(p)}-proof3`); },
});
