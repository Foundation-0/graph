import { playWorld } from './lib.js';
// Follow the game's own ghost hand until the room is won. If the hints are wrong, this fails.
const follow = async (p, { max = 60, gap = 60, stop = () => dot.world.won, mid } = {}) => {
  for (let i = 0; i < max; i++) {
    if (await p.eval(stop)) return; const h = await p.eval(() => { const q = x => typeof x === 'function' ? x() : x, s = dot.world.level.hint?.()?.[0]; if (!s) return null; const a = q(s.from), b = s.to && q(s.to); return { a: dot.g.pixel(a), b: b && dot.g.pixel(b) }; });
    if (!h) { await p.wait(200); continue; }
    await p.page.mouse.move(h.a.x, h.a.y); await p.page.mouse.down(); if (h.b) await p.page.mouse.move(h.b.x, h.b.y, { steps: 8 }); await p.wait(30); await p.page.mouse.up(); await p.wait(gap); if (mid && i === mid[0]) { await p.wait(300); await p.shot(mid[1]); }
  }
};
const W = p => p.page.viewportSize().width, tapDot = (p, i) => p.tap((i, S) => S.nodes[i], i), say = p => p.eval(() => document.getElementById('say').textContent);
await playWorld('paint', {
  async 1(p) { // tap to cycle, tap a pot then dots, drag from a pot
    await tapDot(p, 0); await tapDot(p, 1); await p.wait(400); await p.shot(`paint-1-${W(p)}-clash`); await tapDot(p, 1); await tapDot(p, 9); await tapDot(p, 3); await p.drag((_, S) => S.nodes[8], (_, S) => S.nodes[2]); await p.wait(300); await p.shot(`paint-1-${W(p)}-mid`); await follow(p);
  },
  async 2(p) { await p.wait(1500); for (let i = 0; i < 3; i++) { await follow(p, { max: 1 }); await p.wait(150); } await p.shot(`paint-2-${W(p)}-mid`); await p.bell(); await p.wait(3100); await p.shot(`paint-2-${W(p)}-proof1`); await p.wait(1500); await p.shot(`paint-2-${W(p)}-proof2`); },
  async 3(p) { await p.bell(); await p.wait(600); if (!/four pots are enough/.test(await say(p))) throw Error('bell should tease'); await p.drag((_, S) => S.nodes[11], (_, S) => S.nodes[0]); await tapDot(p, 1); await p.wait(500); await p.shot(`paint-3-${W(p)}-clash`); await follow(p, { mid: [6, `paint-3-${W(p)}-mid`], stop: () => dot.g.stage.locked }); await p.wait(850); await p.shot(`paint-3-${W(p)}-morph`); },
  async 4(p) { // tie, count, pull apart, pour back
    const at = i => p.px((i, S) => S.nodes[i], i), lines = () => p.eval(() => dot.g.stage.edges.length);
    await p.drag((_, S) => S.nodes[8], (_, S) => S.nodes[6]); await p.wait(150); if (await lines() !== 23) throw Error('a crossing line was accepted'); await p.shot(`paint-4-${W(p)}-cross`);
    const m = p.page.mouse, stroke = []; for (const i of [1, 10, 12, 5]) stroke.push(await at(i)); await m.move(stroke[0].x, stroke[0].y); await m.down(); for (const q of stroke.slice(1)) await m.move(q.x, q.y, { steps: 8 }); await p.shot(`paint-4-${W(p)}-stroke`); await m.up(); if (await lines() !== 26) throw Error('one stroke should have drawn three lines, not ' + (await lines() - 23));
    await p.tap((_, S) => ({ x: (S.nodes[1].x + S.nodes[7].x) / 2, y: (S.nodes[1].y + S.nodes[7].y) / 2 })); if (await lines() !== 27) throw Error('a tap in a gap should draw a line');
    await follow(p, { stop: () => dot.g.stage.edges.length === 33, mid: [2, `paint-4-${W(p)}-tie`] }); await p.wait(700); await p.shot(`paint-4-${W(p)}-full`);
    const stone = await p.eval(() => dot.g.stage.nodes.findIndex(n => n.stone)); await tapDot(p, stone); await p.wait(450); await p.shot(`paint-4-${W(p)}-stone`); if (await lines() !== 33) throw Error('six lines should hold');
    await p.drag((_, S) => S.nodes.find(n => n.pot === undefined && S.degree(n) < 6), (_, S, g) => ({ x: g.hw * .6, y: -g.hh * .1 })); if (await lines() >= 33) throw Error('pulling should take it off'); await follow(p, { max: 4 }); await p.wait(150); await p.shot(`paint-4-${W(p)}-apart`);
    await follow(p, { stop: () => dot.g.stage.nodes.length === 6 }); await p.wait(700); await p.shot(`paint-4-${W(p)}-tower`);
    // as mean as can be: always the colour that spoils most. There must be an open pot every single time
    for (let i = 0; i < 13; i++) { await p.until(i => dot.world.level.hint().length && dot.g.stage.nodes.filter(n => n.k >= 0).length === i, i); await p.wait(120); if (i === 9 || i === 11) await p.shot(`paint-4-${W(p)}-pour${i}`);
      const k = await p.eval(() => { const S = dot.g.stage, n = S.nodes.at(-1), no = new Set(S.around(n).map(e => S.other(e, n).k)), D = S.nodes.filter(x => x.k >= 0), use = k => D.filter(x => x.k === k).length; return [0, 1, 2, 3, 4, 5].filter(k => !no.has(k)).sort((a, b) => use(a) - use(b))[0] ?? -1; }); if (k < 0) throw Error('out of pots'); await p.tap((k, S) => S.nodes.find(n => n.pot === k), k); }
    await p.wait(700); await p.shot(`paint-4-${W(p)}-map`); await p.won(); if (await p.eval(() => { const S = dot.g.stage; return S.edges.length !== 33 || S.edges.some(e => e.a.k === e.b.k); })) throw Error('not a painting');
  },
  async 5(p) { await p.drag((_, S) => S.nodes[0], (_, S, g) => ({ x: g.hw * -.7, y: g.hh - 90 })); await p.drag((_, S) => S.nodes[2], (_, S, g) => ({ x: g.hw * -.7, y: g.hh - 90 })); await p.wait(500); await p.shot(`paint-5-${W(p)}-clash`); await follow(p, { gap: 250, mid: [6, `paint-5-${W(p)}-mid`] }); await p.wait(1700); await p.shot(`paint-5-${W(p)}-reveal`); },
  async 6(p) { await tapDot(p, 0); await tapDot(p, 0); await tapDot(p, 0); await tapDot(p, 0); await p.wait(400); await p.shot(`paint-6-${W(p)}-clash`); await follow(p, { mid: [4, `paint-6-${W(p)}-mid`] }); await p.wait(2100); await p.shot(`paint-6-${W(p)}-reveal1`); await p.wait(1800); await p.shot(`paint-6-${W(p)}-reveal2`); },
});
