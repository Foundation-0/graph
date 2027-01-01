// The duckling. You were the first thing it saw, so it comes after you, and it always takes the shortest way. That is all it can do, and it is called distance.
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { hero } from '../critter.js';
import { snips, stand, steps, waddle } from './maths.js';
import { Beast, NUMBER, bread, centre, lay, puff } from './field.js';

const pal = { ground: '#4cc3e8', shade: ['#3fb6dd', '#62cef0', '#35a9d1'], hues: ['#ffd400', '#ff9326', '#fffdf6', '#57bf6d', '#ff5136'] }, LEAF = '#57bf6d', WAY = '#ffd400';
export const ONE = { n: 13, at: 0, food: [1, 2, 6, 8], pos: [[-.92, .05], [-.55, -.62], [-.5, .62], [-.3, 0], [-.08, -.85], [-.02, .8], [.12, -.3], [.2, .3], [.5, -.75], [.55, .72], [.62, 0], [.94, -.35], [.93, .45]], edges: [[10, 11], [0, 2], [4, 6], [10, 12], [7, 9], [2, 5], [3, 6], [6, 8], [9, 12], [2, 3], [4, 8], [7, 10], [0, 1], [1, 3], [5, 6], [5, 9], [8, 11]] };
export const TWO = { n: 11, from: 0, to: 1, food: [7, 8, 9, 10], pos: [[-.95, -.05], [.95, -.05], [-.42, -.85], [.42, -.85], [-.5, -.18], [0, -.28], [.5, -.18], [-.72, .78], [-.25, .5], [.25, .5], [.72, .78]], edges: [[0, 2], [2, 3], [3, 1], [0, 4], [4, 5], [5, 6], [6, 1], [0, 7], [7, 8], [8, 9], [9, 10], [10, 1], [2, 5], [3, 5], [4, 8], [6, 9], [0, 8]] };
export const THREE = { n: 14, you: 2, it: 0, goal: 4, pos: [[-.95, .1], [-.72, -.5], [-.36, -.88], [.06, -.72], [.42, -.9], [.8, -.55], [.95, .05], [.76, .6], [.36, .88], [-.04, .7], [-.42, .9], [-.78, .68], [-.2, -.2], [.2, .22]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0], [12, 1], [12, 4], [13, 7], [13, 10], [12, 13]] };

// Leaves to stand on, with a notch, and rings in the water around them
const pad = (c, n, hot) => { const r = n.r, a = n.seed * 1.3, P = new Path2D(); P.moveTo(n.x, n.y); P.ellipse(n.x, n.y, r, r * .74, 0, a + .28, a + 6); P.closePath(); print(c, P, { fill: hot ? '#8fdc7d' : LEAF, lw: 4, off: 4 }); c.strokeStyle = '#3f9f55'; c.lineWidth = 2.5; c.beginPath(); for (const k of [1.4, 2.6, 3.9, 5.1]) { c.moveTo(n.x, n.y); c.lineTo(n.x + Math.cos(a + k) * r * .68, n.y + Math.sin(a + k) * r * .5); } c.stroke(); };
const wet = (c, N, t) => { c.strokeStyle = '#ffffff55'; c.lineWidth = 3; for (const n of N) { const q = (t * .35 + n.seed * .37) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(n.x, n.y + 4, n.r * (1 + q * .6), n.r * .74 * (1 + q * .6), 0, 0, 7); c.stroke(); } c.globalAlpha = 1; };

// ── 1. where to stand
const behind = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, ONE), D = new Beast(S, 'duckling', N[ONE.at], { dx: 30 }), st = { food: new Set(ONE.food), runs: 0, next: null, k: 0 }; S.putWalker(N[ONE.at], { r: 23 }); S.on.drawNode = (c, n) => { pad(c, n, S.hover === n); return true; };
  const come = to => {
    st.next = null; st.runs++; st.k = 0; const way = waddle(ONE, D.at.i, to.i, st.food).map(i => N[i]), had = st.food.size; g.sound.whoosh(.15);
    D.go(way, { step(n, e, k) { st.k = k; g.sound.step(k); S.pluck(e, .5, true); if (st.food.delete(n.i)) { g.sound.pop(4 - st.food.size); g.sparks(n.x, n.y, 8, ['#e7a95a', '#fff0cf']); D.hop = .5; } }, end() {
      if (!st.food.size) { D.mood = 'happy'; return g.win({ say: 'it only wanted to be with you. the rest was you.', words: ['geodesic'] }); } if (st.next) return hop(st.next);
      g.say(had > st.food.size ? `${NUMBER[way.length - 1]} steps, and it ate on the way.` : st.runs < 3 ? `${NUMBER[way.length - 1]} ${way.length === 2 ? 'step' : 'steps'}. no way is shorter.` : 'nothing on that way. stand behind the bread.'); } });
  };
  const hop = n => { S.walker.node = n; S.walker.face = n.x > S.walker.x ? 1 : -1; g.sound.boing(); come(n); };
  S.on.tap = n => { if (g.scene.won) return; if (st.food.has(n.i)) { S.shake(n); return g.say('that is for the duckling. stand somewhere behind it.'); } if (D.busy) { st.next = n === D.goal ? null : n; return; } if (n !== D.at) hop(n); };
  g.say('tap a leaf to stand on. the duckling comes after you.');
  return {
    under(c, t) { wet(c, N, t); }, update(dt) { D.update(dt); },
    over(c, t) { for (const i of st.food) bread(c, N[i].x, N[i].y - 4 + Math.sin(t * 2 + i) * 2, 1, i + 1); D.draw(c, t); if (D.busy && st.k) D.says(c, st.k); },
    hint() { if (D.busy) return []; const L = stand(ONE, D.at.i, st.food); return L ? [{ from: N[L[0]] }] : []; }, count: () => ({ n: st.runs, par: stand(ONE, ONE.at, ONE.food).length, of: 'run' }), st, D,
  };
};

