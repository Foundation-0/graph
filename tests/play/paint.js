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
  async 4(p) { await p.drag((_, S) => S.nodes[0], (_, S, g) => ({ x: g.hw * -.7, y: g.hh - 90 })); await p.drag((_, S) => S.nodes[2], (_, S, g) => ({ x: g.hw * -.7, y: g.hh - 90 })); await p.wait(500); await p.shot(`paint-4-${W(p)}-clash`); await follow(p, { gap: 250, mid: [6, `paint-4-${W(p)}-mid`] }); await p.wait(1700); await p.shot(`paint-4-${W(p)}-reveal`); },
  async 5(p) { await tapDot(p, 0); await tapDot(p, 0); await tapDot(p, 0); await tapDot(p, 0); await p.wait(400); await p.shot(`paint-5-${W(p)}-clash`); await follow(p, { mid: [4, `paint-5-${W(p)}-mid`] }); await p.wait(2100); await p.shot(`paint-5-${W(p)}-reveal1`); await p.wait(1800); await p.shot(`paint-5-${W(p)}-reveal2`); },
});
