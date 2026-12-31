import assert from 'node:assert/strict';
import { TRIO, chords, football, hoops, lovers, net, songs, songsOf, springs, wrong } from '../../js/deep/drum-maths.js';
import { make } from '../../js/graph.js';
import { playWorld } from './lib.js';

// First the songs themselves, by calculation: everything the rooms claim has to be so.
const close = (a, b, e = 1e-8) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`), notes = G => songsOf(G).map(s => s.note), pieces = (n, E) => { const p = Array.from({ length: n }, (_, i) => i), f = i => p[i] === i ? i : f(p[i]); for (const [a, b] of E) p[f(a)] = f(b); return new Set(p.map((_, i) => f(i))).size; };
const things = { fish: TRIO[0], kite: TRIO[1], ladder: TRIO[2], ball: football(), ring: hoops(12, 8), board: net(8, 6), lovers: lovers(), plate: make.grid(5, 5) };
for (const [name, G] of Object.entries(things)) { // real songs: M v = note v, all at right angles to each other, and as many as there are dots
  const M = springs(G), S = songs(M); assert.equal(S.length, G.n, name); for (const s of S) assert.ok(wrong(M, s) < 1e-8, `${name} sings out of tune`); close(S[0].note, 0); assert.ok(S[1].note > 1e-6, `${name} is in one piece`); close(S.reduce((x, s) => x + s.note, 0), 2 * G.edges.length, 1e-7);
  for (let i = 0; i < G.n; i++) for (let j = i; j < G.n; j++) close(S[i].move.reduce((x, y, k) => x + y * S[j].move[k], 0), +(i === j)); }
{ // three beads on a string: slow, middle, fast. the middle one of them stands still in the second song
  const S = songsOf(make.path(3), [1, 0, 1]); [2 - Math.SQRT2, 2, 2 + Math.SQRT2].forEach((w, i) => close(S[i].note, w)); close(S[1].move[1], 0); }
{ // the plate: thirteen notes, and for each bed something that wakes nobody in it
  const { BEDS, lulls } = await import('../../js/deep/drum-plate.js'); assert.equal(chords(songsOf(things.plate)).length - 1, 13); assert.deepEqual(BEDS.map(b => b.length), [5, 9, 15]); for (const b of BEDS) assert.ok(lulls(b).length > 0); }
{ // two crowds: the slowest song tells them apart, and of all 29260 ways to cut three lines only one does it
  const G = lovers(), v = songsOf(G)[1].move, side = i => Math.sign(v[i]); for (const [e, [a, b]] of G.edges.entries()) assert.equal(side(a) !== side(b), G.waist.includes(e), 'torn lines are the waist'); let ways = 0; const E = G.edges, m = E.length; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) for (let c = b + 1; c < m; c++) if (pieces(G.n, E.filter((_, i) => i !== a && i !== b && i !== c)) > 1) ways++; assert.equal(ways, 1);
  for (let m = 0; m < 7; m++) { const gone = G.waist.filter((_, i) => m >> i & 1), rest = E.filter((_, i) => !gone.includes(i)), s = songsOf({ n: G.n, edges: rest })[1].move; assert.deepEqual(rest.filter(([a, b]) => s[a] * s[b] < 0), G.waist.filter(i => !gone.includes(i)).map(i => E[i]), 'with some of them cut, the song still shows the others'); } }
{ // fish and kite sing the same notes and are not the same; the ladder sings others
  const [f, k, l] = TRIO.map(notes), deg = G => { const d = Array(G.n).fill(0); G.edges.forEach(e => e.forEach(i => d[i]++)); return Math.max(...d); }; f.forEach((x, i) => close(x, k[i])); assert.ok(f.some((x, i) => Math.abs(x - l[i]) > .1)); assert.equal(deg(TRIO[0]), 4); assert.equal(deg(TRIO[1]), 3); }
{ // the ball: three slowest songs on one note, and they put every dot equally far from the middle
  const [, c] = chords(songsOf(things.ball)), r = Array.from({ length: 60 }, (_, i) => Math.hypot(...c.moves.map(m => m[i]))); assert.equal(c.moves.length, 3); r.forEach(x => close(x, r[0])); }
{ // the ring: with three voices some hide behind others, with four nobody does
  const { THINGS } = await import('../../js/deep/drum-choir.js'), G = THINGS.ring(), spots = k => new Set(Array.from({ length: G.n }, (_, i) => G.way.slice(0, k).map(w => Math.round(w.v[i] * 1e5)).join())).size; assert.equal(G.n, 96); assert.ok(spots(3) < 96, 'some are hidden'); assert.equal(spots(4), 96); close(G.way[0].note, G.way[1].note); close(G.way[2].note, G.way[3].note);
  const p = Array.from({ length: 96 }, (_, i) => G.way.map(w => w.v[i])); p.forEach(([a, b, c, d]) => { close(Math.hypot(a, b), Math.SQRT1_2, 1e-6); close(Math.hypot(c, d), Math.SQRT1_2, 1e-6); }); console.log(`     drum: maths fine (three voices show ${spots(3)} of 96)`); }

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
