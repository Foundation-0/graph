// The mouse. It runs wherever it likes, over every line only once, because then the crumbs there are gone. Nobody knows which way it will take. Where it stops can be known.
import { clamp } from '../util.js';
import { INK, PAPER, blob, print, rope } from '../ink.js';
import { PETS } from '../pets.js';
import { odd, scurry, sew } from './maths.js';
import { Beast, NUMBER, lay } from './field.js';

const pal = { ground: '#7a5bd6', shade: ['#6f50cb', '#8a6ce0', '#6444c0'], hues: ['#ffd400', '#ff9ec7', '#7ed9ff', '#86d63f', '#ff9326'] }, BARE = '#5a3fb0', RUG = '#b9a5f2';
// Three nets in which the number of lines is odd at two dots only. from: one of the two
export const ONE = [
  { n: 6, from: 0, pos: [[-.8, .1], [-.25, -.7], [-.05, .7], [.35, -.05], [.85, -.6], [.8, .6]], edges: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 5], [3, 4], [3, 5], [4, 5]] },
  { n: 8, from: 2, pos: [[-.9, -.3], [-.5, .55], [-.35, -.75], [-.05, .05], [.2, .85], [.4, -.7], [.55, .25], [.92, -.15]], edges: [[0, 1], [0, 2], [1, 2], [1, 3], [1, 4], [2, 5], [3, 4], [3, 5], [3, 6], [4, 6], [5, 6], [5, 7], [6, 7]] },
  { n: 10, from: 7, pos: [[-.92, .5], [-.8, -.45], [-.4, .15], [-.3, -.85], [-.05, .8], [.15, -.3], [.4, .35], [.5, -.85], [.85, .7], [.92, -.25]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 5], [3, 7], [4, 5], [4, 6], [5, 6], [5, 7], [5, 9], [6, 8], [6, 9], [7, 9], [8, 9]] },
];
export const TWO = { n: 8, home: 0, pos: [[-.85, 0], [-.4, -.75], [-.4, .75], [0, 0], [.35, -.8], [.35, .8], [.7, 0], [.95, -.7]], edges: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [4, 6], [5, 6], [4, 7], [7, 6], [0, 3]] };
export const THREE = { n: 10, home: 0, pos: [[-.1, .05], [-.55, -.55], [-.9, .1], [-.5, .6], [.3, -.65], [.75, -.8], [.9, -.15], [.45, .15], [.25, .8], [.85, .7]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 7], [7, 0], [4, 5], [5, 6], [6, 4], [7, 8], [8, 9], [9, 7], [1, 3], [3, 8], [8, 0], [0, 1]], bend: { 0: 24, 16: -24 } };

