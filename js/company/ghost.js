// The ghost. Walls do not stop it, and lines do not carry it: it goes exactly where no line is.
import { clamp, lerp } from '../util.js';
import { INK, PAPER, blob, print, rope, text } from '../ink.js';
import { PETS } from '../pets.js';
import { hero } from '../critter.js';
import { bfs, complement as missing, components, isomorphism, pairs } from '../graph.js';
import { NUMBER, centre, lay } from './field.js';

const pal = { ground: '#4b4a7d', shade: ['#555492', '#43426f', '#5f5ea0'], hues: ['#ffd400', '#ff9ec7', '#7ed9ff', '#86d63f', '#fffdf6'] }, MIST = '#d9dcff', STONE = '#9a97c9';
// Two houses. In the second one somebody knows everybody, and there the ghost can not leave
export const ONE = [
  { n: 7, from: 0, to: 6, pos: [[-.88, .02], [-.56, -.64], [-.36, .74], [.02, -.84], [.58, -.62], [.42, .72], [.88, .04]] /* in a ring, so that no line goes past anybody's back */, edges: [[0, 1], [0, 2], [0, 6], [0, 4], [0, 5], [1, 3], [1, 4], [2, 3], [2, 5], [3, 6], [3, 5], [5, 6], [4, 6], [1, 6]] },
  { n: 6, from: 0, to: 3, pos: [[-.8, -.06], [-.36, -.76], [.38, -.72], [.82, .05], [.34, .75], [-.38, .7]], edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [1, 3], [4, 5]] },
];
export const TWO = { n: 5, pos: [[0, -.85], [.72, -.15], [.45, .8], [-.45, .8], [-.72, -.15]] };
export const THREE = [
  { n: 4, lines: 3, pos: [[-.5, -.65], [.5, -.65], [.5, .65], [-.5, .65]] }, { n: 5, lines: 5, pos: TWO.pos },
  { n: 6, lines: 7, pos: [[-.4, -.8], [.4, -.8], [.78, 0], [.4, .8], [-.4, .8], [-.78, 0]] },
];
const stone = (c, n, hot) => { print(c, blob(n.x, n.y, n.r, { seed: n.seed, n: 16 }), { fill: hot ? '#ffd400' : STONE, lw: 4, off: 4 }); return true; }, boo = (c, x, y, r, t, o = {}) => { c.save(); c.globalAlpha = .93; c.translate(x, y); PETS.ghost(c, r, t, { face: 1, mood: 'calm', ...o }); c.restore(); }, mist = (c, a, b, f = 1, k = .8) => { c.save(); c.globalAlpha = k; rope(c, [a, { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) }], { color: MIST, w: 5, dash: [1, 13], edge: 0 }); c.restore(); };
const net = S => ({ n: S.nodes.length, edges: S.edges.map(e => [e.a.i, e.b.i]) });

// ── 1. go where there is no line
const drift = g => {
  const st = { k: 0, n: 0, at: 0, x: 0, y: 0, face: 1, been: [], busy: false }; let S, N, G;
  const build = () => { G = ONE[st.k]; S = g.newStage({ move: false }); N = lay(g, S, G); Object.assign(st, { at: G.from, x: N[G.from].x, y: N[G.from].y - 24, been: [], busy: false }); S.on.drawNode = (c, n) => stone(c, n, n.i === G.to); S.on.tap = tap; if (st.k) S.on.tapEdge = cut; };
  const tap = n => {
    if (st.busy || S.locked || g.scene.won || n.i === st.at) return; if (S.linked(N[st.at], n)) { S.shake(n); S.pluck(S.between(N[st.at], n)[0]); g.sound.no(); return g.say('there is a line. it can only go where none is.'); }
    st.busy = true; st.n++; st.face = n.x > st.x ? 1 : -1; st.been.push([st.at, n.i]); g.sound.whoosh(.15); g.tween(st, { x: n.x, y: n.y - 24 }, .45).then(() => { st.busy = false; st.at = n.i; g.sound.note(st.n % 9, .2); S.boop(n); if (n.i !== G.to) return g.say(S.degree(n) === G.n - 1 ? 'here it knows everybody. so it can not go anywhere.' : 'and now? look for a dot without a line to this one.');
      if (st.k) return g.win({ say: 'every line that goes is a way for the ghost.' }); S.locked = true; g.sound.chord([0, 2, 4], .08); g.say('it went along lines that are not there.'); g.after(1.7, () => { st.k++; build(); g.say('here it is joined to everybody. cut a line for it.'); }); });
  };
  const cut = e => { if (st.busy || g.scene.won) return; S.snap(e); st.n++; g.say(e.a.i === st.at || e.b.i === st.at ? 'a line less, and it has a way.' : 'that is a way, too. but it can not get there from here.'); };
  build(); g.say('bring the ghost to the yellow dot. it goes where no line is.');
  return {
    over(c, t) { for (const [a, b] of st.been) mist(c, N[a], N[b]); const n = N[G.to]; c.save(); c.globalAlpha = .9; print(c, new Path2D(`M${n.x - 7} ${n.y + 2}V${n.y - 20}H${n.x + 7}V${n.y + 2}Z`), { fill: PAPER, lw: 3.5, off: 0 }); print(c, blob(n.x + Math.sin(t * 7) * 1.2, n.y - 29, 7, { shape: 'egg', seed: 2, n: 12 }), { fill: '#ff9326', lw: 3, off: 0 }); c.restore(); boo(c, st.x, st.y + Math.sin(t * 2.2) * 4, 34, t, { face: st.face, mood: g.scene.won ? 'happy' : 'calm' }); },
    hint() { if (st.busy || S.locked) return []; const M = missing(net(S)), way = (() => { const { dist } = bfs(M, G.to); return dist[st.at] === Infinity ? null : M.edges.flatMap(([a, b]) => a === st.at ? [b] : b === st.at ? [a] : []).sort((p, q) => dist[p] - dist[q])[0]; })(); if (way !== null && way !== undefined) return [{ from: N[way] }]; const e = S.between(N[st.at], N[G.to])[0] ?? S.around(N[st.at])[0]; return [{ from: () => S.at(e, .5) }]; },
    count: () => ({ n: st.n, par: 6, of: 'step' }), st,
  };
};

