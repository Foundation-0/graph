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
  async 4(p) { // four guests, three songs; six guests, one good setting; five guests, never four songs
    const G = await import('../../js/graph.js'), M = await import('../../js/worlds/pairs-songs.js'), six = M.ways(G.pairs(6)), N = Object.fromEntries([4, 5, 6].map(n => [n, G.chromatic(G.lineGraph(G.make.complete(n)))]));
    must(N[4] === 3 && N[6] === 5 && N[5] === 5, 'the songs do not add up'); must(six.length === 15 && six.filter(L => M.lasts(L) === 5).length === 5, 'one setting in three should last the night');
    const pair = async (a, b) => { await p.drag(([a], S) => S.nodes.find(n => n.i === a), ([, b], S) => S.nodes.find(n => n.i === b), [a, b]); await p.wait(120); }, painted = () => p.eval(() => dot.g.stage.edges.filter(e => e.paint >= 0).length), size = () => p.eval(() => dot.g.stage.nodes.filter(n => n.i !== undefined).length);
    await p.bell(); await p.wait(500); must(/promise/.test(await say(p)), 'bell should tease'); await pair(0, 2); await p.shot(`pairs-4-${W(p)}-first`); await pair(1, 3); await p.wait(450); await p.shot(`pairs-4-${W(p)}-waltz`); await p.wait(700); must(await painted() === 2, 'two lines a song'); await pair(0, 2); must(/already/.test(await say(p)), 'nobody dances twice');
    await follow(p, { stop: () => dot.g.stage.nodes.length === 7 && dot.g.stage.edges.length === 15, gap: 700 }); await p.wait(600);
    // a setting that cannot last, turned by hand
    const turn = async (n = 1) => { const c = await p.eval(() => { const S = dot.g.stage, k = S.nodes.find(n => n.i === undefined), m = S.nodes.find(n => n.i === 5) ?? { x: 0, y: S.nodes.filter(n => n.i < 5).reduce((s, n) => s + n.y / 5, 0) }; return { k: dot.g.pixel(k), m: dot.g.pixel(m) }; }), a = Math.atan2(c.k.y - c.m.y, c.k.x - c.m.x), r = Math.hypot(c.k.x - c.m.x, c.k.y - c.m.y); await p.page.mouse.move(c.k.x, c.k.y); await p.page.mouse.down(); for (let i = 1; i <= 14 * n; i++) { const q = a + i / 14 * Math.PI * 2 / 5 * 1.02; await p.page.mouse.move(c.m.x + Math.cos(q) * r, c.m.y + Math.sin(q) * r); await p.wait(16); if (i === 7) await p.shot(`pairs-4-${W(p)}-turning${await size()}`); } await p.page.mouse.up(); await p.wait(400); };
    await p.shot(`pairs-4-${W(p)}-six`); await pair(5, 0); await pair(1, 2); await pair(3, 4); must(await painted() === 3, 'the first song should play'); await p.wait(300); await p.shot(`pairs-4-${W(p)}-set`); await turn(2); must(/already/.test(await say(p)), 'they should meet again'); await p.shot(`pairs-4-${W(p)}-clash`); await p.wait(1200); must(await painted() === 0, 'the paint should come off');
    await turn(1); must(/left alone/.test(await say(p)), 'turning a floor of singles should say what is missing');
    await pair(5, 0); await pair(1, 4); await pair(2, 3); await p.wait(200); await turn(4); must(await painted() === 15, 'all fifteen lines'); await p.shot(`pairs-4-${W(p)}-all`); await p.wait(1500); await p.shot(`pairs-4-${W(p)}-clockwork`);
    await p.until(() => dot.world.level.nope.truth); await p.wait(300); await p.shot(`pairs-4-${W(p)}-five`); await pair(0, 1); await pair(2, 4); must(await painted() === 2, 'two couples and a sitter'); for (let i = 0; i < 9 && await painted() < 8; i++) { await follow(p, { max: 1, gap: 500 }); if (i === 1) await p.shot(`pairs-4-${W(p)}-sitting`); } await p.wait(600); must(await painted() === 8, 'four songs paint eight'); must(/bare/.test(await say(p)), 'two are left'); await p.shot(`pairs-4-${W(p)}-bare`);
    await p.bell(); for (const [ms, n] of [[1500, 1], [1500, 2], [2000, 3], [2200, 4], [1700, 5], [1000, 6]]) { await p.wait(ms); await p.shot(`pairs-4-${W(p)}-proof${n}`); }
  },
  async 5(p) { await p.bell(); await p.wait(500); must(/wrong side/.test(await say(p)), 'bell should tease'); await follow(p, { mid: [1, `pairs-5-${W(p)}-mid`] }); },
  async 6(p) { await p.wait(1000); await p.shot(`pairs-6-${W(p)}-new`); await follow(p, { max: 3 }); await p.shot(`pairs-6-${W(p)}-mid`); await p.bell(); await p.wait(3600); await p.shot(`pairs-6-${W(p)}-proof1`); await p.wait(2000); await p.shot(`pairs-6-${W(p)}-proof2`); await p.wait(1000); await p.shot(`pairs-6-${W(p)}-proof3`); },
  async 7(p) { await p.bell(); await p.wait(500); must(/promise/.test(await say(p)), 'bell should tease'); await follow(p, { mid: [2, `pairs-7-${W(p)}-mid`], stop: () => dot.g.stage.edges.length === 7 }); await p.wait(1750); await p.shot(`pairs-7-${W(p)}-chomp`); await p.until(() => dot.g.stage.nodes.filter(n => !n.on).map(n => n.i).join() === '0,15'); await p.wait(600);
    await follow(p, { stop: () => dot.g.stage.edges.length >= 5, max: 12 }); await p.wait(300); await p.shot(`pairs-7-${W(p)}-stuck`); if (await p.eval(() => !document.getElementById('b-nope').hidden)) await p.bell(); /* or a hint has rung it already */ await p.wait(1500); await p.shot(`pairs-7-${W(p)}-proof1`); await p.wait(1200); await p.shot(`pairs-7-${W(p)}-proof2`); await p.wait(3300); await p.shot(`pairs-7-${W(p)}-proof3`); },
});
