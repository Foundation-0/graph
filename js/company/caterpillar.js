// The long friend: a path, with legs. It lies along the lines and never twice on the same dot.
import { blob, print, rope } from '../ink.js';
import { PETS } from '../pets.js';
import { adj, shortestPath } from '../graph.js';
import { beds, beside, bites, crawl, curl, feast } from './maths.js';
import { NUMBER, centre, lay } from './field.js';
import { Worm, leaf } from './worm.js';

const pal = { ground: '#ff9ec7', shade: ['#ffb3d3', '#ff8fbd', '#ffc2dc'], hues: ['#86d63f', '#ffd400', '#00b8a9', '#7a45e0', '#fffdf6'] }, TWIG = '#a8663d', KNOT = '#c98552';
const board = (w, h, wob = 0) => Array.from({ length: w * h }, (_, i) => [(i % w / (w - 1) * 2 - 1) * .88 + Math.sin(i * 2.3) * wob, (Math.floor(i / w) / (h - 1) * 2 - 1) * .74 + Math.cos(i * 3.1) * wob]), rows = (w, h) => Array.from({ length: w * h }, (_, i) => [...i % w < w - 1 ? [[i, i + 1]] : [], ...i + w < w * h ? [[i, i + w]] : []]).flat();
const not = L => ([a, b]) => !L.some(([c, d]) => a === c && b === d);
export const ONE = { n: 15, body: [0, 5, 10], leaves: [2, 4, 8, 12, 14], pos: board(5, 3, .05), edges: [...rows(5, 3).filter(not([[1, 2], [7, 12], [6, 11]])), [1, 7], [7, 13], [3, 7]] };
export const TWO = { n: 12, body: [0, 1, 2, 3, 7], leaves: [8], pos: board(4, 3).map(([u, v]) => [u * .8, v]), edges: rows(4, 3) };
// Two trees in which there is a place to lie, and one in which there is none
export const THREE = [
  { n: 7, pos: [[-.85, .1], [-.3, -.1], [.3, .1], [.85, -.1], [-.4, .8], [.25, -.8], [.5, .85]], edges: [[0, 1], [1, 2], [2, 3], [1, 4], [2, 5], [2, 6]] },
  { n: 11, pos: [[-.1, .85], [-.55, .45], [-.1, -.05], [.35, .4], [.75, -.1], [-.92, .1], [-.95, .8], [-.35, -.8], [.3, .9], [.85, .75], [.5, -.8]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [1, 6], [2, 7], [3, 8], [3, 9], [4, 10]] },
  { n: 7, pos: [[0, .05], [-.38, -.3], [-.8, -.7], [.4, -.3], [.82, -.7], [0, .5], [0, .95]], edges: [[0, 1], [1, 2], [0, 3], [3, 4], [0, 5], [5, 6]] },
];
const knot = (c, n, fill = KNOT) => print(c, blob(n.x, n.y, n.r, { seed: n.seed, n: 14 }), { fill, lw: 4, off: 3 }), sizes = { node: () => ({ r: 19 }), edge: () => ({ color: TWIG, w: 10 }) };

// Leading it by either end: tap a dot next to an end, or take hold of an end and pull
function lead(g, S, N, G, W, st, after) {
  const A = adj(G), next = (v, to) => A[v].some(e => e.to === to), step = to => {
    if (S.locked || g.scene.won || W.L.includes(to)) return false; const back = !next(W.head, to) && next(W.tail, to), M = crawl(G, back ? [...W.L].reverse() : W.L, to, st.leaves.has(to)); if (!M) return false; if (back) { W.L.reverse(); W.old = null; }
    const ate = st.leaves.delete(to); st.steps++; W.slide(M); g.sound.step(st.steps); if (ate) { g.sound.pop(M.length % 8); g.sparks(N[to].x, N[to].y, 9, ['#57bf6d', '#86d63f']); } after(ate); return true;
  };
  S.on.tap = n => { if (S.locked || g.scene.won) return; if (!step(n.i)) { S.shake(n); g.sound.no(); g.say(W.L.includes(n.i) ? 'it never lies on itself.' : 'that is too far. lead it dot by dot, by either end.'); } };
  return {
    down(p) { const n = S.hitNode(p, 2); st.hold = n && (n.i === W.head || n.i === W.tail) ? n.i : null; }, up() { st.hold = null; }, lost() { st.hold = null; },
    move(p) { if (st.hold === null || !S.press) return; const n = S.hitNode(p, 1.9); if (!n || n.i === st.hold || n.i === st.miss) return; const end = st.hold === W.head ? 'head' : 'tail'; if (next(st.hold, n.i) && !W.L.includes(n.i)) { if (end === 'tail') { W.L.reverse(); W.old = null; } if (step(n.i)) { st.hold = n.i; st.miss = null; S.press.walked = true; } } else st.miss = n.i; },
  };
}
const garden = (c, N, st, t) => { for (const i of st.leaves) leaf(c, N[i].x, N[i].y - 12, 1.15, Math.sin(t * 2 + i) * .12 + .3); };

