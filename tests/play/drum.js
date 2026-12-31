import assert from 'node:assert/strict';
import { playWorld } from './lib.js';

const wide = p => p.page.viewportSize().width;
const chin = async (p, j) => { const a = await p.px(j => dot.world.level.chin(j), j), go = await p.eval(() => dot.world.level.B.go * dot.g.s); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); for (let i = 1; i <= 10; i++) { await p.page.mouse.move(a.x, a.y + go * i / 10); await p.wait(25); } await p.page.mouse.up(); };
await playWorld('drum', {
  async 1(p) { // hit whoever carries the song, each time it falls
    const L = () => dot.world.level, at = i => p.px(i => dot.world.level.bead(i), i);
    for (const k of [0, 1, 2]) for (let n = 0; n < 30 && !(await p.eval(k => dot.world.level.open[k], k)); n++) {
      const i = await p.eval(k => dot.world.level.who(k), k), q = await at(i); await p.page.mouse.move(q.x, q.y); if (n || k) await p.until(k => dot.world.level.ready(k) && dot.world.level.st.gulp <= 0, k); await p.page.mouse.down(); await p.wait(20); await p.page.mouse.up(); await p.wait(60);
      if (n === 3) await p.shot(`drum-1-${wide(p)}-k${k}`);
    }
  },
  async 2(p) { // turn the record to a song that lets the sleepers sleep, three times
    const turn = async to => { const q = f => p.px(f => { const { B, st } = dot.world.level, a = 2.2 + f * Math.PI * 2; return { x: B.cx + Math.cos(a) * B.R * .8, y: B.cy + Math.sin(a) * B.R * .8 }; }, f), from = await p.eval(() => dot.world.level.st.turn), d = to - from, n = Math.ceil(Math.abs(d) / .03); let a = await q(0); await p.page.mouse.move(a.x, a.y); await p.page.mouse.down(); for (let i = 1; i <= n; i++) { a = await q(d * i / n); await p.page.mouse.move(a.x, a.y); } await p.wait(60); await p.page.mouse.up(); };
    for (let k = 0; k < 3; k++) { const to = await p.eval(async k => { const M = await import('/js/deep/drum-plate.js'), L = M.lulls(M.BEDS[k]); return dot.world.level.chords[L[k === 1 ? L.length - 1 : 0]].turn; }, k); if (k === 1) { await turn(1.2); await p.wait(800); await p.shot(`drum-2-${wide(p)}-between`); } await turn(to); await p.wait(500); await p.shot(`drum-2-${wide(p)}-song${k}`); await p.until(k => dot.world.level.st.task > k, k); await p.wait(300); await p.shot(`drum-2-${wide(p)}-song${k}b`); }
  },
  async 3(p) { // strike, wait until only the slowest song is left, cut what is torn
    const E = e => p.px(k => dot.world.level.middle(dot.world.level.torn()[k])(), e), told = p.until(() => /^three lines go from gold to violet/.test(document.getElementById('say').textContent)); told.catch(() => {}); /* what to look for: said for a moment only, perhaps while a picture is taken */ await p.tap(() => dot.world.level.at(4)); await p.wait(350); await p.shot(`drum-3-${wide(p)}-all`); await p.until(() => dot.world.level.st.pure > .9); await p.wait(500); await p.shot(`drum-3-${wide(p)}-slow`); await p.wait(900); await p.shot(`drum-3-${wide(p)}-slow2`);
    const say = () => p.eval(() => document.getElementById('say').textContent), cuts = () => p.eval(() => dot.world.level.st.cuts); await told;
    if (!process.env.TOUCHES) { // a line inside a crowd grows back, and costs nothing. Then so quiet that nothing can be seen: help still shows all three
      for (let k = 0; k < 4 && !/same colour/.test(await say()); k++) { const q = await p.eval(() => { const L = dot.world.level, T = L.torn(); for (const e of L.live()) { if (T.includes(e)) continue; const m = L.middle(e)(); if (L.pick(m) === e) return dot.g.pixel(m); } }); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); await p.wait(20); await p.page.mouse.up(); await p.wait(80); } assert.match(await say(), /same colour/); await p.shot(`drum-3-${wide(p)}-wrong`); await p.wait(700); assert.deepEqual([await cuts(), await p.eval(() => dot.world.level.live().length)], [0, 57]);
      await p.eval(() => dot.world.level.hush()); await p.wait(100); assert(await p.eval(() => dot.world.level.st.loud) < .05); assert.equal(await p.eval(() => { const L = dot.world.level; return L.hint().length; }), 3); await p.wait(700); assert(await p.eval(() => dot.world.level.st.loud) > .5); await p.shot(`drum-3-${wide(p)}-help`);
    }
    for (let k = 0; k < 9 && await cuts() < 3; k++) { /* they swing: whoever misses one tries again */ const q = await E(0); await p.page.mouse.move(q.x, q.y); await p.page.mouse.down(); const e = await E(0); await p.page.mouse.move(e.x, e.y); await p.wait(20); if (!k) await p.shot(`drum-3-${wide(p)}-aim`); const z = await E(0); await p.page.mouse.move(z.x, z.y); await p.page.mouse.up(); await p.wait(500); }
    await p.shot(`drum-3-${wide(p)}-split`);
  },
  async 4(p) { // hear it, try the comb on everybody, ring the bell
    const idle = () => p.until(() => !dot.world.level.st.busy); await p.tap(() => ({ x: dot.world.level.comb.x, y: dot.world.level.comb.y - 130 })); await p.until(() => dot.world.level.st.heard === 1); await idle(); await p.wait(200);
    for (const i of [2, 0, 1]) { await p.drag(() => dot.world.level.comb, i => { const r = dot.world.level.row(i); return { x: r.sx, y: r.sy - 40 }; }, i); await p.wait(i === 2 ? 300 : 450); await p.shot(`drum-4-${wide(p)}-try${i}`); await idle(); }
    await p.wait(300); await p.bell(); for (let i = 0; i < 9; i++) { await p.wait(1050); await p.shot(`drum-4-${wide(p)}-p${i}`); } await p.won(25000);
  },
  async 5(p) { // three chins, twice
    for (const act of [0, 1]) { await p.until(a => dot.world.level.st.act === a && !dot.world.level.st.busy, act); await p.wait(300); await p.shot(`drum-5-${wide(p)}-act${act}`); for (const j of [0, 1, 2]) { await chin(p, j); await p.wait(450); if (j < 2) await p.shot(`drum-5-${wide(p)}-act${act}-${j}`); } await p.wait(600); await p.shot(`drum-5-${wide(p)}-act${act}-2`); await p.wait(900); await p.shot(`drum-5-${wide(p)}-act${act}-3`); }
  },
  async 6(p) { // one chin and the other two follow, a fourth, and a turn
    await chin(p, 0); await p.until(() => dot.world.level.st.open.slice(0, 3).every(o => o > .97)); await p.wait(300); await p.shot(`drum-6-${wide(p)}-barrel`); await p.until(() => dot.world.level.st.awake > .99); await p.wait(300); await chin(p, 3); await p.wait(500); await p.shot(`drum-6-${wide(p)}-four`); await p.until(() => dot.world.level.st.solid > .95 && !dot.world.level.st.busy);
    for (let i = 0; i < 2; i++) { await p.drag(() => { const B = dot.world.level.B; return { x: B.x - B.R * .7, y: B.y }; }, () => { const B = dot.world.level.B; return { x: B.x + B.R * .7, y: B.y - 30 }; }, null, 14); await p.wait(200); await p.shot(`drum-6-${wide(p)}-turn${i}`); }
  },
});