// ── 2. take a shortcut away, and the way gets longer. It never gets shorter
const around = g => {
  const S = g.newStage({ move: false }), N = lay(g, S, TWO), D = new Beast(S, 'duckling', N[TWO.from], { speed: 520 }), F = new Set(TWO.food), all = [...S.edges], st = { way: null, cuts: 0, off: new Set(), run: false, k: 0 }, ALL = snips(TWO, TWO.from, TWO.to, TWO.food); S.on.drawNode = (c, n) => { pad(c, n); return true; };
  const look = () => { const on = all.filter(e => !st.off.has(e.i)); st.way = waddle({ n: TWO.n, edges: on.map(e => TWO.edges[e.i]) }, TWO.from, TWO.to, F); all.forEach(e => { const q = st.way?.findIndex((v, k) => k && (v === e.a.i && st.way[k - 1] === e.b.i || v === e.b.i && st.way[k - 1] === e.a.i)) > 0 && !st.off.has(e.i); Object.assign(e, { color: q ? WAY : PAPER, w: q ? 11 : 7, alpha: st.off.has(e.i) ? .4 : undefined, dash: st.off.has(e.i) ? [3, 15] : undefined }); }); D.mood = st.way ? 'calm' : 'sad'; return st.way ? st.way.length - 1 : 0; };
  S.on.tapEdge = e => {
    const was = st.way ? st.way.length - 1 : 0, mend = st.off.has(e.i); if (mend) { st.off.delete(e.i); g.sound.pop(3); } else { st.off.add(e.i); st.cuts++; g.sound.snip(); g.sparks(S.at(e, .5).x, S.at(e, .5).y, 6, [PAPER]); } const now = look();
    if (now && TWO.food.every(i => st.way.includes(i))) { S.locked = true; g.say('now this is the shortest way there is.'); return g.after(.8, () => { st.run = true; D.go(st.way.map(i => N[i]), { step(n, e, k) { st.k = k; g.sound.step(k); if (F.delete(n.i)) { g.sound.pop(4 - F.size); D.hop = .5; g.sparks(n.x, n.y, 8, ['#e7a95a', '#fff0cf']); } }, end() { D.mood = 'happy'; g.win({ say: 'nobody takes the long way, unless it is the shortest one left.', words: ['detour'] }); } }); }); }
    g.say(!now ? 'now there is no way at all. put one back.' : !was ? `${NUMBER[now]} steps again.` : now > was ? `a shortcut less. now it is ${NUMBER[now]} steps.` : now < was ? `and ${NUMBER[now]} again.` : `still ${NUMBER[now]} steps. there was another way.`);
  };
  look(); g.say('the duckling goes the yellow way. tap a line to take it away.');
  return {
    under(c, t) { wet(c, N, t); }, update(dt) { D.update(dt); },
    over(c, t) { for (const i of F) bread(c, N[i].x, N[i].y - 4 + Math.sin(t * 2 + i) * 2, 1, i + 1); const h = N[TWO.to]; hero(c, h.x, h.y - 30, 24, t, { face: -1, look: D, mood: st.way ? 'calm' : 'sad', gifts: g.gifts }); D.draw(c, t); if (st.run && st.k) D.says(c, st.k); else if (st.way) D.says(c, st.way.length - 1); },
    hint() { if (S.locked) return []; const L = ALL.map(s => [...[...st.off].filter(i => !s.includes(i)), ...s.filter(i => !st.off.has(i))]).sort((a, b) => a.length - b.length)[0]; return L.length ? [{ from: () => S.at(all[L[0]], .5) }] : []; }, count: () => ({ n: st.cuts, par: ALL[0].length, of: 'snip' }), st, D,
  };
};