// ── 1. eat, and grow
const eat = g => {
  const S = g.newStage({ move: false, r: 19 }), N = lay(g, S, ONE, sizes), W = new Worm(N, ONE.body), st = { leaves: new Set(ONE.leaves), steps: 0, hold: null }; S.on.drawNode = (c, n) => { knot(c, n); return true; };
  const hand = lead(g, S, N, ONE, W, st, ate => { if (!st.leaves.size) { W.mood = 'happy'; return g.win({ say: `${NUMBER[W.n]} dots and ${NUMBER[W.n - 1]} lines. always one line less.` }); } if (ate) g.say(`now it lies on ${NUMBER[W.n]} dots and ${NUMBER[W.n - 1]} lines.`); else if (!feast(ONE, W.L, st.leaves)) g.say('it has wound itself up. begin again with the round arrow.'); });
  g.say('lead it to the leaves. tap the next dot, or pull it by the head.');
  return { ...hand, update(dt) { W.update(dt); }, over(c, t) { garden(c, N, st, t); W.draw(c, t, { look: g.pointer }); }, hint() { const f = feast(ONE, W.L, st.leaves); return f ? [{ from: N[f.to] }] : [{ from: g.unit(centre('b-again')) }]; }, count: () => ({ n: st.steps, par: 14, of: 'step' }), st, W };
};

// ── 2. its tail between its teeth. The board is light and dark, and every line goes from one to the other
const roll = g => {
  const S = g.newStage({ move: false, r: 23 }), N = lay(g, S, TWO, { ...sizes, node: () => ({ r: 23 }) }), W = new Worm(N, TWO.body), st = { leaves: new Set(TWO.leaves), steps: 0, hold: null, ring: false }, dark = i => (i % 4 + Math.floor(i / 4)) % 2; S.on.drawNode = (c, n) => { knot(c, n, dark(n.i) ? '#6b3b22' : '#f4d3b0'); return true; };
  const hand = lead(g, S, N, TWO, W, st, ate => {
    if (bites(TWO, W.L)) { st.ring = S.locked = true; g.sound.chord([0, 2, 4, 7], .07); g.say('got it.'); return g.after(.5, () => { W.spin = .01; W.mood = 'happy'; g.win({ say: `a ring: ${NUMBER[W.n]} dots, ${NUMBER[W.n]} lines. as many of both.`, words: ['evenring'] }); }); }
    if (ate) g.say('six dots now. three are light, and three are dark.'); else if (st.steps % 9 === 5) g.say(W.n === 5 ? 'its head and its tail are always on the same colour. is it hungry?' : 'head and tail have to sit next to each other.');
  });
  g.say('it would like to bite its own tail. can you help?');
  return { ...hand, update(dt) { W.update(dt); }, over(c, t) { garden(c, N, st, t); W.draw(c, t, { closed: st.ring && !W.spin, look: g.pointer }); }, hint() { if (S.locked) return []; const f = curl(TWO, W.L, st.leaves); return f ? [{ from: N[f.to] }] : []; }, count: () => ({ n: st.steps, par: 6, of: 'step' }), st, W };
};