const rug = (c, n, hot) => { const { x, y, r } = n; print(c, blob(x, y, r, { seed: n.seed, n: 16 }), { fill: hot ? '#ffd400' : RUG, lw: 4, off: 3 }); c.strokeStyle = '#ffffff88'; c.lineWidth = 3; c.stroke(blob(x, y, r * .66, { seed: n.seed, n: 14 })); };
const hole = (c, n) => { print(c, blob(n.x, n.y + 2, n.r * .6, { seed: 4, sy: .9, n: 14 }), { fill: '#2b1f4d', lw: 3.5, off: 0 }); };
const crumbs = (c, S, e) => { for (const f of [.3, .5, .7]) { const p = S.at(e, f); print(c, blob(p.x, p.y, 6.5, { seed: e.i + f * 10, n: 7 }), { fill: '#ffd400', lw: 2.5, off: 0 }); } };
const cheese = (c, x, y, k = 1) => { c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = 'round'; print(c, new Path2D('M-26 12L22-14Q30-4 26 12Z'), { fill: '#ffd400', lw: 4, off: 3 }); print(c, new Path2D('M-26 12H26V24H-26Z'), { fill: '#ffb52e', lw: 4, off: 0 }); for (const [x, y, r] of [[4, 4, 4], [16, 0, 3], [-6, 18, 3]]) { c.fillStyle = '#e08a00'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.restore(); };
const net = (S, G) => ({ n: G.n, edges: S.edges.map(e => [e.a.i, e.b.i]) }), full = S => S.edges.forEach((e, i) => Object.assign(e, { k: i, eaten: false, color: PAPER, w: 8 }));
const nibble = (g, S, e, k, hue = BARE) => { e.eaten = true; e.color = hue; e.w = 6; S.pluck(e, .5, true); g.sound.note(k % 12, .14, 0, .3); };

// ── 1. put the cheese where it will stop
const guess = g => {
  const st = { k: 0, cheese: null, runs: 0, miss: 0 }; let S, N, G, M;
  const build = () => { G = ONE[st.k]; S = g.newStage({ move: false }); N = lay(g, S, G, { node: () => ({ r: 31 }) }); full(S); M = new Beast(S, 'mouse', N[G.from], { speed: 900, r: 40 }); st.cheese = null; st.miss = 0; S.on.drawNode = (c, n) => { rug(c, n, S.hover === n && !M.busy); if (n.i === G.from) hole(c, n); return true; }; S.on.tap = put; };
  const back = () => { full(S); M.at = N[G.from]; M.mood = 'calm'; st.cheese = null; };
  const put = n => {
    if (M.busy || S.locked || g.scene.won) return; if (M.at !== N[G.from]) back(); st.cheese = n.i; st.runs++; g.sound.pop(2); const run = scurry(net(S, G), G.from);
    M.go(run.dots.map(i => N[i]), { lines: run.lines.map(i => S.edges[i]), step: (_, e, k) => nibble(g, S, e, k), end() {
      const hit = M.at.i === st.cheese; M.mood = hit ? 'happy' : 'calm'; M.hop = .5; if (!hit) { st.miss++; g.sound.no(); return g.say(st.miss < 2 ? 'it stopped here. no line is left for it. try again.' : 'another way, and it stopped here again.'); }
      g.sound.chord([0, 2, 4], .07); g.sparks(M.x, M.y, 16); if (st.k === 2) return g.win({ say: 'it did not know where it was going. you did.', words: ['trail'] }); S.locked = true; g.say(st.k ? 'you knew it again.' : 'you knew it.'); g.after(1.5, () => { st.k++; build(); g.say(st.k === 1 ? 'new lines, new crumbs. where will it stop?' : 'and here? you could count something.'); });
    } });
  };
  build(); g.say('the mouse runs until no line is left where it is. put the cheese there.');
  return { update(dt) { M.update(dt); }, over(c, t) { for (const e of S.edges) if (!e.eaten) crumbs(c, S, e); if (st.cheese !== null && !(M.at.i === st.cheese && !M.busy && M.mood === 'happy')) cheese(c, N[st.cheese].x, N[st.cheese].y - 8 + Math.sin(t * 3) * 2); M.draw(c, t); }, hint: () => M.busy || S.locked ? [] : [{ from: N[odd(G).find(i => i !== G.from)] }], count: () => ({ n: st.runs, par: 4, of: 'run' }), st, get M() { return M; } };
};

// ── 2. so that it always comes home
const homing = g => {
  const S = g.newStage({ move: false, link: true, multi: true }), N = lay(g, S, TWO, { node: () => ({ r: 31 }) }), M = new Beast(S, 'mouse', N[TWO.home], { speed: 950, r: 40 }), st = { runs: 0, new: 0, last: null }; full(S); S.on.drawNode = (c, n) => { rug(c, n, S.sel === n); if (n.i === TWO.home) hole(c, n); return true; };
  const run = () => {
    if (M.busy || g.scene.won) return; full(S); S.sel = null; S.locked = true; M.at = N[TWO.home]; M.mood = 'calm'; st.runs++; const G = net(S, TWO), way = scurry(G, TWO.home), sure = !odd(G).length; M.go(way.dots.map(i => N[i]), { lines: way.lines.map(i => S.edges[i]), step: (_, e, k) => nibble(g, S, e, k), end() {
      S.locked = false; const home = M.at.i === TWO.home; st.last = M.at.i; M.hop = .5; if (sure) { M.mood = 'happy'; return g.win({ say: 'one way in, one way out, at every dot. so it is never stuck.' }); } if (home) { g.sound.pop(3); g.say('home. but that was only luck.'); } else { g.sound.no(); M.mood = 'sad'; S.shake(M.at); g.say(st.runs < 3 ? 'stuck. it came in here, and there is no line to go out.' : 'stuck again. which dots need one more line?'); }
    } });
  };
  S.on.linked = e => { Object.assign(e, { mine: true, color: PAPER, w: 8 }); st.new++; S.edges.forEach((e, i) => { e.k = e.i = i; }); g.say(odd(net(S, TWO)).length ? 'one more line. tap the hole to let it run.' : 'tap the hole. will it come home?'); }; S.on.tapEdge = e => { if (e.mine) { S.snap(e); S.edges.forEach((e, i) => { e.k = e.i = i; }); } };
  S.on.tap = n => { if (n.i === TWO.home && (!S.sel || S.sel === n)) run(); }; g.say('tap the hole, and the mouse runs. draw lines until it always comes home.');
  return { update(dt) { M.update(dt); }, over(c, t) { for (const e of S.edges) if (!e.eaten) crumbs(c, S, e); M.draw(c, t); }, hint() { if (M.busy) return []; const L = odd(net(S, TWO)); return L.length ? [{ from: N[L[0]], to: N[L.find((v, i) => i && !S.linked(N[L[0]], N[v])) ?? L[1]] }] : [{ from: N[TWO.home] }]; }, count: () => ({ n: st.new, par: 2, of: 'line' }), st, M };
};

// ── 3. one long walk out of small rings
const sewing = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, THREE, { node: () => ({ r: 31 }) }), M = new Beast(S, 'mouse', N[THREE.home], { speed: 800, r: 40 }), st = { walk: null, rings: 0, taps: 0, tour: false }; full(S); S.on.drawNode = (c, n) => { rug(c, n, !!st.walk && !M.busy && !g.scene.won && st.walk.dots.includes(n.i) && left(n.i) > 0); if (n.i === THREE.home) hole(c, n); return true; };
  const G = net(S, THREE), used = new Set(), left = i => S.around(N[i]).filter(e => !used.has(e.k)).length, hue = () => pal.hues[1 + st.rings % 4];
  const ring = from => { const R = Array.from({ length: used.size ? 1 : 200 }, () => scurry(G, from, Math.random, used)).sort((a, b) => Math.abs(a.lines.length - 7) - Math.abs(b.lines.length - 7))[0]; /* the first time a good half has to be left over, or there is nothing to sew. Every dot of THREE has an even number of lines, so whoever runs until no line is left is home again: each of these is a ring, and sew() never gets anything else */ const col = hue(); st.rings++; S.locked = true; return new Promise(ok => M.go(R.dots.map(i => N[i]), { lines: R.lines.map(i => S.edges[i]), step: (_, e, k) => nibble(g, S, e, k, col), end: () => { R.lines.forEach(i => used.add(i)); st.walk = st.walk ? sew(st.walk, R) : R; S.locked = false; ok(); } })); };
  const tell = () => { const n = G.edges.length - used.size; if (n) return g.say(st.rings === 1 ? `home again, but there are crumbs on ${NUMBER[n] ?? n} lines. tap a yellow dot.` : 'a detour is a ring, too. tap the next yellow dot.'); S.locked = true; g.say('every crumb. and now all of it in one go.'); g.after(1, () => { M.at = N[THREE.home]; st.tour = true; M.speed = 1500; M.go(st.walk.dots.map(i => N[i]), { lines: st.walk.lines.map(i => S.edges[i]), step: (_, e, k) => { S.pluck(e, .6, true); g.sound.note(k % 14, .16); }, end() { M.mood = 'happy'; g.win({ say: `one walk over ${G.edges.length} lines, sewn from ${NUMBER[st.rings]} rings.`, words: ['hierholzer'] }); } }); }); };
  S.on.tap = n => { if (M.busy || S.locked || g.scene.won) return; if (!st.walk) { if (n.i !== THREE.home) { S.shake(n); return g.say('it is still in its hole. tap it.'); } return void ring(n.i).then(tell); } st.taps++; if (!st.walk.dots.includes(n.i)) { S.shake(n); g.sound.no(); return g.say('it did not come past there yet.'); } if (!left(n.i)) { S.shake(n); g.sound.no(); return g.say('all eaten here. look for crumbs next to its way.'); } M.at = n; void ring(n.i).then(tell); };
  g.say('tap the mouse. this time it should get every crumb.');
  return { update(dt) { M.update(dt); }, over(c, t) { for (const e of S.edges) if (!e.eaten) crumbs(c, S, e); M.draw(c, t); }, hint() { if (M.busy || S.locked) return []; return [{ from: st.walk ? N[st.walk.dots.find(left)] : N[THREE.home] }]; }, st, M };
};