// ── 2. one of you can always go everywhere
const either = g => {
  const S = g.newStage({ move: false, link: true }), N = lay(g, S, { ...TWO, edges: [] }), st = { n: 0, show: null }; S.on.drawNode = (c, n) => stone(c, n, S.sel === n); const both = () => [components(net(S)).count, components(missing(net(S))).count];
  S.on.change = () => { st.n++; const [a, b] = both(); g.say(a > 1 && b === 1 ? `you are cut off. but the ghost can go everywhere.` : a === 1 && b > 1 ? 'now the ghost is shut in. but you can go everywhere.' : 'now both of you can go everywhere.'); };
  g.say('draw and cut lines, until neither you nor the ghost can go everywhere.');
  const box = (c, x, y, k, who, t) => { const ok = k === 1, P = new Path2D(); P.roundRect(x - 62, y - 30, 124, 60, 22); print(c, P, { fill: ok ? '#a5f0c5' : '#ff9ec7', lw: 4, off: 4 }); if (who === 'you') hero(c, x - 30, y, 17, t, { gifts: [] }); else boo(c, x - 30, y + 2, 20, t); text(c, ok ? '1' : `${k}`, x + 24, y + 2, 34, { color: INK, weight: 800 }); };
  return {
    over(c, t) { const [a, b] = both(); for (const [p, q] of missing(net(S)).edges) mist(c, N[p], N[q], 1, .5); const y = g.tall ? -g.hh + 34 : 0, x = g.tall ? 74 : g.hw - 90; box(c, -x, y, a, 'you', t); box(c, x, y, b, 'ghost', t); if (st.show) for (const [p, q, f] of st.show) mist(c, N[p], N[q], f, 1); },
    hint: () => st.n > 7 ? [{ from: g.unit(centre('b-nope')) }] : (() => { const M = missing(net(S)), [p, q] = components(net(S)).count > 1 ? M.edges[0] : net(S).edges[0]; return [{ from: N[p], to: N[q] }]; })(),
    nope: { truth: true, after: { say: 'two pieces? then the ghost goes from one to the other, and back.', words: ['either'] }, async proof() {
      for (const e of [...S.edges]) S.drop(e); for (const [a, b] of [[0, 1], [2, 3], [3, 4]]) { S.edge(N[a], N[b]); g.sound.pop(a); await g.wait(.25); } await g.wait(.4); st.show = []; for (const [a, b] of [[0, 2], [2, 1], [1, 4], [4, 0], [0, 3], [3, 1]]) { const L = [a, b, 0]; st.show.push(L); g.sound.note(b, .25); await g.tween(L, { 2: 1 }, .35); S.boop(N[b]); } await g.wait(.5);
    } }, count: () => ({ n: st.n, par: 20, of: 'line' }), st,
  };
};