// ── 3. a tree with its name. One says where it ends and where it begins: in a tree there is only one way to lie in between
const bed = g => {
  const st = { k: 0, a: null, W: null, near: new Set(), tries: 0 }; let S, N, G;
  const build = () => { S = g.newStage({ move: false, r: 24 }); G = THREE[st.k]; N = lay(g, S, G, { ...sizes, node: () => ({ r: 24 }) }); Object.assign(st, { a: null, W: null, near: new Set(), ends: N.map(n => S.degree(n) === 1) }); S.on.drawNode = (c, n) => { knot(c, n, st.near.has(n.i) ? '#ffd400' : KNOT); return true; }; S.on.tap = tap; };
  const tap = n => {
    if (g.scene.won || S.locked) return; if (st.a === null) { st.a = n.i; st.W = new Worm(N, [n.i]); st.near = beside(G, [n.i]); g.sound.note(0, .25); return g.say('its tail is here. and its head?'); } if (st.a === n.i) return;
    const L = shortestPath(G, st.a, n.i); st.a = null; st.tries++; st.W = new Worm(N, L); st.near = beside(G, L); L.forEach((v, i) => g.after(i * .05, () => { S.boop(N[v]); g.sound.note(i, .18); })); const over = G.n - st.near.size;
    if (over) { st.W.mood = 'sad'; return g.say(over === 1 ? 'one dot is out of reach.' : `${NUMBER[over]} dots are out of reach.`); }
    st.W.mood = 'happy'; S.locked = true; g.sound.chord([0, 2, 4], .08); g.say('everything is within reach.'); g.after(1.5, () => { st.k++; build(); g.say(st.k === 1 ? 'the same again. look for the long way through.' : 'and this small one?'); });
  };
  build(); g.say('tap where its tail goes, and where its head goes.');
  return {
    update(dt) { st.W?.update(dt); }, over(c, t) { N.forEach((n, i) => { if (st.ends[i] && !st.W?.L.includes(i)) leaf(c, n.x, n.y - 14, 1, Math.sin(t * 2 + i) * .1 + .3, true); }); st.W?.draw(c, t, { look: g.pointer }); },
    hint() { if (S.locked) return []; const L = beds(G).sort((a, b) => a.length - b.length)[0]; if (!L) return [{ from: g.unit(centre('b-nope')) }]; return [{ from: N[st.a === null ? L[0] : L.includes(st.a) && st.a !== L[0] && st.a !== L.at(-1) ? L[0] : st.a === L.at(-1) ? L[0] : L.at(-1)] }]; },
    nope: { get truth() { return st.k === 2; }, tease: 'there is a place for it here. look for the long way through.', after: { say: 'three arms, and it only ever lies in two of them.', words: ['caterpillar'] }, async proof() {
      for (const [a, b, c] of [[2, 4, 6], [4, 6, 2], [6, 2, 4]]) { const L = shortestPath(G, a, b); st.W = new Worm(N, L); st.near = beside(G, L); st.W.mood = 'sad'; g.sound.note(a, .25); await g.wait(.7); S.shake(N[c]); g.sound.no(); await g.wait(.7); }
    } }, count: () => ({ n: st.tries, par: 3, of: 'place' }), st,
  };
};

export default {
  pal, root: 48, bells: 1, pet: PETS.caterpillar, thanks: 'you know it now: it is one way through, and nothing twice.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); c.save(); c.translate(0, 4); PETS.caterpillar(c, 66, t, {}); c.restore(); },
  words: [
    { id: 'evenring', word: 'even ring', say: 'on a board of squares, every ring has an even number of dots.', ground: '#ffd400', mini(c, t) { const P = [[-44, -24], [0, -24], [44, -24], [44, 24], [0, 24], [-44, 24]].map(([x, y]) => ({ x, y })), q = Math.floor(t * 2) % 6; rope(c, [...P, P[0]], { color: '#86d63f', w: 11 }); P.forEach((p, i) => print(c, blob(p.x, p.y, 14, { n: 12 }), { fill: i % 2 ? '#6b3b22' : '#f4d3b0', lw: 3.5, off: 0 })); c.strokeStyle = '#ff4f9a'; c.lineWidth = 5; c.beginPath(); c.arc(P[q].x, P[q].y, 20, 0, 7); c.stroke(); } },
    { id: 'caterpillar', say: 'a tree in which everything hangs on one path, or is on it.', ground: '#a5f0c5', mini(c, t) { const X = i => -54 + i * 36, Y = i => Math.sin(t * 2 - i) * 5, L = [[0, -1], [1, 1], [1, -1], [2, 1], [3, -1], [3, 1]]; for (const [i, s] of L) { rope(c, [{ x: X(i), y: Y(i) }, { x: X(i) + 6, y: Y(i) + s * 42 }], { color: TWIG, w: 6 }); leaf(c, X(i) + 6, Y(i) + s * 42, .6, s > 0 ? 2.8 : .2); } rope(c, [0, 1, 2, 3].map(i => ({ x: X(i), y: Y(i) })), { color: '#86d63f', w: 15 }); for (let i = 0; i < 4; i++) print(c, blob(X(i), Y(i), 13, { n: 12 }), { fill: i % 2 ? '#ffd400' : '#86d63f', lw: 3.5, off: 0 }); } },
  ],
  rooms: [eat, roll, bed],
};