// ── 3. nobody gets away from a duckling
const shake = g => {
  const S = g.newStage({ move: false, walk: true }), N = lay(g, S, THREE, { node: () => ({ r: 33 }) }), D = new Beast(S, 'duckling', N[THREE.it], { speed: 760 }), st = { d: 2, turns: 0, top: 0 }, far = (a, b) => steps(THREE, a.i)[b.i]; S.putWalker(N[THREE.you], { r: 23 }); S.on.drawNode = (c, n) => { pad(c, n, S.walker && S.linked(S.walkerAt, n)); return true; };
  // It answers every step with one of its own, and it goes by where you will be, not by how fast the pictures are
  const answer = to => { const d = far(D.goal, to), way = waddle(THREE, D.goal.i, to.i); st.top = Math.max(st.top, d); st.d = d; if (d) D.go([D.goal, N[way[1]]], { step: () => { st.d = d - 1; g.sound.tick(); } }); return d; };
  S.on.arrive = n => { const d = answer(n); st.turns++; if (!S.locked) g.say(d === 3 ? st.turns < 5 ? 'three steps away. and now it is two again.' : 'one more, one less. if you think it cannot be done, ring the bell.' : d < 2 ? 'it is right behind you.' : 'still there.'); };
  g.say(`run along the lines. can you get ${NUMBER[THREE.goal]} steps away from it?`);
  return {
    under(c, t) { wet(c, N, t); }, update(dt) { D.update(dt); D.dx = D.at === S.walker.node && !D.busy ? 32 : 0; },
    over(c, t) { D.draw(c, t); D.says(c, st.d); },
    hint() { if (st.turns > 4) return [{ from: g.unit(centre('b-nope')) }]; const a = S.walkerAt, n = S.around(a).map(e => S.other(e, a)).sort((p, q) => far(D.goal, q) - far(D.goal, p))[0]; return [{ from: n }]; },
    nope: { truth: true, after: { say: 'you add a step. it takes one away.', words: ['inequality'] }, async proof() {
      D.halt(); st.d = far(D.at, S.walkerAt); await g.wait(.3); for (let k = 0; k < 3; k++) { const a = S.walkerAt, d = far(D.goal, a), n = S.around(a).map(e => S.other(e, a)).sort((p, q) => far(D.goal, q) - far(D.goal, p))[0], up = far(D.goal, n) - d; S.on.arrive = null; S.stepAlong(S.between(a, n)[0], a, n); await g.wait(.45); st.d = far(D.goal, n); puff(S, n.x, n.y - 60, up > 0 ? '+1' : up < 0 ? '−1' : '0', '#ff5136'); g.sound.note(4, .25); await g.wait(.55); const way = waddle(THREE, D.goal.i, n.i); D.go([D.goal, N[way[1]]], { step: () => { st.d--; } }); await g.wait(.3); puff(S, D.x, D.y - 60, '−1', '#1c36a0'); g.sound.note(1, .25); await g.wait(.6); }
    } }, st, D,
  };
};

export default {
  pal, root: 52, bells: 1, pet: PETS.duckling, thanks: 'you know how it thinks now: always the shortest way.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 8); PETS.duckling(c, 62, t, {}); c.restore(); },
  words: [
    { id: 'geodesic', say: 'a way that no other way beats. there can be more than one.', ground: '#ffd400', mini(c, t) { const P = [[-60, 20], [-20, -36], [20, -36], [60, 20], [0, 50]].map(([x, y]) => ({ x, y })), f = t * .5 % 1.3; rope(c, P.slice(0, 4), { w: 6 }); rope(c, [P[0], P[4], P[3]], { color: '#ff5136', w: 9 }); for (const p of P) print(c, blob(p.x, p.y, 11, { n: 12 }), { fill: LEAF, lw: 3.5, off: 0 }); const q = Math.min(1, f) * 2, [a, b] = q < 1 ? [P[0], P[4]] : [P[4], P[3]], k = q < 1 ? q : q - 1; c.save(); c.translate(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - 20); PETS.duckling(c, 20, t, { walking: f < 1 }); c.restore(); } },
    { id: 'detour', say: 'the way round. somebody took a line away.', ground: '#ff9326', mini(c, t) { const cut = t % 3 > 1.2, A = { x: -58, y: 10 }, B = { x: 58, y: 10 }, M = { x: 0, y: -52 }; rope(c, [A, M, B], { color: cut ? '#ffd400' : PAPER, w: cut ? 10 : 6 }); rope(c, [A, B], cut ? { w: 5, dash: [2, 13], edge: 0 } : { color: '#ffd400', w: 10 }); for (const p of [A, B, M]) print(c, blob(p.x, p.y, 13, { n: 12 }), { fill: LEAF, lw: 3.5, off: 0 }); text(c, cut ? 2 : 1, 0, 48, 34, { color: INK, weight: 800 }); } },
    { id: 'inequality', say: 'a detour is never shorter. so one step adds one at most.', ground: '#a5f0c5', mini(c, t) { const k = Math.floor(t * 1.1) % 2, x = 34 + k * 24; rope(c, [{ x: -44, y: 16 }, { x, y: 16 }], { w: 6, dash: [2, 12], edge: 0 }); c.save(); c.translate(-50, 6); PETS.duckling(c, 22, t, {}); c.restore(); print(c, blob(x, 8, 20, { seed: 3 }), { fill: '#fffdf6', lw: 4, off: 2 }); text(c, 2 + k, -2, -28, 38, { color: k ? '#ff5136' : INK, weight: 800 }); } },
  ],
  rooms: [behind, around, shake],
};