export default {
  pal, root: 55, pet: PETS.mouse, thanks: 'you know it now: who counts the lines knows where it ends.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 0); PETS.mouse(c, 64, t, {}); c.restore(); },
  words: [
    { id: 'trail', say: 'a way that never takes the same line twice.', ground: '#ffd400', mini(c, t) { const P = [[-54, 24], [-16, -38], [22, 30], [54, -20], [-16, -38]].map(([x, y]) => ({ x, y })), f = t * .9 % 5; rope(c, P.slice(0, 5), { w: 7 }); const k = Math.min(3, Math.floor(f)), q = clamp(f - k); rope(c, [...P.slice(0, k + 1), { x: P[k].x + (P[k + 1].x - P[k].x) * q, y: P[k].y + (P[k + 1].y - P[k].y) * q }], { color: BARE, w: 7 }); for (const p of P) print(c, blob(p.x, p.y, 11, { n: 12 }), { fill: RUG, lw: 3.5, off: 0 }); c.save(); c.translate(P[k].x + (P[k + 1].x - P[k].x) * q, P[k].y + (P[k + 1].y - P[k].y) * q - 12); PETS.mouse(c, 18, t, { walking: f < 4 }); c.restore(); } },
    { id: 'hierholzer', say: 'carl, 1873. sew small rings together, and you have been everywhere.', ground: '#ff9ec7', mini(c, t) { const R = [[-30, 0, 30], [22, -20, 22], [26, 30, 24]], k = Math.floor(t * .9) % 4; R.forEach(([x, y, r], i) => { c.strokeStyle = INK; c.lineWidth = 13; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = i < k ? ['#7ed9ff', '#86d63f', '#ff9326'][i] : PAPER; c.lineWidth = 6.5; c.stroke(); }); } },
  ],
  rooms: [guess, homing, sewing],
};