// ── 3. a net that looks the same to the ghost
const twin = g => {
  const st = { k: 0, n: 0 }; let S, N, G;
  const build = () => { G = THREE[st.k]; S = g.newStage({ move: false, link: true }); N = lay(g, S, { ...G, edges: [] }); S.on.drawNode = (c, n) => stone(c, n, S.sel === n); S.on.change = change; };
  const change = () => {
    st.n++; const all = G.n * (G.n - 1) / 2, m = S.edges.length, gap = all - m; if (m !== gap) return g.say(st.k === 2 && Math.abs(m - gap) === 1 ? `${m} lines for you, ${gap} for the ghost.` : m < gap ? `${NUMBER[m] ?? m} for you, ${NUMBER[gap] ?? gap} for the ghost. more lines.` : `${NUMBER[m] ?? m} for you, ${NUMBER[gap] ?? gap} for the ghost. fewer lines.`);
    if (!isomorphism(net(S), missing(net(S)))) return g.say('equally many lines. but it is another shape.'); S.locked = true; g.sound.chord([0, 2, 4, 7], .08); g.say(st.k ? 'the same shape again. it is its own ghost.' : 'the same shape, only turned. it is its own ghost.'); g.after(2.2, () => { st.k++; build(); g.say(st.k === 1 ? 'the same with five dots.' : 'and with six?'); });
  };
  build(); g.say('draw lines, so that the missing lines make the same shape.');
  return {
    over(c, t) { const M = missing(net(S)).edges; for (const [a, b] of M) mist(c, N[a], N[b], 1, S.locked ? 1 : .55); boo(c, g.tall ? 0 : g.hw - 60, g.tall ? -g.hh + 24 : -g.hh + 50, 30, t, { mood: S.locked ? 'happy' : 'calm' }); },
    hint() {
      if (S.locked) return []; if (st.k === 2) return [{ from: g.unit(centre('b-nope')) }]; const want = st.k ? [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] : [[0, 1], [1, 2], [2, 3]], on = ([a, b]) => S.linked(N[a], N[b]), q = S.edges.find(e => !want.some(([a, b]) => (e.a.i === a && e.b.i === b) || (e.a.i === b && e.b.i === a))); if (q) return [{ from: q.a, to: q.b }]; const w = want.find(x => !on(x)); return w ? [{ from: N[w[0]], to: N[w[1]] }] : [];
    },
    nope: { get truth() { return st.k === 2; }, tease: 'this many dots can do it.', after: { say: 'six dots have room for fifteen lines. you can not halve fifteen.', words: ['selfghost'] }, async proof() { for (const e of [...S.edges]) S.drop(e); let k = 0; for (const [a, b] of pairs(6)) { if (k % 2 === 0) S.edge(N[a], N[b]); S.boop(N[a]); S.boop(N[b]); g.sound.note(k++ % 12, .2); g.say(k % 2 ? 'you.' : 'the ghost.'); await g.wait(.2); } g.say('you, and one is left over.'); await g.wait(.8); } },
    count: () => ({ n: st.n, par: 10, of: 'line' }), st,
  };
};

export default {
  pal, root: 43, bells: 2, pet: PETS.ghost, thanks: 'you know it now: it lives on the lines that are not there.',
  face(c, t) { c.fillStyle = pal.ground; c.fillRect(-120, -120, 240, 240); boo(c, 0, 6, 64, t); },
  words: [
    { id: 'either', word: 'one or the other', say: 'a net or its ghost: one of them always hangs together.', ground: '#c9b6ff', mini(c, t) { const P = Array.from({ length: 5 }, (_, i) => ({ x: Math.sin(i * 1.2566) * 48, y: -Math.cos(i * 1.2566) * 46 })), on = [[0, 1], [2, 3], [3, 4]], k = Math.sin(t * 1.5) * .5 + .5; for (let a = 0; a < 5; a++) for (let b = a + 1; b < 5; b++) on.some(([p, q]) => p === a && q === b) ? rope(c, [P[a], P[b]], { w: 7 }) : (c.globalAlpha = k, rope(c, [P[a], P[b]], { w: 4, color: '#3d3b6b', dash: [1, 9], edge: 0 }), c.globalAlpha = 1); for (const p of P) print(c, blob(p.x, p.y, 11, { n: 12 }), { fill: STONE, lw: 3.5, off: 0 }); } },
    { id: 'selfghost', word: 'self-complementary', say: 'the lines that are missing make the same net again.', ground: '#a5f0c5', mini(c, t) { const P = [[-36, -36], [36, -36], [36, 36], [-36, 36]].map(([x, y]) => ({ x, y })), f = Math.floor(t * .8) % 2, A = [[0, 1], [1, 2], [2, 3]], B = [[1, 3], [3, 0], [0, 2]]; for (const [a, b] of f ? B : A) rope(c, [P[a], P[b]], { w: 9 }); for (const [a, b] of f ? A : B) rope(c, [P[a], P[b]], { w: 4, color: '#3d3b6b', dash: [1, 10], edge: 0 }); for (const p of P) print(c, blob(p.x, p.y, 13, { n: 12 }), { fill: STONE, lw: 3.5, off: 0 }); } },
  ],
  rooms: [drift, either, twin],
};
